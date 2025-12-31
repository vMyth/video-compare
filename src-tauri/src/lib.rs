use serde::Serialize;
use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{AppHandle, Emitter};
use tauri_plugin_shell::ShellExt;

// Global state for tracking export process
static EXPORT_CANCELLED: AtomicBool = AtomicBool::new(false);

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
    EXPORT_CANCELLED.store(false, Ordering::SeqCst);

    // Emit starting progress
    app.emit("export-progress", ExportProgress {
        progress: 0.0,
        status: "Starting FFmpeg...".to_string(),
    }).ok();

    let shell = app.shell();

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

    args.extend(vec![
        "-progress".to_string(), "pipe:1".to_string(),
        output_path,
    ]);

    app.emit("export-progress", ExportProgress {
        progress: 0.1,
        status: "Processing videos...".to_string(),
    }).ok();

    // Spawn FFmpeg process
    let output = shell
        .sidecar("binaries/ffmpeg")
        .map_err(|e| format!("Failed to create FFmpeg sidecar: {}", e))?
        .args(args)
        .output()
        .await
        .map_err(|e| format!("Failed to execute FFmpeg: {}", e))?;

    if EXPORT_CANCELLED.load(Ordering::SeqCst) {
        app.emit("export-error", "Export cancelled").ok();
        return Err("Export cancelled".to_string());
    }

    if output.status.success() {
        app.emit("export-progress", ExportProgress {
            progress: 1.0,
            status: "Complete!".to_string(),
        }).ok();
        app.emit("export-complete", ()).ok();
        Ok(())
    } else {
        let stderr = String::from_utf8_lossy(&output.stderr);
        app.emit("export-error", stderr.to_string()).ok();
        Err(format!("FFmpeg failed: {}", stderr))
    }
}

#[tauri::command]
fn cancel_export() {
    EXPORT_CANCELLED.store(true, Ordering::SeqCst);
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
