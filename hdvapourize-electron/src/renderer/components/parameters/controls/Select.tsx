// Option type: can be plain value or object with value/label
type OptionItem<T> = T | { value: T; label: string };

interface SelectProps<T extends string | number> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly OptionItem<T>[];
  disabled?: boolean;
  tooltip?: string;
  formatOption?: (option: T) => string;
}

// Type guard for object options
function isObjectOption<T>(option: OptionItem<T>): option is { value: T; label: string } {
  return typeof option === 'object' && option !== null && 'value' in option && 'label' in option;
}

export function Select<T extends string | number>({
  label,
  value,
  onChange,
  options,
  disabled = false,
  tooltip,
  formatOption = (o) => String(o),
}: SelectProps<T>) {
  return (
    <div className="flex items-center gap-4">
      <label className="text-sm text-hd-text-secondary w-40 shrink-0" title={tooltip}>
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => {
          const newValue = typeof value === 'number'
            ? (parseFloat(e.target.value) as T)
            : (e.target.value as T);
          onChange(newValue);
        }}
        disabled={disabled}
        className="select-field flex-1"
      >
        {options.map((option) => {
          if (isObjectOption(option)) {
            return (
              <option key={String(option.value)} value={option.value}>
                {option.label}
              </option>
            );
          }
          return (
            <option key={String(option)} value={option}>
              {formatOption(option)}
            </option>
          );
        })}
      </select>
    </div>
  );
}
