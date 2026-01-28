/**
 * Preset types for saved parameter configurations
 */

import type { ProcessingParameters } from './parameters';

export interface Preset {
  id: string;
  name: string;
  description: string;
  // Parameters without I/O (those are session-specific)
  parameters: Omit<ProcessingParameters, 'io'>;
  // Metadata
  isBuiltIn: boolean;
  createdAt: number;
  modifiedAt: number;
  // Optional tags for organization
  tags?: string[];
}

export interface PresetState {
  presets: Preset[];
  activePresetId: string | null;
  hasUnsavedChanges: boolean;
}

// Preset commands
export type PresetCommand =
  | { action: 'load'; presetId: string }
  | { action: 'save'; preset: Omit<Preset, 'id' | 'createdAt' | 'modifiedAt'> }
  | { action: 'update'; presetId: string; updates: Partial<Omit<Preset, 'id' | 'isBuiltIn'>> }
  | { action: 'delete'; presetId: string }
  | { action: 'duplicate'; presetId: string; newName: string }
  | { action: 'export'; presetId: string; filePath: string }
  | { action: 'import'; filePath: string };

// Built-in preset IDs
export const BUILTIN_PRESET_IDS = {
  DEFAULT: 'builtin-default',
  QUALITY_MAX: 'builtin-quality-max',
  FAST: 'builtin-fast',
  ARCHIVE_RESTORATION: 'builtin-archive-restoration',
} as const;

// Built-in presets (defined in presets/*.json, loaded at runtime)
export const BUILTIN_PRESET_NAMES: Record<string, string> = {
  [BUILTIN_PRESET_IDS.DEFAULT]: 'Default',
  [BUILTIN_PRESET_IDS.QUALITY_MAX]: 'Quality Max',
  [BUILTIN_PRESET_IDS.FAST]: 'Fast',
  [BUILTIN_PRESET_IDS.ARCHIVE_RESTORATION]: 'Archive Restoration',
};
