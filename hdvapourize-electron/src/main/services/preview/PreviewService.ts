/**
 * Preview Service - Frame extraction and preview processing
 */

import { existsSync, mkdirSync, rmSync, readdirSync } from 'fs';
import { join } from 'path';
import { app } from 'electron';
import { PluginManager } from '../plugins/PluginManager';
import type { ProcessingParameters } from '../../../shared/types/parameters';

interface CacheEntry {
  path: string;
  timestamp: number;
}

export class PreviewService {
  private pluginManager: PluginManager;
  private cacheDir: string;
  private cache: Map<string, CacheEntry> = new Map();
  private maxCacheSize = 100; // Max cached frames
  private maxCacheAge = 15 * 60 * 1000; // 15 minutes

  constructor(pluginManager: PluginManager) {
    this.pluginManager = pluginManager;
    this.cacheDir = join(app.getPath('userData'), 'preview-cache');
    this.ensureCacheDir();
  }

  private ensureCacheDir(): void {
    if (!existsSync(this.cacheDir)) {
      mkdirSync(this.cacheDir, { recursive: true });
    }
  }

  private getCacheKey(filePath: string, frameNumber: number, processed: boolean, paramsHash?: string): string {
    const base = `${filePath}:${frameNumber}:${processed ? 'proc' : 'orig'}`;
    return paramsHash ? `${base}:${paramsHash}` : base;
  }

  private hashParams(params: Omit<ProcessingParameters, 'io'>): string {
    // Simple hash of parameters for cache key
    return Buffer.from(JSON.stringify(params)).toString('base64').slice(0, 16);
  }

  async extractFrame(filePath: string, frameNumber: number): Promise<string> {
    const cacheKey = this.getCacheKey(filePath, frameNumber, false);

    // Check cache
    const cached = this.cache.get(cacheKey);
    if (cached && existsSync(cached.path)) {
      cached.timestamp = Date.now();
      return cached.path;
    }

    // Extract frame using ffmpeg
    const outputPath = join(this.cacheDir, `frame_${Date.now()}_orig.png`);
    const ffmpegPath = this.pluginManager.getBinaryPath('ffmpeg');

    return new Promise((resolve, reject) => {
      const args = [
        '-y',
        '-i', filePath,
        '-vf', `select=eq(n\\,${frameNumber})`,
        '-vframes', '1',
        '-pix_fmt', 'rgb24',
        outputPath,
      ];

      const ffmpeg = this.pluginManager.spawn(ffmpegPath, args);

      ffmpeg.on('close', (code) => {
        if (code === 0 && existsSync(outputPath)) {
          this.addToCache(cacheKey, outputPath);
          resolve(outputPath);
        } else {
          reject(new Error(`Failed to extract frame (code ${code})`));
        }
      });

      ffmpeg.on('error', (error) => {
        reject(error);
      });
    });
  }

  async processFrame(
    filePath: string,
    frameNumber: number,
    parameters: Omit<ProcessingParameters, 'io'>
  ): Promise<string> {
    const paramsHash = this.hashParams(parameters);
    const cacheKey = this.getCacheKey(filePath, frameNumber, true, paramsHash);

    // Check cache
    const cached = this.cache.get(cacheKey);
    if (cached && existsSync(cached.path)) {
      cached.timestamp = Date.now();
      return cached.path;
    }

    // Process single frame through VapourSynth
    const outputPath = join(this.cacheDir, `frame_${Date.now()}_proc.png`);
    const vspipePath = this.pluginManager.getBinaryPath('vspipe');
    const ffmpegPath = this.pluginManager.getBinaryPath('ffmpeg');
    const scriptsPath = this.pluginManager.getScriptsPath();
    const scriptPath = join(scriptsPath, 'upscale.vpy');

    // Build params for single frame
    const params = {
      input_file: filePath,
      thread_count: parameters.performance.threadCount,
      source_filter: parameters.source.filter,
      // ... all other params
      qtgmc_preset: parameters.qtgmc.preset,
      field_order: parameters.qtgmc.fieldOrder,
      output_format: parameters.format.outputFormat,
      dithering: parameters.format.dithering,
    };

    return new Promise((resolve, reject) => {
      // First, run vspipe to get single frame as Y4M
      const vspipeArgs = [
        '--arg', `params=${JSON.stringify(params)}`,
        '-c', 'y4m',
        '-s', frameNumber.toString(),
        '-e', (frameNumber + 1).toString(),
        scriptPath,
        '-',
      ];

      const vspipe = this.pluginManager.spawn(vspipePath, vspipeArgs, {
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      // Pipe to ffmpeg to convert to PNG
      const ffmpegArgs = [
        '-y',
        '-f', 'yuv4mpegpipe',
        '-i', '-',
        '-vframes', '1',
        '-pix_fmt', 'rgb24',
        outputPath,
      ];

      const ffmpeg = this.pluginManager.spawn(ffmpegPath, ffmpegArgs, {
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      vspipe.stdout?.pipe(ffmpeg.stdin!);

      let vspipeError = '';
      let ffmpegError = '';

      vspipe.stderr?.on('data', (data) => {
        vspipeError += data.toString();
      });

      ffmpeg.stderr?.on('data', (data) => {
        ffmpegError += data.toString();
      });

      ffmpeg.on('close', (code) => {
        if (code === 0 && existsSync(outputPath)) {
          this.addToCache(cacheKey, outputPath);
          resolve(outputPath);
        } else {
          reject(new Error(`Failed to process frame: vspipe: ${vspipeError}, ffmpeg: ${ffmpegError}`));
        }
      });

      ffmpeg.on('error', (error) => {
        reject(error);
      });

      vspipe.on('error', (error) => {
        reject(error);
      });
    });
  }

  private addToCache(key: string, path: string): void {
    this.cache.set(key, { path, timestamp: Date.now() });
    this.pruneCache();
  }

  private pruneCache(): void {
    const now = Date.now();

    // Remove expired entries
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > this.maxCacheAge) {
        this.removeCacheEntry(key);
      }
    }

    // Remove oldest if over size limit
    if (this.cache.size > this.maxCacheSize) {
      const entries = Array.from(this.cache.entries());
      entries.sort((a, b) => a[1].timestamp - b[1].timestamp);

      const toRemove = entries.slice(0, entries.length - this.maxCacheSize);
      for (const [key] of toRemove) {
        this.removeCacheEntry(key);
      }
    }
  }

  private removeCacheEntry(key: string): void {
    const entry = this.cache.get(key);
    if (entry && existsSync(entry.path)) {
      try {
        rmSync(entry.path);
      } catch {
        // Ignore errors removing files
      }
    }
    this.cache.delete(key);
  }

  async clearCache(): Promise<void> {
    // Clear in-memory cache
    this.cache.clear();

    // Remove all files in cache directory
    try {
      const files = readdirSync(this.cacheDir);
      for (const file of files) {
        const filePath = join(this.cacheDir, file);
        try {
          rmSync(filePath);
        } catch {
          // Ignore errors
        }
      }
    } catch {
      // Ignore errors
    }
  }
}
