interface RadioGroupProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly T[];
  disabled?: boolean;
  tooltip?: string;
  formatOption?: (option: T) => string;
  inline?: boolean;
}

export function RadioGroup<T extends string>({
  label,
  value,
  onChange,
  options,
  disabled = false,
  tooltip,
  formatOption = (o) => o,
  inline = true,
}: RadioGroupProps<T>) {
  return (
    <div className={`flex ${inline ? 'items-center' : 'flex-col'} gap-4`}>
      <label className="text-sm text-hd-text-secondary w-40 shrink-0" title={tooltip}>
        {label}
      </label>
      <div className={`flex ${inline ? 'flex-wrap' : 'flex-col'} gap-3`}>
        {options.map((option) => (
          <label key={option} className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name={label}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
              disabled={disabled}
              className="checkbox"
            />
            <span className="text-sm">{formatOption(option)}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
