import { useRef, useEffect, useState, DragEvent } from "react";
import { useVideoSync } from "../hooks/useVideoSync";
import { VideoControls } from "./VideoControls";
import { getVideoSource } from "../../../services/tauri";
import { useVideoStore } from "../../../stores/videoStore";

const VIDEO_EXTENSIONS = ["mp4", "webm", "mov", "avi", "mkv"];

interface SyncedVideoPlayerProps {
  video1Path: string | null;
  video2Path: string | null;
}

export function SyncedVideoPlayer({ video1Path, video2Path }: SyncedVideoPlayerProps) {
  const video1Ref = useRef<HTMLVideoElement>(null);
  const video2Ref = useRef<HTMLVideoElement>(null);

  const {
    trimSettings, setVideo1Duration, setVideo2Duration,
    isMuted, setMuted, swapVideos, setVideo1, setVideo2,
    video1Info, video2Info, setVideo1Info, setVideo2Info,
    showInfoOverlay, toggleInfoOverlay
  } = useVideoStore();

  const [dragOver1, setDragOver1] = useState(false);
  const [dragOver2, setDragOver2] = useState(false);
  const [loading1, setLoading1] = useState(false);
  const [loading2, setLoading2] = useState(false);
  const [error1, setError1] = useState<string | null>(null);
  const [error2, setError2] = useState<string | null>(null);

  const isVideoFile = (fileName: string) => {
    const ext = fileName.split(".").pop()?.toLowerCase();
    return ext && VIDEO_EXTENSIONS.includes(ext);
  };

  const handleDragOver = (e: DragEvent, slot: 1 | 2) => {
    e.preventDefault();
    e.stopPropagation();
    if (slot === 1) setDragOver1(true);
    else setDragOver2(true);
  };

  const handleDragLeave = (e: DragEvent, slot: 1 | 2) => {
    e.preventDefault();
    e.stopPropagation();
    if (slot === 1) setDragOver1(false);
    else setDragOver2(false);
  };

  const handleDrop = async (e: DragEvent, slot: 1 | 2) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver1(false);
    setDragOver2(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (isVideoFile(file.name)) {
        // For Tauri, we need the file path - use webkitRelativePath or path
        // In Tauri, dropped files have path property via File System Access
        const path = (file as File & { path?: string }).path;
        if (path) {
          if (slot === 1) setVideo1(path);
          else setVideo2(path);
        }
      }
    }
  };

  const trimConfig = {
    trimEnabled: trimSettings.trimEnabled,
    video1TrimStart: trimSettings.video1TrimStart,
    video1TrimEnd: trimSettings.video1TrimEnd,
    video2TrimStart: trimSettings.video2TrimStart,
    video2TrimEnd: trimSettings.video2TrimEnd,
    effectiveDuration: trimSettings.effectiveDuration,
  };

  const { play, pause, seek, setDuration, stepFrame, isPlaying, currentTime, duration } =
    useVideoSync(
      {
        video1: video1Ref,
        video2: video2Ref,
      },
      trimConfig
    );

  const handlePlayPause = () => {
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  };

  const handleLoadedMetadata = (videoNum: 1 | 2) => {
    const videoRef = videoNum === 1 ? video1Ref : video2Ref;
    const video = videoRef.current;
    if (!video) return;

    const videoPath = videoNum === 1 ? video1Path : video2Path;
    const fileName = videoPath?.split(/[\\/]/).pop() || "Unknown";

    // Set video info
    const info = {
      width: video.videoWidth,
      height: video.videoHeight,
      duration: video.duration,
      fileName,
    };

    if (videoNum === 1) {
      setVideo1Info(info);
      setVideo1Duration(video.duration);
    } else {
      setVideo2Info(info);
      setVideo2Duration(video.duration);
    }

    // Update effective duration
    const v1 = video1Ref.current;
    const v2 = video2Ref.current;
    const d1 = v1?.duration || 0;
    const d2 = v2?.duration || 0;

    const effectiveDuration =
      trimSettings.trimEnabled && trimSettings.effectiveDuration > 0
        ? trimSettings.effectiveDuration
        : Math.max(d1, d2);
    setDuration(effectiveDuration);
  };

  // Update duration when trim settings change
  useEffect(() => {
    const v1 = video1Ref.current;
    const v2 = video2Ref.current;
    const d1 = v1?.duration || 0;
    const d2 = v2?.duration || 0;

    if (d1 > 0 || d2 > 0) {
      const effectiveDuration =
        trimSettings.trimEnabled && trimSettings.effectiveDuration > 0
          ? trimSettings.effectiveDuration
          : Math.max(d1, d2);
      setDuration(effectiveDuration);
    }
  }, [trimSettings.trimEnabled, trimSettings.effectiveDuration, setDuration]);

  // Reset loading/error state when video path changes
  useEffect(() => {
    if (video1Path) {
      setLoading1(true);
      setError1(null);
    } else {
      setLoading1(false);
    }
  }, [video1Path]);

  useEffect(() => {
    if (video2Path) {
      setLoading2(true);
      setError2(null);
    } else {
      setLoading2(false);
    }
  }, [video2Path]);

  // Sync mute state to video elements
  useEffect(() => {
    if (video1Ref.current) video1Ref.current.muted = isMuted;
    if (video2Ref.current) video2Ref.current.muted = isMuted;
  }, [isMuted]);

  const handleToggleMute = () => {
    setMuted(!isMuted);
  };

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        handlePlayPause();
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        seek(Math.max(0, currentTime - 5));
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        seek(Math.min(duration, currentTime + 5));
      } else if (e.code === "KeyM") {
        e.preventDefault();
        handleToggleMute();
      } else if (e.code === "Comma" || e.code === "Period") {
        e.preventDefault();
        // Pause video when stepping frames
        if (isPlaying) pause();
        stepFrame(e.code === "Comma" ? -1 : 1);
      } else if (e.code === "KeyS") {
        e.preventDefault();
        swapVideos();
      } else if (e.code === "KeyI") {
        e.preventDefault();
        toggleInfoOverlay();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPlaying, currentTime, duration, seek, isMuted, pause, stepFrame, swapVideos, toggleInfoOverlay]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-4">
        {/* Video 1 */}
        <div
          className={`flex-1 relative ${dragOver1 ? "ring-2 ring-blue-500 ring-offset-2 ring-offset-zinc-950" : ""}`}
          onDragOver={(e) => handleDragOver(e, 1)}
          onDragLeave={(e) => handleDragLeave(e, 1)}
          onDrop={(e) => handleDrop(e, 1)}
        >
          {video1Path ? (
            <>
              <video
                ref={video1Ref}
                src={getVideoSource(video1Path)}
                onLoadedMetadata={() => handleLoadedMetadata(1)}
                onError={(e) => {
                  setLoading1(false);
                  setError1("Failed to load video");
                  console.error("Video 1 error:", e, (e.target as HTMLVideoElement).error);
                }}
                onCanPlay={() => setLoading1(false)}
                controls
                className="w-full rounded-lg bg-black aspect-video object-contain"
              />
              {/* Loading overlay */}
              {loading1 && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-lg">
                  <div className="animate-spin rounded-full h-8 w-8 border-2 border-white border-t-transparent"></div>
                </div>
              )}
              {/* Error overlay */}
              {error1 && (
                <div className="absolute inset-0 bg-red-900/50 flex items-center justify-center rounded-lg">
                  <div className="text-center text-red-200">
                    <p className="font-medium">Error</p>
                    <p className="text-sm">{error1}</p>
                  </div>
                </div>
              )}
              {showInfoOverlay && video1Info && (
                <div className="absolute top-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded pointer-events-none">
                  <p className="font-medium">Video 1</p>
                  <p>{video1Info.width}x{video1Info.height}</p>
                  <p>{video1Info.duration.toFixed(2)}s</p>
                </div>
              )}
            </>
          ) : (
            <div className={`aspect-video bg-zinc-800 rounded-lg flex items-center justify-center text-zinc-500 border-2 border-dashed ${dragOver1 ? "border-blue-500 bg-zinc-700" : "border-zinc-700"} transition-colors`}>
              <div className="text-center">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-12 w-12 mx-auto mb-2"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                  />
                </svg>
                <p>Video 1</p>
                <p className="text-xs mt-1">Drop video here</p>
              </div>
            </div>
          )}
        </div>

        {/* Video 2 */}
        <div
          className={`flex-1 relative ${dragOver2 ? "ring-2 ring-blue-500 ring-offset-2 ring-offset-zinc-950" : ""}`}
          onDragOver={(e) => handleDragOver(e, 2)}
          onDragLeave={(e) => handleDragLeave(e, 2)}
          onDrop={(e) => handleDrop(e, 2)}
        >
          {video2Path ? (
            <>
              <video
                ref={video2Ref}
                src={getVideoSource(video2Path)}
                onLoadedMetadata={() => handleLoadedMetadata(2)}
                onError={(e) => {
                  setLoading2(false);
                  setError2("Failed to load video");
                  console.error("Video 2 error:", e, (e.target as HTMLVideoElement).error);
                }}
                onCanPlay={() => setLoading2(false)}
                controls
                className="w-full rounded-lg bg-black aspect-video object-contain"
              />
              {/* Loading overlay */}
              {loading2 && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-lg">
                  <div className="animate-spin rounded-full h-8 w-8 border-2 border-white border-t-transparent"></div>
                </div>
              )}
              {/* Error overlay */}
              {error2 && (
                <div className="absolute inset-0 bg-red-900/50 flex items-center justify-center rounded-lg">
                  <div className="text-center text-red-200">
                    <p className="font-medium">Error</p>
                    <p className="text-sm">{error2}</p>
                  </div>
                </div>
              )}
              {showInfoOverlay && video2Info && (
                <div className="absolute top-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded pointer-events-none">
                  <p className="font-medium">Video 2</p>
                  <p>{video2Info.width}x{video2Info.height}</p>
                  <p>{video2Info.duration.toFixed(2)}s</p>
                </div>
              )}
            </>
          ) : (
            <div className={`aspect-video bg-zinc-800 rounded-lg flex items-center justify-center text-zinc-500 border-2 border-dashed ${dragOver2 ? "border-blue-500 bg-zinc-700" : "border-zinc-700"} transition-colors`}>
              <div className="text-center">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-12 w-12 mx-auto mb-2"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                  />
                </svg>
                <p>Video 2</p>
                <p className="text-xs mt-1">Drop video here</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <VideoControls
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        isMuted={isMuted}
        onPlayPause={handlePlayPause}
        onSeek={seek}
        onToggleMute={handleToggleMute}
        onStepFrame={stepFrame}
      />
    </div>
  );
}
