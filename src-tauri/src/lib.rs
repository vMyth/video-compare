use serde::Serialize;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter};
use tauri_plugin_shell::process::CommandChild;
use tauri_plugin_shell::ShellExt;

// Global state for tracking export process
static EXPORT_PROCESS: Mutex<Option<CommandChild>> = Mutex::new(None);

#[derive(Clone, Serialize)]
struct ExportProgress {
    progress: f32,
    status: String,
}

#[tauri::command]
async fn export_side_by_side(
    app: AppHandle,
    video1_path: String,
    video2_path: String,
    output_path: String,
    preset: String,
    quality: u32,
    video1_start: f64,
    video1_end: f64,
    video2_start: f64,
    video2_end: f64,
    trim_enabled: bool,
    audio_source: String, // "none", "video1", or "video2"
) -> Result<(), String> {
    // Emit starting progress
    app.emit("export-progress", ExportProgress {
        progress: 0.0,
        status: "Starting FFmpeg...".to_string(),
    }).ok();

    let shell = app.shell();

    // Calculate the total duration for progress tracking
    let total_duration = if trim_enabled {
        (video1_end - video1_start).min(video2_end - video2_start)
    } else {
        // We'll update this when we get duration from FFmpeg
        0.0
    };

    // Build the filter complex for side-by-side video
    // Scale both videos to same height (720p) and ensure dimensions are even (divisible by 2)
    let filter = "[0:v]scale=640:720:force_original_aspect_ratio=decrease,pad=640:720:(ow-iw)/2:(oh-ih)/2[v0];[1:v]scale=640:720:force_original_aspect_ratio=decrease,pad=640:720:(ow-iw)/2:(oh-ih)/2[v1];[v0][v1]hstack=inputs=2[outv]".to_string();

    // Build FFmpeg arguments
    let mut args = vec!["-y".to_string()];

    if trim_enabled {
        // Add seek for video 1
        args.push("-ss".to_string());
        args.push(format!("{:.3}", video1_start));
        args.push("-i".to_string());
        args.push(video1_path);

        // Add seek for video 2
        args.push("-ss".to_string());
        args.push(format!("{:.3}", video2_start));
        args.push("-i".to_string());
        args.push(video2_path);

        // Calculate output duration (should be same for both after trim)
        let duration = (video1_end - video1_start).min(video2_end - video2_start);
        args.push("-t".to_string());
        args.push(format!("{:.3}", duration));
    } else {
        args.push("-i".to_string());
        args.push(video1_path);
        args.push("-i".to_string());
        args.push(video2_path);
    }

    args.extend(vec![
        "-filter_complex".to_string(), filter,
        "-map".to_string(), "[outv]".to_string(),
        "-c:v".to_string(), "libx264".to_string(),
        "-preset".to_string(), preset,
        "-crf".to_string(), quality.to_string(),
    ]);

    // Handle audio based on source selection
    match audio_source.as_str() {
        "video1" => {
            args.push("-map".to_string());
            args.push("0:a?".to_string()); // Map audio from first input (? makes it optional)
            args.push("-c:a".to_string());
            args.push("aac".to_string());
        }
        "video2" => {
            args.push("-map".to_string());
            args.push("1:a?".to_string()); // Map audio from second input
            args.push("-c:a".to_string());
            args.push("aac".to_string());
        }
        _ => {
            args.push("-an".to_string()); // No audio
        }
    }

    // Add progress output to stderr (FFmpeg outputs progress info there)
    args.extend(vec![
        "-progress".to_string(), "pipe:2".to_string(),
        "-stats_period".to_string(), "0.5".to_string(),
        output_path.clone(),
    ]);

    app.emit("export-progress", ExportProgress {
        progress: 0.05,
        status: "Processing videos...".to_string(),
    }).ok();

    // Spawn FFmpeg process
    let (mut rx, child) = shell
        .sidecar("binaries/ffmpeg")
        .map_err(|e| format!("Failed to create FFmpeg sidecar: {}", e))?
        .args(args)
        .spawn()
        .map_err(|e| format!("Failed to spawn FFmpeg: {}", e))?;

    // Store the child process for potential cancellation
    {
        let mut process_guard = EXPORT_PROCESS.lock().map_err(|e| format!("Lock error: {}", e))?;
        *process_guard = Some(child);
    }

    let mut last_progress: f32 = 0.05;
    let mut detected_duration: f64 = total_duration;

    // Buffers for incomplete lines (stdout/stderr may arrive in chunks)
    let mut stdout_buffer = String::new();
    let mut stderr_buffer = String::new();

    // Read output events
    while let Some(event) = rx.recv().await {
        match event {
            tauri_plugin_shell::process::CommandEvent::Stdout(data) => {
                stdout_buffer.push_str(&String::from_utf8_lossy(&data));

                // Process complete lines
                while let Some(newline_pos) = stdout_buffer.find('\n') {
                    let line = stdout_buffer[..newline_pos].trim();

                    if let Some(progress_value) = parse_ffmpeg_progress(line, detected_duration) {
                        if progress_value > last_progress && progress_value < 1.0 {
                            last_progress = progress_value;
                            app.emit("export-progress", ExportProgress {
                                progress: progress_value,
                                status: format!("Encoding... {:.0}%", progress_value * 100.0),
                            }).ok();
                        }
                    }

                    stdout_buffer = stdout_buffer[newline_pos + 1..].to_string();
                }
            }
            tauri_plugin_shell::process::CommandEvent::Stderr(data) => {
                stderr_buffer.push_str(&String::from_utf8_lossy(&data));

                // Process complete lines
                while let Some(newline_pos) = stderr_buffer.find('\n') {
                    let line = stderr_buffer[..newline_pos].trim();

                    // Try to detect duration from FFmpeg output
                    if detected_duration == 0.0 {
                        if let Some(dur) = parse_duration_from_stderr(line) {
                            detected_duration = dur;
                        }
                    }

                    // Parse progress from stderr (where -progress pipe:2 outputs)
                    if let Some(progress_value) = parse_ffmpeg_progress(line, detected_duration) {
                        if progress_value > last_progress && progress_value < 1.0 {
                            last_progress = progress_value;
                            app.emit("export-progress", ExportProgress {
                                progress: progress_value,
                                status: format!("Encoding... {:.0}%", progress_value * 100.0),
                            }).ok();
                        }
                    }

                    stderr_buffer = stderr_buffer[newline_pos + 1..].to_string();
                }
            }
            tauri_plugin_shell::process::CommandEvent::Terminated(payload) => {
                // Clear the stored process
                {
                    let mut process_guard = EXPORT_PROCESS.lock().map_err(|e| format!("Lock error: {}", e))?;
                    *process_guard = None;
                }

                if let Some(code) = payload.code {
                    if code == 0 {
                        app.emit("export-progress", ExportProgress {
                            progress: 1.0,
                            status: "Complete!".to_string(),
                        }).ok();
                        app.emit("export-complete", ()).ok();
                        return Ok(());
                    } else {
                        app.emit("export-error", format!("FFmpeg exited with code {}", code)).ok();
                        return Err(format!("FFmpeg failed with exit code {}", code));
                    }
                } else {
                    // Process was killed (cancelled)
                    app.emit("export-error", "Export cancelled".to_string()).ok();
                    // Try to delete partial output file
                    let _ = std::fs::remove_file(&output_path);
                    return Err("Export cancelled".to_string());
                }
            }
            _ => {}
        }
    }

    Ok(())
}

fn parse_ffmpeg_progress(line: &str, total_duration: f64) -> Option<f32> {
    // FFmpeg progress output format includes lines like:
    // out_time_us=1234567
    // out_time_ms=1234567
    // out_time=00:00:01.234567

    if total_duration <= 0.0 {
        return None;
    }

    // Try parsing out_time_us (microseconds)
    if let Some(time_str) = line.strip_prefix("out_time_us=") {
        if let Ok(us) = time_str.trim().parse::<i64>() {
            if us > 0 {
                let seconds = us as f64 / 1_000_000.0;
                let progress = (seconds / total_duration).min(0.99) as f32;
                return Some(progress.max(0.05));
            }
        }
    }

    // Try parsing out_time (HH:MM:SS.microseconds format)
    if let Some(time_str) = line.strip_prefix("out_time=") {
        if let Some(seconds) = parse_time_to_seconds(time_str.trim()) {
            if seconds > 0.0 {
                let progress = (seconds / total_duration).min(0.99) as f32;
                return Some(progress.max(0.05));
            }
        }
    }

    None
}

fn parse_time_to_seconds(time_str: &str) -> Option<f64> {
    // Parse HH:MM:SS.microseconds format
    let parts: Vec<&str> = time_str.split(':').collect();
    if parts.len() == 3 {
        let hours: f64 = parts[0].parse().ok()?;
        let minutes: f64 = parts[1].parse().ok()?;
        let seconds: f64 = parts[2].parse().ok()?;
        return Some(hours * 3600.0 + minutes * 60.0 + seconds);
    }
    None
}

fn parse_duration_from_stderr(line: &str) -> Option<f64> {
    // FFmpeg outputs duration like: Duration: 00:01:23.45
    if let Some(idx) = line.find("Duration:") {
        let after = &line[idx + 9..];
        let duration_str = after.trim().split(',').next()?;
        return parse_time_to_seconds(duration_str.trim());
    }
    None
}

#[tauri::command]
fn cancel_export() -> Result<(), String> {
    let mut process_guard = EXPORT_PROCESS.lock().map_err(|e| format!("Lock error: {}", e))?;
    if let Some(child) = process_guard.take() {
        child.kill().map_err(|e| format!("Failed to kill process: {}", e))?;
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![export_side_by_side, cancel_export])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
