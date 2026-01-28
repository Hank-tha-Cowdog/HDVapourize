interface CheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  tooltip?: string;
}

export function Checkbox({
  label,
  checked,
  onChange,
  disabled = false,
  tooltip,
}: CheckboxProps) {
  return (
    <label className="flex items-center gap-3 cursor-pointer" title={tooltip}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
        className="checkbox"
      />
      <span className="text-sm">{label}</span>
    </label>
  );
}
