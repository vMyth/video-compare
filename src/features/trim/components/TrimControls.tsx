import { useVideoStore } from "../../../stores/videoStore";
import { TrimSlider } from "./TrimSlider";

export function TrimControls() {
  const {
    video1Duration,
    video2Duration,
    trimSettings,
    setTrimMode,
    setTrimEnabled,
  } = useVideoStore();

  const durationDifference = Math.abs(video1Duration - video2Duration);
  const hasLengthMismatch = durationDifference > 0.1;

  // Don't show if videos are same length or not both loaded
  if (!hasLengthMismatch || video1Duration === 0 || video2Duration === 0) {
    return null;
  }

  const longerVideoLabel =
    trimSettings.longerVideo === "video1" ? "Video 1" : "Video 2";

  return (
    <div className="p-4 bg-zinc-900 rounded-lg mt-4 space-y-4">
      {/* Header with duration info */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 text-sm">
          <span>
            Video 1:{" "}
            <span className="text-blue-400">{video1Duration.toFixed(2)}s</span>
          </span>
          <span className="text-zinc-500">|</span>
          <span>
            Video 2:{" "}
            <span className="text-green-400">{video2Duration.toFixed(2)}s</span>
          </span>
          <span className="text-zinc-500">|</span>
          <span>
            Difference:{" "}
            <span className="text-yellow-400">
              {durationDifference.toFixed(2)}s
            </span>
          </span>
        </div>
      </div>

      {/* Enable/disable toggle */}
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={trimSettings.trimEnabled}
          onChange={(e) => setTrimEnabled(e.target.checked)}
          className="w-4 h-4 rounded bg-zinc-700 border-zinc-600 text-blue-500 focus:ring-blue-500 focus:ring-offset-zinc-900"
        />
        <span className="text-sm">
          Enable Trimming{" "}
          <span className="text-zinc-500">
            (match {longerVideoLabel} to shorter video)
          </span>
        </span>
      </label>

      {trimSettings.trimEnabled && (
        <>
          {/* Front/Back radio buttons */}
          <div className="flex gap-6">
            <span className="text-sm text-zinc-400">Trim from:</span>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="trimMode"
                value="front"
                checked={trimSettings.trimMode === "front"}
                onChange={() => setTrimMode("front")}
                className="w-4 h-4 bg-zinc-700 border-zinc-600 text-blue-500 focus:ring-blue-500"
              />
              <span className="text-sm">
                Front{" "}
                <span className="text-zinc-500">
                  (remove beginning of {longerVideoLabel})
                </span>
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="trimMode"
                value="back"
                checked={trimSettings.trimMode === "back"}
                onChange={() => setTrimMode("back")}
                className="w-4 h-4 bg-zinc-700 border-zinc-600 text-blue-500 focus:ring-blue-500"
              />
              <span className="text-sm">
                Back{" "}
                <span className="text-zinc-500">
                  (remove end of {longerVideoLabel})
                </span>
              </span>
            </label>
          </div>

          {/* Timeline sliders */}
          <div className="space-y-2">
            <TrimSlider
              totalDuration={video1Duration}
              trimStart={trimSettings.video1TrimStart}
              trimEnd={trimSettings.video1TrimEnd}
              label="Video 1"
              isLongerVideo={trimSettings.longerVideo === "video1"}
            />
            <TrimSlider
              totalDuration={video2Duration}
              trimStart={trimSettings.video2TrimStart}
              trimEnd={trimSettings.video2TrimEnd}
              label="Video 2"
              isLongerVideo={trimSettings.longerVideo === "video2"}
            />
          </div>

          {/* Effective duration */}
          <div className="text-sm text-zinc-400 pt-2 border-t border-zinc-800">
            Effective Duration:{" "}
            <span className="text-white font-medium">
              {trimSettings.effectiveDuration.toFixed(2)}s
            </span>
          </div>
        </>
      )}
    </div>
  );
}
