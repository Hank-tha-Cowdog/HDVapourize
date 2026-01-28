/**
 * Presets IPC handlers
 * Handles communication for preset management
 */

import { ipcMain } from 'electron';
import { IPC_CHANNELS } from '../../shared/types/ipc';
import type { PresetCommand } from '../../shared/types/presets';
import { PresetService } from '../services/presets/PresetService';

let presetService: PresetService | null = null;

export function registerPresetsIPC(): void {
  // Initialize preset service
  presetService = new PresetService();
  presetService.initialize();

  // Get all presets
  ipcMain.handle(IPC_CHANNELS.PRESET_LIST, async () => {
    if (!presetService) {
      return [];
    }
    return presetService.getAllPresets();
  });

  // Load a specific preset
  ipcMain.handle(
    IPC_CHANNELS.PRESET_LOAD,
    async (_event, { presetId }: { presetId: string }) => {
      if (!presetService) {
        return { success: false, error: 'Preset service not initialized' };
      }

      try {
        const preset = presetService.getPreset(presetId);
        if (!preset) {
          return { success: false, error: `Preset not found: ${presetId}` };
        }
        return { success: true, preset };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, error: message };
      }
    }
  );

  // Preset commands (save, update, delete, duplicate, export, import)
  ipcMain.handle(
    IPC_CHANNELS.PRESET_COMMAND,
    async (_event, command: PresetCommand) => {
      if (!presetService) {
        return { success: false, error: 'Preset service not initialized' };
      }

      try {
        switch (command.action) {
          case 'save': {
            const preset = await presetService.createPreset(command.preset);
            return { success: true, preset };
          }
          case 'update': {
            const preset = await presetService.updatePreset(command.presetId, command.updates);
            return { success: true, preset };
          }
          case 'delete': {
            await presetService.deletePreset(command.presetId);
            return { success: true };
          }
          case 'duplicate': {
            const preset = await presetService.duplicatePreset(command.presetId, command.newName);
            return { success: true, preset };
          }
          case 'export': {
            await presetService.exportPreset(command.presetId, command.filePath);
            return { success: true };
          }
          case 'import': {
            const preset = await presetService.importPreset(command.filePath);
            return { success: true, preset };
          }
          default:
            return { success: false, error: 'Unknown command action' };
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, error: message };
      }
    }
  );
}

export function getPresetService(): PresetService | null {
  return presetService;
}
