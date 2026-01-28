import { useState } from 'react';
import { usePresetsStore, useParametersStore } from '../../stores';

interface PresetDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PresetDialog({ isOpen, onClose }: PresetDialogProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const { presets, activePresetId, deletePreset, duplicatePreset } = usePresetsStore();
  const parameters = useParametersStore((s) => s.parameters);

  if (!isOpen) return null;

  const handleSave = async () => {
    if (!name.trim()) return;
    setIsSaving(true);

    try {
      const { io, ...paramWithoutIo } = parameters;
      const result = await window.electron.presets.command({
        action: 'save',
        preset: {
          name: name.trim(),
          description: description.trim(),
          parameters: paramWithoutIo,
          isBuiltIn: false,
          tags: [],
        },
      });

      if (result.success && result.preset) {
        usePresetsStore.getState().addPreset(result.preset);
        usePresetsStore.getState().setActivePreset(result.preset.id);
        setName('');
        setDescription('');
        onClose();
      }
    } catch {
      // Error handled by IPC
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (presetId: string) => {
    const preset = presets.find((p) => p.id === presetId);
    if (!preset || preset.isBuiltIn) return;
    if (!confirm(`Delete preset "${preset.name}"?`)) return;
    await deletePreset(presetId);
  };

  const handleDuplicate = async (presetId: string) => {
    const preset = presets.find((p) => p.id === presetId);
    if (!preset) return;
    await duplicatePreset(presetId, `${preset.name} (Copy)`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div
        className="bg-hd-bg-secondary border border-hd-border rounded-xl shadow-2xl w-full max-w-lg max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-hd-border">
          <h2 className="text-lg font-semibold">Manage Presets</h2>
          <button
            onClick={onClose}
            className="p-1 text-hd-text-muted hover:text-hd-text-primary rounded"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Save New Preset */}
        <div className="px-6 py-4 border-b border-hd-border">
          <h3 className="text-sm font-semibold text-hd-text-secondary mb-3">Save Current Settings</h3>
          <div className="space-y-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Preset name"
              className="input-field w-full"
              autoFocus
            />
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description (optional)"
              className="input-field w-full"
            />
            <button
              onClick={handleSave}
              disabled={!name.trim() || isSaving}
              className="btn-primary text-sm w-full"
            >
              {isSaving ? 'Saving...' : 'Save Preset'}
            </button>
          </div>
        </div>

        {/* Existing Presets */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <h3 className="text-sm font-semibold text-hd-text-secondary mb-3">Existing Presets</h3>
          <div className="space-y-2">
            {presets.map((preset) => (
              <div
                key={preset.id}
                className={`
                  flex items-center justify-between p-3 rounded-lg border
                  ${preset.id === activePresetId
                    ? 'border-hd-accent-primary bg-hd-bg-tertiary/50'
                    : 'border-hd-border bg-hd-bg-primary'}
                `}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium truncate">{preset.name}</span>
                    {preset.isBuiltIn && (
                      <span className="text-[10px] px-1.5 py-0.5 bg-hd-bg-tertiary text-hd-text-muted rounded">
                        Built-in
                      </span>
                    )}
                    {preset.id === activePresetId && (
                      <span className="text-[10px] px-1.5 py-0.5 bg-hd-accent-primary/20 text-hd-accent-primary rounded">
                        Active
                      </span>
                    )}
                  </div>
                  {preset.description && (
                    <p className="text-xs text-hd-text-muted truncate mt-0.5">{preset.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-1 ml-3">
                  <button
                    onClick={() => handleDuplicate(preset.id)}
                    className="p-1.5 text-hd-text-muted hover:text-hd-text-primary hover:bg-hd-bg-tertiary rounded"
                    title="Duplicate"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </button>
                  {!preset.isBuiltIn && (
                    <button
                      onClick={() => handleDelete(preset.id)}
                      className="p-1.5 text-red-400 hover:text-red-300 hover:bg-hd-bg-tertiary rounded"
                      title="Delete"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
