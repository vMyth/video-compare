interface TrimNumberInputProps {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  label: string;
  disabled?: boolean;
}

export function TrimNumberInput({
  value,
  onChange,
  min,
  max,
  label,
  disabled = false,
}: TrimNumberInputProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = parseFloat(e.target.value);
    if (!isNaN(newValue)) {
      onChange(Math.max(min, Math.min(max, newValue)));
    }
  };

  const step = 0.1;

  const increment = () => {
    const newValue = Math.min(max, value + step);
    onChange(newValue);
  };

  const decrement = () => {
    const newValue = Math.max(min, value - step);
    onChange(newValue);
  };

  return (
    <div className="flex items-center gap-1">
      <span className="text-xs text-zinc-400 w-10">{label}:</span>
      <button
        type="button"
        onClick={decrement}
        disabled={disabled || value <= min}
        className="w-6 h-6 flex items-center justify-center bg-zinc-700 hover:bg-zinc-600 disabled:opacity-50 disabled:cursor-not-allowed rounded text-sm"
      >
        -
      </button>
      <input
        type="number"
        value={value.toFixed(2)}
        onChange={handleChange}
        disabled={disabled}
        min={min}
        max={max}
        step={step}
        className="w-16 px-2 py-1 bg-zinc-800 border border-zinc-600 rounded text-sm text-center disabled:opacity-50"
      />
      <button
        type="button"
        onClick={increment}
        disabled={disabled || value >= max}
        className="w-6 h-6 flex items-center justify-center bg-zinc-700 hover:bg-zinc-600 disabled:opacity-50 disabled:cursor-not-allowed rounded text-sm"
      >
        +
      </button>
    </div>
  );
}
