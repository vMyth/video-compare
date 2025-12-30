import { create } from "zustand";

interface VideoState {
  video1Path: string | null;
  video2Path: string | null;
  video1Duration: number;
  video2Duration: number;
  isPlaying: boolean;
  currentTime: number;

  setVideo1: (path: string | null) => void;
  setVideo2: (path: string | null) => void;
  setVideo1Duration: (duration: number) => void;
  setVideo2Duration: (duration: number) => void;
  setIsPlaying: (playing: boolean) => void;
  setCurrentTime: (time: number) => void;
  reset: () => void;
}

export const useVideoStore = create<VideoState>((set) => ({
  video1Path: null,
  video2Path: null,
  video1Duration: 0,
  video2Duration: 0,
  isPlaying: false,
  currentTime: 0,

  setVideo1: (path) => set({ video1Path: path }),
  setVideo2: (path) => set({ video2Path: path }),
  setVideo1Duration: (duration) => set({ video1Duration: duration }),
  setVideo2Duration: (duration) => set({ video2Duration: duration }),
  setIsPlaying: (playing) => set({ isPlaying: playing }),
  setCurrentTime: (time) => set({ currentTime: time }),
  reset: () =>
    set({
      video1Path: null,
      video2Path: null,
      video1Duration: 0,
      video2Duration: 0,
      isPlaying: false,
      currentTime: 0,
    }),
}));
