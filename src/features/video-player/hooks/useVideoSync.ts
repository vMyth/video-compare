import { useRef, useCallback, useEffect, useState } from "react";

interface VideoRefs {
  video1: React.RefObject<HTMLVideoElement | null>;
  video2: React.RefObject<HTMLVideoElement | null>;
}

interface TrimConfig {
  trimEnabled: boolean;
  video1TrimStart: number;
  video1TrimEnd: number;
  video2TrimStart: number;
  video2TrimEnd: number;
  effectiveDuration: number;
}

interface SyncState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
}

export function useVideoSync(refs: VideoRefs, trimConfig?: TrimConfig) {
  const animationFrameRef = useRef<number | null>(null);
  const [syncState, setSyncState] = useState<SyncState>({
    isPlaying: false,
    currentTime: 0,
    duration: 0,
  });

  const pauseRef = useRef<(() => void) | null>(null);

  const syncVideos = useCallback(() => {
    const v1 = refs.video1.current;
    const v2 = refs.video2.current;

    if (!v1 || !v2) return;

    // Check if either video has reached its trim end
    if (trimConfig?.trimEnabled) {
      const v1AtEnd = v1.currentTime >= trimConfig.video1TrimEnd - 0.05;
      const v2AtEnd = v2.currentTime >= trimConfig.video2TrimEnd - 0.05;

      if (v1AtEnd || v2AtEnd) {
        // Stop playback at trim end
        if (pauseRef.current) {
          pauseRef.current();
        }
        return;
      }
    }

    // Calculate relative time for display
    const v1Offset = trimConfig?.trimEnabled ? trimConfig.video1TrimStart : 0;
    const v2Offset = trimConfig?.trimEnabled ? trimConfig.video2TrimStart : 0;

    // Sync based on relative positions within trim regions
    const v1RelativeTime = v1.currentTime - v1Offset;
    const v2RelativeTime = v2.currentTime - v2Offset;
    const drift = Math.abs(v1RelativeTime - v2RelativeTime);

    if (drift > 0.1) {
      // Sync video2 to match video1's relative position
      v2.currentTime = v2Offset + v1RelativeTime;
    }

    setSyncState((prev) => ({
      ...prev,
      currentTime: v1RelativeTime,
    }));

    if (syncState.isPlaying) {
      animationFrameRef.current = requestAnimationFrame(syncVideos);
    }
  }, [refs, syncState.isPlaying, trimConfig]);

  const play = useCallback(async () => {
    const v1 = refs.video1.current;
    const v2 = refs.video2.current;

    // Apply trim start offsets if trimming enabled
    if (trimConfig?.trimEnabled) {
      if (v1 && v1.currentTime < trimConfig.video1TrimStart) {
        v1.currentTime = trimConfig.video1TrimStart;
      }
      if (v2 && v2.currentTime < trimConfig.video2TrimStart) {
        v2.currentTime = trimConfig.video2TrimStart;
      }
    }

    if (v1) await v1.play().catch(() => {});
    if (v2) await v2.play().catch(() => {});

    setSyncState((prev) => ({ ...prev, isPlaying: true }));
  }, [refs, trimConfig]);

  const pause = useCallback(() => {
    const v1 = refs.video1.current;
    const v2 = refs.video2.current;

    if (v1) v1.pause();
    if (v2) v2.pause();

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    setSyncState((prev) => ({ ...prev, isPlaying: false }));
  }, [refs]);

  const seek = useCallback(
    (time: number) => {
      const v1 = refs.video1.current;
      const v2 = refs.video2.current;

      let v1Time = time;
      let v2Time = time;

      if (trimConfig?.trimEnabled) {
        // Time is relative to trimmed start, convert to absolute
        v1Time = trimConfig.video1TrimStart + time;
        v2Time = trimConfig.video2TrimStart + time;

        // Clamp to trim boundaries
        v1Time = Math.max(
          trimConfig.video1TrimStart,
          Math.min(v1Time, trimConfig.video1TrimEnd)
        );
        v2Time = Math.max(
          trimConfig.video2TrimStart,
          Math.min(v2Time, trimConfig.video2TrimEnd)
        );
      }

      if (v1) v1.currentTime = v1Time;
      if (v2) v2.currentTime = v2Time;

      setSyncState((prev) => ({ ...prev, currentTime: time }));
    },
    [refs, trimConfig]
  );

  const setDuration = useCallback((duration: number) => {
    setSyncState((prev) => ({ ...prev, duration }));
  }, []);

  // Store pause ref for use in syncVideos
  useEffect(() => {
    pauseRef.current = pause;
  }, [pause]);

  // Start sync loop when playing
  useEffect(() => {
    if (syncState.isPlaying) {
      animationFrameRef.current = requestAnimationFrame(syncVideos);
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [syncState.isPlaying, syncVideos]);

  const stepFrame = useCallback(
    (direction: 1 | -1) => {
      const v1 = refs.video1.current;
      const v2 = refs.video2.current;

      // Assume ~30fps, each frame is ~0.033s
      const frameTime = 1 / 30;
      const step = frameTime * direction;

      let newRelativeTime = syncState.currentTime + step;
      const maxDuration = trimConfig?.trimEnabled
        ? trimConfig.effectiveDuration
        : syncState.duration;

      newRelativeTime = Math.max(0, Math.min(newRelativeTime, maxDuration));

      let v1Time = newRelativeTime;
      let v2Time = newRelativeTime;

      if (trimConfig?.trimEnabled) {
        v1Time = trimConfig.video1TrimStart + newRelativeTime;
        v2Time = trimConfig.video2TrimStart + newRelativeTime;
      }

      if (v1) v1.currentTime = v1Time;
      if (v2) v2.currentTime = v2Time;

      setSyncState((prev) => ({ ...prev, currentTime: newRelativeTime }));
    },
    [refs, syncState.currentTime, syncState.duration, trimConfig]
  );

  return {
    play,
    pause,
    seek,
    setDuration,
    stepFrame,
    isPlaying: syncState.isPlaying,
    currentTime: syncState.currentTime,
    duration: syncState.duration,
  };
}
