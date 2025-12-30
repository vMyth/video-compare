import { useRef, useCallback } from "react";

interface TrimSliderProps {
  totalDuration: number;
  trimStart: number;
  trimEnd: number;
  label: string;
  isLongerVideo: boolean;
  disabled?: boolean;
}

export function TrimSlider({
  totalDuration,
  trimStart,
  trimEnd,
  label,
  isLongerVideo,
  disabled = false,
}: TrimSliderProps) {
  const sliderRef = useRef<HTMLDivElement>(null);

  const getPercentage = useCallback(
    (value: number) => {
      if (totalDuration === 0) return 0;
      return (value / totalDuration) * 100;
    },
    [totalDuration]
  );

  const startPercent = getPercentage(trimStart);
  const endPercent = getPercentage(trimEnd);
  const activeWidth = endPercent - startPercent;

  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-zinc-400 w-16 shrink-0">{label}</span>
      <div
        ref={sliderRef}
        className={`relative h-6 flex-1 rounded overflow-hidden ${
          disabled ? "opacity-50" : ""
        }`}
      >
        {/* Background (full duration) */}
        <div className="absolute inset-0 bg-zinc-700" />

        {/* Trimmed region at start (if any) */}
        {startPercent > 0 && (
          <div
            className="absolute inset-y-0 left-0 bg-zinc-800"
            style={{ width: `${startPercent}%` }}
          >
            <div className="absolute inset-0 opacity-50 bg-stripes" />
          </div>
        )}

        {/* Active region */}
        <div
          className={`absolute inset-y-0 ${
            isLongerVideo ? "bg-blue-600" : "bg-green-600"
          }`}
          style={{
            left: `${startPercent}%`,
            width: `${activeWidth}%`,
          }}
        />

        {/* Trimmed region at end (if any) */}
        {endPercent < 100 && (
          <div
            className="absolute inset-y-0 right-0 bg-zinc-800"
            style={{ width: `${100 - endPercent}%` }}
          >
            <div className="absolute inset-0 opacity-50 bg-stripes" />
          </div>
        )}

        {/* Time markers */}
        <div className="absolute inset-0 flex items-center justify-between px-2 pointer-events-none">
          <span className="text-[10px] text-white/70">
            {trimStart.toFixed(1)}s
          </span>
          <span className="text-[10px] text-white/70">
            {trimEnd.toFixed(1)}s
          </span>
        </div>
      </div>
      <span className="text-xs text-zinc-400 w-14 text-right shrink-0">
        {totalDuration.toFixed(1)}s
      </span>
    </div>
  );
}
