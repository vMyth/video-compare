import { useState, useEffect, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

interface ExportProgress {
  progress: number;
  status: string;
}

interface ExportOptions {
  preset: "ultrafast" | "fast" | "medium" | "slow";
  quality: number;
  video1Start: number;
  video1End: number;
  video2Start: number;
  video2End: number;
  trimEnabled: boolean;
  audioSource: "none" | "video1" | "video2";
}

export function useExport() {
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unlistenProgress = listen<ExportProgress>("export-progress", (event) => {
      setProgress(event.payload);
    });

    const unlistenComplete = listen("export-complete", () => {
      setIsExporting(false);
      setProgress(null);
    });

    const unlistenError = listen<string>("export-error", (event) => {
      setError(event.payload);
      setIsExporting(false);
      setProgress(null);
    });

    return () => {
      unlistenProgress.then((fn) => fn());
      unlistenComplete.then((fn) => fn());
      unlistenError.then((fn) => fn());
    };
  }, []);

  const startExport = useCallback(
    async (
      video1Path: string,
      video2Path: string,
      outputPath: string,
      options: ExportOptions
    ) => {
      setIsExporting(true);
      setError(null);
      setProgress({ progress: 0, status: "Starting export..." });

      try {
        await invoke("export_side_by_side", {
          video1Path,
          video2Path,
          outputPath,
          preset: options.preset,
          quality: options.quality,
          video1Start: options.video1Start,
          video1End: options.video1End,
          video2Start: options.video2Start,
          video2End: options.video2End,
          trimEnabled: options.trimEnabled,
          audioSource: options.audioSource,
        });
      } catch (e) {
        setError(e as string);
        setIsExporting(false);
        setProgress(null);
      }
    },
    []
  );

  const cancelExport = useCallback(async () => {
    try {
      await invoke("cancel_export");
    } catch (e) {
      console.error("Failed to cancel export:", e);
    }
    setIsExporting(false);
    setProgress(null);
  }, []);

  return {
    isExporting,
    progress,
    error,
    startExport,
    cancelExport,
  };
}
