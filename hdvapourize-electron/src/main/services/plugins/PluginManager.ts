/**
 * Plugin Manager - Manages bundled VapourSynth environment
 * Sets up environment variables and validates plugin availability
 */

import { spawn, SpawnOptions, ChildProcess } from 'child_process';
import { existsSync } from 'fs';
import { join } from 'path';
import type { DependencyStatus } from '../../../shared/types/ipc';

interface PluginPaths {
  bin: string;
  lib: string;
  plugins: string;
  python: string;
  nnedi3Weights: string;
}

export class PluginManager {
  private isPackaged: boolean;
  private platform: string;
  private resourcesPath: string;
  private paths: PluginPaths | null = null;
  private envVars: NodeJS.ProcessEnv = {};

  constructor(isPackaged: boolean) {
    this.isPackaged = isPackaged;
    this.platform = this.detectPlatform();
    this.resourcesPath = this.getResourcesPath();
  }

  private detectPlatform(): string {
    const arch = process.arch;
    const platform = process.platform;

    if (platform === 'darwin' && arch === 'arm64') {
      return 'darwin-arm64';
    } else if (platform === 'linux' && arch === 'x64') {
      return 'linux-x64';
    } else if (platform === 'win32' && arch === 'x64') {
      return 'win32-x64';
    }

    // Default to linux-x64
    console.warn(`Unsupported platform: ${platform}-${arch}, falling back to linux-x64`);
    return 'linux-x64';
  }

  private getResourcesPath(): string {
    if (this.isPackaged) {
      return join(process.resourcesPath, 'resources', this.platform);
    }

    // Development: try multiple possible locations
    const candidates = [
      // From dist/main relative to electron project's resources
      join(__dirname, '../../resources', this.platform),
      // From dist/main relative to parent HDVapourize project's resources
      join(__dirname, '../../../resources', this.platform),
      // Absolute fallback: HDVapourize project root
      `/mnt/nexus/00_dev_projects/HDVapourize/resources/${this.platform}`,
      // build-scripts output in parent project
      join(__dirname, '../../../build-scripts', this.platform, 'output'),
    ];

    for (const path of candidates) {
      if (existsSync(path)) {
        console.log(`Found resources at: ${path}`);
        return path;
      }
    }

    console.warn(`Resources path not found for ${this.platform}. Searched:`, candidates);
    return candidates[0]; // Return first candidate even if it doesn't exist
  }

  async initialize(): Promise<void> {
    this.paths = {
      bin: join(this.resourcesPath, 'bin'),
      lib: join(this.resourcesPath, 'lib'),
      // VapourSynth autoloads from lib/vapoursynth/ (compiled-in path)
      // Also keep plugins/core as fallback for dependency checking
      plugins: join(this.resourcesPath, 'lib', 'vapoursynth'),
      python: join(this.resourcesPath, 'python'),
      nnedi3Weights: join(this.resourcesPath, 'share', 'nnedi3', 'nnedi3_weights.bin'),
    };

    this.setupEnvironment();
    console.log('PluginManager initialized with paths:', this.paths);
  }

  private setupEnvironment(): void {
    if (!this.paths) return;

    const pathSeparator = process.platform === 'win32' ? ';' : ':';

    // Python site-packages for the VapourSynth Python binding
    const vsPythonPath = join(this.paths.lib, 'python3.12', 'site-packages');

    // Build environment variables
    this.envVars = {
      ...process.env,
      // Add bin directory to PATH
      PATH: [this.paths.bin, process.env.PATH].filter(Boolean).join(pathSeparator),
      // Library path for dynamic linking
      LD_LIBRARY_PATH: [this.paths.lib, process.env.LD_LIBRARY_PATH].filter(Boolean).join(pathSeparator),
      // macOS dynamic library path
      DYLD_LIBRARY_PATH: [this.paths.lib, process.env.DYLD_LIBRARY_PATH].filter(Boolean).join(pathSeparator),
      // VapourSynth plugin autoload path
      VAPOURSYNTH_PLUGIN_PATH: this.paths.plugins,
      // Python path: VS binding + havsfunc/mvsfunc/adjust
      PYTHONPATH: [vsPythonPath, this.paths.python, process.env.PYTHONPATH].filter(Boolean).join(pathSeparator),
      // NNEDI3 weights location
      NNEDI3_WEIGHTS_PATH: this.paths.nnedi3Weights,
    };
  }

  /**
   * Get environment variables for spawning VapourSynth processes
   */
  getEnvironment(): NodeJS.ProcessEnv {
    return this.envVars;
  }

  /**
   * Get path to a binary (vspipe, ffmpeg, ffprobe)
   */
  getBinaryPath(binary: 'vspipe' | 'ffmpeg' | 'ffprobe'): string {
    if (!this.paths) {
      throw new Error('PluginManager not initialized');
    }

    const ext = process.platform === 'win32' ? '.exe' : '';
    return join(this.paths.bin, binary + ext);
  }

  /**
   * Get path to scripts directory
   */
  getScriptsPath(): string {
    if (this.isPackaged) {
      return join(process.resourcesPath, 'scripts');
    }
    return join(__dirname, '../../../../scripts');
  }

  /**
   * Spawn a process with the correct environment
   */
  spawn(command: string, args: string[], options: SpawnOptions = {}): ChildProcess {
    return spawn(command, args, {
      ...options,
      env: {
        ...this.envVars,
        ...options.env,
      },
    });
  }

  /**
   * Check availability of all dependencies
   */
  async checkDependencies(): Promise<DependencyStatus> {
    const status: DependencyStatus = {
      vspipe: { available: false },
      ffmpeg: { available: false },
      ffprobe: { available: false },
      vapoursynth: { available: false },
      plugins: {
        lsmas: false,
        nnedi3: false,
        mvtools: false,
        eedi3: false,
        removegrain: false,
        fmtconv: false,
        tivtc: false,
      },
      pythonLibs: {
        havsfunc: false,
        mvsfunc: false,
        adjust: false,
      },
    };

    // Check binaries
    status.vspipe = await this.checkBinary('vspipe', ['--version']);
    status.ffmpeg = await this.checkBinary('ffmpeg', ['-version']);
    status.ffprobe = await this.checkBinary('ffprobe', ['-version']);

    // Check VapourSynth via vspipe
    if (status.vspipe.available) {
      status.vapoursynth = {
        available: true,
        version: status.vspipe.version,
      };
    }

    // Check plugins exist
    if (this.paths) {
      const pluginExts = process.platform === 'win32' ? ['.dll'] : process.platform === 'darwin' ? ['.dylib'] : ['.so'];

      for (const ext of pluginExts) {
        if (existsSync(join(this.paths.plugins, `liblsmashsource${ext}`)) ||
            existsSync(join(this.paths.plugins, `lsmashsource${ext}`))) {
          status.plugins.lsmas = true;
        }
        if (existsSync(join(this.paths.plugins, `libnnedi3${ext}`)) ||
            existsSync(join(this.paths.plugins, `nnedi3${ext}`))) {
          status.plugins.nnedi3 = true;
        }
        if (existsSync(join(this.paths.plugins, `libmvtools${ext}`)) ||
            existsSync(join(this.paths.plugins, `mvtools${ext}`))) {
          status.plugins.mvtools = true;
        }
        if (existsSync(join(this.paths.plugins, `libeedi3m${ext}`)) ||
            existsSync(join(this.paths.plugins, `eedi3${ext}`))) {
          status.plugins.eedi3 = true;
        }
        if (existsSync(join(this.paths.plugins, `libremovegrain${ext}`)) ||
            existsSync(join(this.paths.plugins, `removegrain${ext}`))) {
          status.plugins.removegrain = true;
        }
        if (existsSync(join(this.paths.plugins, `libfmtconv${ext}`)) ||
            existsSync(join(this.paths.plugins, `fmtconv${ext}`))) {
          status.plugins.fmtconv = true;
        }
        if (existsSync(join(this.paths.plugins, `libtivtc${ext}`)) ||
            existsSync(join(this.paths.plugins, `tivtc${ext}`))) {
          status.plugins.tivtc = true;
        }
      }
    }

    // Check Python libraries
    if (this.paths) {
      status.pythonLibs.havsfunc = existsSync(join(this.paths.python, 'havsfunc.py'));
      status.pythonLibs.mvsfunc = existsSync(join(this.paths.python, 'mvsfunc.py'));
      status.pythonLibs.adjust = existsSync(join(this.paths.python, 'adjust.py'));
    }

    return status;
  }

  private async checkBinary(name: string, args: string[]): Promise<{ available: boolean; version?: string; path?: string }> {
    const binaryPath = this.getBinaryPath(name as 'vspipe' | 'ffmpeg' | 'ffprobe');

    if (!existsSync(binaryPath)) {
      return { available: false };
    }

    return new Promise((resolve) => {
      const child = this.spawn(binaryPath, args);
      let output = '';

      child.stdout?.on('data', (data) => {
        output += data.toString();
      });

      child.stderr?.on('data', (data) => {
        output += data.toString();
      });

      child.on('close', (code) => {
        if (code === 0 || output.length > 0) {
          // Extract version from output
          const versionMatch = output.match(/version\s+([\d.]+)/i) ||
                             output.match(/VapourSynth\s+R(\d+)/i) ||
                             output.match(/([\d.]+)/);

          resolve({
            available: true,
            version: versionMatch ? versionMatch[1] : undefined,
            path: binaryPath,
          });
        } else {
          resolve({ available: false });
        }
      });

      child.on('error', () => {
        resolve({ available: false });
      });

      // Timeout after 5 seconds
      setTimeout(() => {
        child.kill();
        resolve({ available: false });
      }, 5000);
    });
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    // Nothing to cleanup currently, but reserved for future use
    console.log('PluginManager cleanup');
  }
}
