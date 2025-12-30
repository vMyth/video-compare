import { useRef, useCallback, useEffect, useState } from "react";

interface VideoRefs {
  video1: React.RefObject<HTMLVideoElement | null>;
  video2: React.RefObject<HTMLVideoElement | null>;
}

interface SyncState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
}

export function useVideoSync(refs: VideoRefs) {
  const animationFrameRef = useRef<number | null>(null);
  const [syncState, setSyncState] = useState<SyncState>({
    isPlaying: false,
    currentTime: 0,
    duration: 0,
  });

  const syncVideos = useCallback(() => {
    const v1 = refs.video1.current;
    const v2 = refs.video2.current;

    if (!v1 || !v2) return;

    // Sync if drift exceeds threshold (100ms)
    const drift = Math.abs(v1.currentTime - v2.currentTime);
    if (drift > 0.1) {
      v2.currentTime = v1.currentTime;
    }

    setSyncState((prev) => ({
      ...prev,
      currentTime: v1.currentTime,
    }));

    if (syncState.isPlaying) {
      animationFrameRef.current = requestAnimationFrame(syncVideos);
    }
  }, [refs, syncState.isPlaying]);

  const play = useCallback(async () => {
    const v1 = refs.video1.current;
    const v2 = refs.video2.current;

    if (v1) await v1.play().catch(() => {});
    if (v2) await v2.play().catch(() => {});

    setSyncState((prev) => ({ ...prev, isPlaying: true }));
  }, [refs]);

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

      if (v1) v1.currentTime = time;
      if (v2) v2.currentTime = time;

      setSyncState((prev) => ({ ...prev, currentTime: time }));
    },
    [refs]
  );

  const setDuration = useCallback((duration: number) => {
    setSyncState((prev) => ({ ...prev, duration }));
  }, []);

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

  return {
    play,
    pause,
    seek,
    setDuration,
    isPlaying: syncState.isPlaying,
    currentTime: syncState.currentTime,
    duration: syncState.duration,
  };
}
