import { usePresetsStore, useParametersStore } from '../../stores';

interface HeaderProps {
  onOpenPresetDialog: () => void;
}

export function Header({ onOpenPresetDialog }: HeaderProps) {
  const { presets, activePresetId, hasUnsavedChanges, loadPreset } = usePresetsStore();
  const { setParametersFromPreset } = useParametersStore();

  const handlePresetChange = async (presetId: string) => {
    const preset = await loadPreset(presetId);
    if (preset) {
      setParametersFromPreset(preset.parameters);
    }
  };

  return (
    <header className="flex items-center justify-between px-4 py-3 bg-hd-bg-secondary border-b border-hd-border">
      {/* Logo and title */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-hd-accent-primary rounded-lg flex items-center justify-center">
          <span className="text-white font-bold text-sm">HD</span>
        </div>
        <div>
          <h1 className="text-lg font-semibold text-hd-text-primary">HDVapourize</h1>
          <p className="text-xs text-hd-text-muted">Professional Video Deinterlacing</p>
        </div>
      </div>

      {/* Preset selector */}
      <div className="flex items-center gap-3">
        <label className="text-sm text-hd-text-secondary">Preset:</label>
        <div className="relative">
          <select
            value={activePresetId || ''}
            onChange={(e) => handlePresetChange(e.target.value)}
            className="select-field min-w-[200px]"
          >
            <option value="">Select a preset...</option>
            {presets.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name}
                {preset.isBuiltIn ? ' (Built-in)' : ''}
              </option>
            ))}
          </select>
          {hasUnsavedChanges && (
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-hd-accent-primary rounded-full" />
          )}
        </div>

        {/* Save preset button */}
        <button
          className="btn-secondary text-sm"
          onClick={onOpenPresetDialog}
        >
          Save Preset
        </button>
      </div>

      {/* Window controls (for custom titlebar if needed) */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => window.electron.window.minimize()}
          className="p-2 hover:bg-hd-border rounded transition-colors"
          aria-label="Minimize"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
          </svg>
        </button>
        <button
          onClick={() => window.electron.window.maximize()}
          className="p-2 hover:bg-hd-border rounded transition-colors"
          aria-label="Maximize"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
            />
          </svg>
        </button>
        <button
          onClick={() => window.electron.window.close()}
          className="p-2 hover:bg-red-600 rounded transition-colors"
          aria-label="Close"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>
    </header>
  );
}
