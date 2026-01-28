interface SpinboxProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  disabled?: boolean;
  tooltip?: string;
}

export function Spinbox({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  disabled = false,
  tooltip,
}: SpinboxProps) {
  const handleChange = (newValue: number) => {
    const clamped = Math.min(max, Math.max(min, newValue));
    onChange(clamped);
  };

  return (
    <div className="flex items-center gap-4">
      <label className="text-sm text-hd-text-secondary w-40 shrink-0" title={tooltip}>
        {label}
      </label>
      <div className="flex items-center">
        <button
          onClick={() => handleChange(value - step)}
          disabled={disabled || value <= min}
          className="px-2 py-1 bg-hd-bg-tertiary border border-hd-border rounded-l-md hover:bg-hd-border disabled:opacity-50 disabled:cursor-not-allowed"
        >
          -
        </button>
        <input
          type="number"
          value={value}
          onChange={(e) => handleChange(parseFloat(e.target.value) || min)}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          className="w-20 px-2 py-1 bg-hd-bg-secondary border-y border-hd-border text-center"
        />
        <button
          onClick={() => handleChange(value + step)}
          disabled={disabled || value >= max}
          className="px-2 py-1 bg-hd-bg-tertiary border border-hd-border rounded-r-md hover:bg-hd-border disabled:opacity-50 disabled:cursor-not-allowed"
        >
          +
        </button>
      </div>
    </div>
  );
}
