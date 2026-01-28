/**
 * Preset Service - Manages preset configurations
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync } from 'fs';
import { join } from 'path';
import { app } from 'electron';
import { v4 as uuidv4 } from 'uuid';
import type { Preset } from '../../../shared/types/presets';
import { DEFAULT_PARAMETERS } from '../../../shared/types/parameters';
import { BUILTIN_PRESET_IDS } from '../../../shared/types/presets';

export class PresetService {
  private presetsDir: string;
  private builtInPresetsDir: string;
  private presets: Map<string, Preset> = new Map();

  constructor() {
    this.presetsDir = join(app.getPath('userData'), 'presets');
    this.builtInPresetsDir = app.isPackaged
      ? join(process.resourcesPath, 'presets')
      : join(__dirname, '../../../../presets');
  }

  async initialize(): Promise<void> {
    // Ensure user presets directory exists
    if (!existsSync(this.presetsDir)) {
      mkdirSync(this.presetsDir, { recursive: true });
    }

    // Load built-in presets
    this.loadBuiltInPresets();

    // Load user presets
    this.loadUserPresets();
  }

  private loadBuiltInPresets(): void {
    // Create built-in presets
    const builtInPresets = this.createBuiltInPresets();
    for (const preset of builtInPresets) {
      this.presets.set(preset.id, preset);
    }

    // Also try to load from files if they exist
    if (existsSync(this.builtInPresetsDir)) {
      try {
        const files = readdirSync(this.builtInPresetsDir).filter((f) => f.endsWith('.json'));
        for (const file of files) {
          try {
            const content = readFileSync(join(this.builtInPresetsDir, file), 'utf-8');
            const preset = JSON.parse(content) as Preset;
            preset.isBuiltIn = true;
            this.presets.set(preset.id, preset);
          } catch {
            // Ignore invalid preset files
          }
        }
      } catch {
        // Ignore errors reading directory
      }
    }
  }

  private loadUserPresets(): void {
    try {
      const files = readdirSync(this.presetsDir).filter((f) => f.endsWith('.json'));
      for (const file of files) {
        try {
          const content = readFileSync(join(this.presetsDir, file), 'utf-8');
          const preset = JSON.parse(content) as Preset;
          preset.isBuiltIn = false;
          this.presets.set(preset.id, preset);
        } catch {
          // Ignore invalid preset files
        }
      }
    } catch {
      // Ignore errors
    }
  }

  private createBuiltInPresets(): Preset[] {
    const now = Date.now();
    const { io: _io, ...defaultParamsWithoutIO } = DEFAULT_PARAMETERS;

    return [
      {
        id: BUILTIN_PRESET_IDS.DEFAULT,
        name: 'Default',
        description: 'Balanced settings for general use',
        parameters: defaultParamsWithoutIO,
        isBuiltIn: true,
        createdAt: now,
        modifiedAt: now,
        tags: ['balanced', 'general'],
      },
      {
        id: BUILTIN_PRESET_IDS.QUALITY_MAX,
        name: 'Quality Max',
        description: 'Maximum quality settings for archival purposes',
        parameters: {
          ...defaultParamsWithoutIO,
          performance: { threadCount: 4 }, // Slower but higher quality
          qtgmc: {
            ...defaultParamsWithoutIO.qtgmc,
            preset: 'Placebo',
            sourceMatching: 3,
            losslessMode: 2,
            tr0: 3,
            tr1: 3,
            tr2: 3,
          },
          upscaling: {
            ...defaultParamsWithoutIO.upscaling,
            nnSize: '64x6',
            neuronCount: 256,
            qualityLevel: 2,
          },
        },
        isBuiltIn: true,
        createdAt: now,
        modifiedAt: now,
        tags: ['quality', 'archival', 'slow'],
      },
      {
        id: BUILTIN_PRESET_IDS.FAST,
        name: 'Fast',
        description: 'Optimized for speed while maintaining good quality',
        parameters: {
          ...defaultParamsWithoutIO,
          performance: { threadCount: 16 },
          qtgmc: {
            ...defaultParamsWithoutIO.qtgmc,
            preset: 'Fast',
            sourceMatching: 1,
            losslessMode: 0,
            tr0: 1,
            tr1: 1,
            tr2: 1,
          },
          upscaling: {
            ...defaultParamsWithoutIO.upscaling,
            nnSize: '16x6',
            neuronCount: 64,
            qualityLevel: 1,
          },
        },
        isBuiltIn: true,
        createdAt: now,
        modifiedAt: now,
        tags: ['fast', 'preview'],
      },
      {
        id: BUILTIN_PRESET_IDS.ARCHIVE_RESTORATION,
        name: 'Archive Restoration',
        description: 'Optimized for restoring old archive footage with noise reduction',
        parameters: {
          ...defaultParamsWithoutIO,
          qtgmc: {
            ...defaultParamsWithoutIO.qtgmc,
            preset: 'Slower',
            enableNoiseProcessing: true,
            noiseRestoration: 0.5,
            ezDenoise: 3.0,
          },
          chroma: {
            ...defaultParamsWithoutIO.chroma,
            prevFrameWeight: 0.4,
            twoFrameWeight: 0.3,
            verticalStrength: 'Strong',
            aggressiveModeThresh: 5,
          },
        },
        isBuiltIn: true,
        createdAt: now,
        modifiedAt: now,
        tags: ['archive', 'restoration', 'denoise'],
      },
    ];
  }

  getAllPresets(): Preset[] {
    return Array.from(this.presets.values()).sort((a, b) => {
      // Built-in presets first, then by name
      if (a.isBuiltIn !== b.isBuiltIn) {
        return a.isBuiltIn ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });
  }

  getPreset(id: string): Preset | undefined {
    return this.presets.get(id);
  }

  async createPreset(
    preset: Omit<Preset, 'id' | 'createdAt' | 'modifiedAt'>
  ): Promise<Preset> {
    const now = Date.now();
    const newPreset: Preset = {
      ...preset,
      id: uuidv4(),
      isBuiltIn: false,
      createdAt: now,
      modifiedAt: now,
    };

    this.presets.set(newPreset.id, newPreset);
    await this.savePresetToFile(newPreset);

    return newPreset;
  }

  async updatePreset(
    id: string,
    updates: Partial<Omit<Preset, 'id' | 'isBuiltIn'>>
  ): Promise<Preset> {
    const preset = this.presets.get(id);
    if (!preset) {
      throw new Error(`Preset not found: ${id}`);
    }

    if (preset.isBuiltIn) {
      throw new Error('Cannot modify built-in presets');
    }

    const updatedPreset: Preset = {
      ...preset,
      ...updates,
      modifiedAt: Date.now(),
    };

    this.presets.set(id, updatedPreset);
    await this.savePresetToFile(updatedPreset);

    return updatedPreset;
  }

  async deletePreset(id: string): Promise<void> {
    const preset = this.presets.get(id);
    if (!preset) {
      throw new Error(`Preset not found: ${id}`);
    }

    if (preset.isBuiltIn) {
      throw new Error('Cannot delete built-in presets');
    }

    this.presets.delete(id);

    // Delete file
    const filePath = join(this.presetsDir, `${id}.json`);
    if (existsSync(filePath)) {
      rmSync(filePath);
    }
  }

  async duplicatePreset(id: string, newName: string): Promise<Preset> {
    const preset = this.presets.get(id);
    if (!preset) {
      throw new Error(`Preset not found: ${id}`);
    }

    return this.createPreset({
      name: newName,
      description: `Copy of ${preset.name}`,
      parameters: { ...preset.parameters },
      isBuiltIn: false,
      tags: preset.tags ? [...preset.tags] : undefined,
    });
  }

  async exportPreset(id: string, filePath: string): Promise<void> {
    const preset = this.presets.get(id);
    if (!preset) {
      throw new Error(`Preset not found: ${id}`);
    }

    writeFileSync(filePath, JSON.stringify(preset, null, 2));
  }

  async importPreset(filePath: string): Promise<Preset> {
    if (!existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }

    const content = readFileSync(filePath, 'utf-8');
    const imported = JSON.parse(content) as Preset;

    // Create as new preset (don't keep original ID)
    return this.createPreset({
      name: imported.name,
      description: imported.description,
      parameters: imported.parameters,
      isBuiltIn: false,
      tags: imported.tags,
    });
  }

  private async savePresetToFile(preset: Preset): Promise<void> {
    const filePath = join(this.presetsDir, `${preset.id}.json`);
    writeFileSync(filePath, JSON.stringify(preset, null, 2));
  }
}
