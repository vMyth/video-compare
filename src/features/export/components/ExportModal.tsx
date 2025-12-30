import { useState } from "react";
import { save } from "@tauri-apps/plugin-dialog";
import { useExport } from "../hooks/useExport";

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  video1Path: string;
  video2Path: string;
}

export function ExportModal({
  isOpen,
  onClose,
  video1Path,
  video2Path,
}: ExportModalProps) {
  const { isExporting, progress, error, startExport, cancelExport } = useExport();
  const [preset, setPreset] = useState<"fast" | "medium" | "slow">("medium");
  const [quality, setQuality] = useState(23);

  const handleExport = async () => {
    const outputPath = await save({
      filters: [{ name: "Video", extensions: ["mp4"] }],
      defaultPath: "comparison.mp4",
    });

    if (outputPath) {
      await startExport(video1Path, video2Path, outputPath, {
        preset,
        quality,
      });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="bg-zinc-800 p-6 rounded-xl w-96 border border-zinc-700 shadow-xl">
        <h2 className="text-xl font-bold mb-4">Export Video</h2>

        {!isExporting ? (
          <>
            <div className="mb-4">
              <label className="block text-sm text-zinc-400 mb-2">
                Speed/Quality Preset
              </label>
              <select
                value={preset}
                onChange={(e) => setPreset(e.target.value as "fast" | "medium" | "slow")}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
              >
                <option value="fast">Fast (Lower Quality)</option>
                <option value="medium">Medium (Balanced)</option>
                <option value="slow">Slow (Higher Quality)</option>
              </select>
            </div>

            <div className="mb-6">
              <label className="block text-sm text-zinc-400 mb-2">
                Quality (CRF: {quality})
              </label>
              <input
                type="range"
                min={18}
                max={28}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full"
              />
              <p className="text-xs text-zinc-500 mt-1">
                Lower = better quality, larger file
              </p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={onClose}
                className="flex-1 px-4 py-2 bg-zinc-700 hover:bg-zinc-600 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleExport}
                className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors"
              >
                Export
              </button>
            </div>
          </>
        ) : (
          <div>
            <div className="mb-4">
              <p className="text-sm mb-2">{progress?.status || "Processing..."}</p>
              <div className="w-full bg-zinc-700 rounded-full h-2.5">
                <div
                  className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
                  style={{ width: ((progress?.progress || 0) * 100) + "%" }}
                />
              </div>
              <p className="text-xs text-zinc-400 mt-1 text-right">
                {Math.round((progress?.progress || 0) * 100)}%
              </p>
            </div>

            <button
              onClick={cancelExport}
              className="w-full px-4 py-2 bg-red-600 hover:bg-red-500 rounded-lg transition-colors"
            >
              Cancel Export
            </button>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 bg-red-900/50 border border-red-700 rounded-lg">
            <p className="text-red-400 text-sm">{error}</p>
          </div>
        )}
      </div>
    </div>
  );
}
