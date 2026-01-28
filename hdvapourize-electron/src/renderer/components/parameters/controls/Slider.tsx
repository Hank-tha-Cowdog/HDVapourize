interface SliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  tooltip?: string;
  formatValue?: (value: number) => string;
}

export function Slider({
  label,
  value,
  onChange,
  min,
  max,
  step,
  disabled = false,
  tooltip,
  formatValue = (v) => v.toString(),
}: SliderProps) {
  return (
    <div className="flex items-center gap-4">
      <label className="text-sm text-hd-text-secondary w-40 shrink-0" title={tooltip}>
        {label}
      </label>
      <input
        type="range"
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        className="slider flex-1"
      />
      <span className="text-sm font-mono w-16 text-right">{formatValue(value)}</span>
    </div>
  );
}
