/**
 * Presets Store - Manages preset state and selection
 */

import { create } from 'zustand';
import { produce } from 'immer';
import type { Preset, PresetState } from '../../shared/types/presets';

interface PresetsStoreState extends PresetState {
  // Loading state
  isLoading: boolean;
  error: string | null;

  // Actions
  setPresets: (presets: Preset[]) => void;
  addPreset: (preset: Preset) => void;
  updatePreset: (presetId: string, updates: Partial<Preset>) => void;
  removePreset: (presetId: string) => void;
  setActivePreset: (presetId: string | null) => void;
  setHasUnsavedChanges: (hasChanges: boolean) => void;

  // Loading state
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;

  // Async actions (call IPC)
  loadPresets: () => Promise<void>;
  loadPreset: (presetId: string) => Promise<Preset | null>;
  savePreset: (name: string, description: string) => Promise<Preset | null>;
  deletePreset: (presetId: string) => Promise<boolean>;
  duplicatePreset: (presetId: string, newName: string) => Promise<Preset | null>;
}

export const usePresetsStore = create<PresetsStoreState>((set, get) => ({
  presets: [],
  activePresetId: null,
  hasUnsavedChanges: false,
  isLoading: false,
  error: null,

  // Sync actions
  setPresets: (presets) => set({ presets }),

  addPreset: (preset) =>
    set(
      produce((state: PresetsStoreState) => {
        state.presets.push(preset);
      })
    ),

  updatePreset: (presetId, updates) =>
    set(
      produce((state: PresetsStoreState) => {
        const index = state.presets.findIndex((p) => p.id === presetId);
        if (index !== -1) {
          state.presets[index] = { ...state.presets[index], ...updates };
        }
      })
    ),

  removePreset: (presetId) =>
    set(
      produce((state: PresetsStoreState) => {
        state.presets = state.presets.filter((p) => p.id !== presetId);
        if (state.activePresetId === presetId) {
          state.activePresetId = null;
        }
      })
    ),

  setActivePreset: (presetId) =>
    set({
      activePresetId: presetId,
      hasUnsavedChanges: false,
    }),

  setHasUnsavedChanges: (hasChanges) => set({ hasUnsavedChanges: hasChanges }),

  setLoading: (isLoading) => set({ isLoading }),

  setError: (error) => set({ error }),

  // Async actions
  loadPresets: async () => {
    set({ isLoading: true, error: null });
    try {
      const presets = await window.electron.presets.list();
      set({ presets, isLoading: false });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load presets';
      set({ error: message, isLoading: false });
    }
  },

  loadPreset: async (presetId) => {
    set({ isLoading: true, error: null });
    try {
      const result = await window.electron.presets.load(presetId);
      set({ isLoading: false });

      if (result.success && result.preset) {
        set({ activePresetId: presetId, hasUnsavedChanges: false });
        return result.preset;
      } else {
        set({ error: result.error || 'Failed to load preset' });
        return null;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load preset';
      set({ error: message, isLoading: false });
      return null;
    }
  },

  savePreset: async (name, description) => {
    // Get current parameters from parameters store (will be passed from component)
    set({ isLoading: true, error: null });

    try {
      const result = await window.electron.presets.command({
        action: 'save',
        preset: {
          name,
          description,
          parameters: {} as any, // Will be filled by the component
          isBuiltIn: false,
          tags: [],
        },
      });

      set({ isLoading: false });

      if (result.success && result.preset) {
        set(
          produce((state: PresetsStoreState) => {
            state.presets.push(result.preset!);
            state.activePresetId = result.preset!.id;
            state.hasUnsavedChanges = false;
          })
        );
        return result.preset;
      } else {
        set({ error: result.error || 'Failed to save preset' });
        return null;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save preset';
      set({ error: message, isLoading: false });
      return null;
    }
  },

  deletePreset: async (presetId) => {
    const preset = get().presets.find((p) => p.id === presetId);
    if (preset?.isBuiltIn) {
      set({ error: 'Cannot delete built-in presets' });
      return false;
    }

    set({ isLoading: true, error: null });

    try {
      const result = await window.electron.presets.command({
        action: 'delete',
        presetId,
      });

      set({ isLoading: false });

      if (result.success) {
        set(
          produce((state: PresetsStoreState) => {
            state.presets = state.presets.filter((p) => p.id !== presetId);
            if (state.activePresetId === presetId) {
              state.activePresetId = null;
            }
          })
        );
        return true;
      } else {
        set({ error: result.error || 'Failed to delete preset' });
        return false;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete preset';
      set({ error: message, isLoading: false });
      return false;
    }
  },

  duplicatePreset: async (presetId, newName) => {
    set({ isLoading: true, error: null });

    try {
      const result = await window.electron.presets.command({
        action: 'duplicate',
        presetId,
        newName,
      });

      set({ isLoading: false });

      if (result.success && result.preset) {
        set(
          produce((state: PresetsStoreState) => {
            state.presets.push(result.preset!);
          })
        );
        return result.preset;
      } else {
        set({ error: result.error || 'Failed to duplicate preset' });
        return null;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to duplicate preset';
      set({ error: message, isLoading: false });
      return null;
    }
  },
}));
