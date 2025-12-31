import { create } from "zustand";

interface TrimSettings {
  longerVideo: "video1" | "video2" | null;
  trimMode: "front" | "back";
  video1TrimStart: number;
  video1TrimEnd: number;
  video2TrimStart: number;
  video2TrimEnd: number;
  effectiveDuration: number;
  trimEnabled: boolean;
}

interface VideoInfo {
  width: number;
  height: number;
  duration: number;
  fileName: string;
}

interface VideoState {
  video1Path: string | null;
  video2Path: string | null;
  video1Duration: number;
  video2Duration: number;
  video1Info: VideoInfo | null;
  video2Info: VideoInfo | null;
  showInfoOverlay: boolean;
  isPlaying: boolean;
  currentTime: number;
  isMuted: boolean;
  trimSettings: TrimSettings;

  setVideo1: (path: string | null) => void;
  setVideo2: (path: string | null) => void;
  setVideo1Duration: (duration: number) => void;
  setVideo2Duration: (duration: number) => void;
  setVideo1Info: (info: VideoInfo | null) => void;
  setVideo2Info: (info: VideoInfo | null) => void;
  setShowInfoOverlay: (show: boolean) => void;
  toggleInfoOverlay: () => void;
  setIsPlaying: (playing: boolean) => void;
  setCurrentTime: (time: number) => void;
  setMuted: (muted: boolean) => void;
  setTrimMode: (mode: "front" | "back") => void;
  setTrimEnabled: (enabled: boolean) => void;
  computeTrimSettings: () => void;
  swapVideos: () => void;
  reset: () => void;
}

const defaultTrimSettings: TrimSettings = {
  longerVideo: null,
  trimMode: "back",
  video1TrimStart: 0,
  video1TrimEnd: 0,
  video2TrimStart: 0,
  video2TrimEnd: 0,
  effectiveDuration: 0,
  trimEnabled: true,
};

export const useVideoStore = create<VideoState>((set, get) => ({
  video1Path: null,
  video2Path: null,
  video1Duration: 0,
  video2Duration: 0,
  video1Info: null,
  video2Info: null,
  showInfoOverlay: false,
  isPlaying: false,
  currentTime: 0,
  isMuted: false,
  trimSettings: defaultTrimSettings,

  setVideo1: (path) => {
    set({ video1Path: path, video1Info: null, video1Duration: 0 });
    get().computeTrimSettings();
  },
  setVideo2: (path) => {
    set({ video2Path: path, video2Info: null, video2Duration: 0 });
    get().computeTrimSettings();
  },
  setVideo1Info: (info) => set({ video1Info: info }),
  setVideo2Info: (info) => set({ video2Info: info }),
  setShowInfoOverlay: (show) => set({ showInfoOverlay: show }),
  toggleInfoOverlay: () => set((state) => ({ showInfoOverlay: !state.showInfoOverlay })),
  setVideo1Duration: (duration) => {
    set({ video1Duration: duration });
    get().computeTrimSettings();
  },
  setVideo2Duration: (duration) => {
    set({ video2Duration: duration });
    get().computeTrimSettings();
  },
  setIsPlaying: (playing) => set({ isPlaying: playing }),
  setCurrentTime: (time) => set({ currentTime: time }),
  setMuted: (muted) => set({ isMuted: muted }),

  setTrimMode: (mode) => {
    set((state) => ({
      trimSettings: { ...state.trimSettings, trimMode: mode },
    }));
    get().computeTrimSettings();
  },

  setTrimEnabled: (enabled) => {
    set((state) => ({
      trimSettings: { ...state.trimSettings, trimEnabled: enabled },
    }));
  },

  swapVideos: () => {
    const state = get();
    set({
      video1Path: state.video2Path,
      video2Path: state.video1Path,
      video1Duration: state.video2Duration,
      video2Duration: state.video1Duration,
      video1Info: state.video2Info,
      video2Info: state.video1Info,
    });
    get().computeTrimSettings();
  },

  computeTrimSettings: () => {
    const state = get();
    const d1 = state.video1Duration;
    const d2 = state.video2Duration;

    // If either video not loaded, reset trim settings
    if (d1 === 0 || d2 === 0) {
      set((s) => ({
        trimSettings: {
          ...s.trimSettings,
          longerVideo: null,
          effectiveDuration: 0,
          video1TrimStart: 0,
          video1TrimEnd: 0,
          video2TrimStart: 0,
          video2TrimEnd: 0,
        },
      }));
      return;
    }

    const longerVideo = d1 > d2 ? "video1" : d1 < d2 ? "video2" : null;
    const shorterDuration = Math.min(d1, d2);
    const trimMode = state.trimSettings.trimMode;

    let v1Start = 0,
      v1End = d1,
      v2Start = 0,
      v2End = d2;

    if (longerVideo === "video1") {
      const trimAmount = d1 - shorterDuration;
      if (trimMode === "front") {
        v1Start = trimAmount;
        v1End = d1;
      } else {
        v1Start = 0;
        v1End = shorterDuration;
      }
    } else if (longerVideo === "video2") {
      const trimAmount = d2 - shorterDuration;
      if (trimMode === "front") {
        v2Start = trimAmount;
        v2End = d2;
      } else {
        v2Start = 0;
        v2End = shorterDuration;
      }
    }

    set((s) => ({
      trimSettings: {
        ...s.trimSettings,
        longerVideo,
        effectiveDuration: shorterDuration,
        video1TrimStart: v1Start,
        video1TrimEnd: v1End,
        video2TrimStart: v2Start,
        video2TrimEnd: v2End,
      },
    }));
  },

  reset: () =>
    set({
      video1Path: null,
      video2Path: null,
      video1Duration: 0,
      video2Duration: 0,
      video1Info: null,
      video2Info: null,
      showInfoOverlay: false,
      isPlaying: false,
      currentTime: 0,
      isMuted: false,
      trimSettings: defaultTrimSettings,
    }),
}));
