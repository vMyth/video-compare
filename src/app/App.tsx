import { useState } from "react";
import { FilePicker } from "../features/file-picker/components/FilePicker";
import { SyncedVideoPlayer } from "../features/video-player/components/SyncedVideoPlayer";
import { TrimControls } from "../features/trim/components/TrimControls";
import { ExportModal } from "../features/export/components/ExportModal";
import { useVideoStore } from "../stores/videoStore";

function App() {
  const { video1Path, video2Path, setVideo1, setVideo2 } = useVideoStore();
  const [showExportModal, setShowExportModal] = useState(false);

  const canExport = video1Path && video2Path;

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <div className="max-w-7xl mx-auto p-6">
        <header className="mb-6">
          <h1 className="text-2xl font-bold">Video Compare</h1>
          <p className="text-zinc-400 text-sm">
            Compare two videos side by side and export them as one
          </p>
        </header>

        <div className="flex flex-wrap gap-4 mb-6">
          <FilePicker
            label="Select Video 1"
            currentPath={video1Path}
            onFileSelected={setVideo1}
          />
          <FilePicker
            label="Select Video 2"
            currentPath={video2Path}
            onFileSelected={setVideo2}
          />

          <button
            onClick={() => setShowExportModal(true)}
            disabled={!canExport}
            className="ml-auto px-4 py-2 bg-green-600 hover:bg-green-500 disabled:bg-zinc-700 disabled:text-zinc-500 disabled:cursor-not-allowed rounded-lg transition-colors flex items-center gap-2"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
            Export
          </button>
        </div>

        <SyncedVideoPlayer video1Path={video1Path} video2Path={video2Path} />

        {/* Trim controls - only shown when both videos are loaded */}
        {video1Path && video2Path && <TrimControls />}

        <div className="mt-6 text-center text-zinc-500 text-sm">
          <p>Keyboard shortcuts: Space = Play/Pause, Arrow keys = Seek, M = Mute</p>
        </div>
      </div>

      {canExport && (
        <ExportModal
          isOpen={showExportModal}
          onClose={() => setShowExportModal(false)}
          video1Path={video1Path}
          video2Path={video2Path}
        />
      )}
    </div>
  );
}

export default App;
