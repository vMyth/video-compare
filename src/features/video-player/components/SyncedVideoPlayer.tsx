import { useRef, useEffect } from "react";
import { useVideoSync } from "../hooks/useVideoSync";
import { VideoControls } from "./VideoControls";
import { getVideoSource } from "../../../services/tauri";
import { useVideoStore } from "../../../stores/videoStore";

interface SyncedVideoPlayerProps {
  video1Path: string | null;
  video2Path: string | null;
}

export function SyncedVideoPlayer({ video1Path, video2Path }: SyncedVideoPlayerProps) {
  const video1Ref = useRef<HTMLVideoElement>(null);
  const video2Ref = useRef<HTMLVideoElement>(null);

  const { trimSettings, setVideo1Duration, setVideo2Duration, isMuted, setMuted } = useVideoStore();

  const trimConfig = {
    trimEnabled: trimSettings.trimEnabled,
    video1TrimStart: trimSettings.video1TrimStart,
    video1TrimEnd: trimSettings.video1TrimEnd,
    video2TrimStart: trimSettings.video2TrimStart,
    video2TrimEnd: trimSettings.video2TrimEnd,
    effectiveDuration: trimSettings.effectiveDuration,
  };

  const { play, pause, seek, setDuration, isPlaying, currentTime, duration } =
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

  const handleLoadedMetadata = () => {
    const v1 = video1Ref.current;
    const v2 = video2Ref.current;

    const d1 = v1?.duration || 0;
    const d2 = v2?.duration || 0;

    // Update durations in store (this triggers trim computation)
    if (d1 > 0) setVideo1Duration(d1);
    if (d2 > 0) setVideo2Duration(d2);

    // Use effective duration if trim enabled, otherwise max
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
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPlaying, currentTime, duration, seek, isMuted]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-4">
        <div className="flex-1">
          {video1Path ? (
            <video
              ref={video1Ref}
              src={getVideoSource(video1Path)}
              onLoadedMetadata={handleLoadedMetadata}
              onError={(e) => console.error("Video 1 error:", e, (e.target as HTMLVideoElement).error)}
              onCanPlay={() => console.log("Video 1 can play")}
              controls
              className="w-full rounded-lg bg-black aspect-video object-contain"
            />
          ) : (
            <div className="aspect-video bg-zinc-800 rounded-lg flex items-center justify-center text-zinc-500">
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
              </div>
            </div>
          )}
        </div>
        <div className="flex-1">
          {video2Path ? (
            <video
              ref={video2Ref}
              src={getVideoSource(video2Path)}
              onLoadedMetadata={handleLoadedMetadata}
              onError={(e) => console.error("Video 2 error:", e, (e.target as HTMLVideoElement).error)}
              onCanPlay={() => console.log("Video 2 can play")}
              controls
              className="w-full rounded-lg bg-black aspect-video object-contain"
            />
          ) : (
            <div className="aspect-video bg-zinc-800 rounded-lg flex items-center justify-center text-zinc-500">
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
      />
    </div>
  );
}
