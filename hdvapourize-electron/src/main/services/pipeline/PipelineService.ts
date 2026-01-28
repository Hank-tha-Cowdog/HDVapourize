/**
 * Pipeline Service - Orchestrates the video processing pipeline
 * Spawns vspipe (upscale.vpy) → ffmpeg for deinterlacing, upscaling, and encoding
 */

import { EventEmitter } from 'events';
import { ChildProcess } from 'child_process';
import { existsSync, mkdirSync } from 'fs';
import { join, dirname, basename } from 'path';
import { v4 as uuidv4 } from 'uuid';
import { PluginManager } from '../plugins/PluginManager';
import type { ProcessingParameters } from '../../../shared/types/parameters';
import type { PipelineEvent, PipelineStatus, VideoInfo } from '../../../shared/types/pipeline';

interface ActiveJob {
  id: string;
  parameters: ProcessingParameters;
  vspipeProcess: ChildProcess | null;
  ffmpegProcess: ChildProcess | null;
  startTime: number;
  totalFrames: number;
  currentFrame: number;
  outputPath: string;
  videoInfo: VideoInfo;
}

export class PipelineService extends EventEmitter {
  private pluginManager: PluginManager;
  private activeJob: ActiveJob | null = null;
  private isPaused = false;

  constructor(pluginManager: PluginManager) {
    super();
    this.pluginManager = pluginManager;
  }

  async startJob(parameters: ProcessingParameters): Promise<string> {
    if (this.activeJob) {
      throw new Error('A job is already running');
    }

    const jobId = uuidv4();

    // Validate input file
    if (!existsSync(parameters.io.inputPath)) {
      throw new Error(`Input file not found: ${parameters.io.inputPath}`);
    }

    // Determine output path
    const inputBasename = basename(parameters.io.inputPath).replace(/\.[^.]+$/, '');
    const outputDir = parameters.io.outputPath || dirname(parameters.io.inputPath);

    // Create output directory if needed
    if (!existsSync(outputDir)) {
      mkdirSync(outputDir, { recursive: true });
    }

    // Get video info for frame count, dimensions, framerate
    const videoInfo = await this.getVideoInfo(parameters.io.inputPath);

    // Determine output extension from codec container setting
    const extMap: Record<string, string> = {
      'mov': '.mov', 'mxf': '.mxf', 'mkv': '.mkv', 'mp4': '.mp4', 'avi': '.avi',
    };
    const outputExt = extMap[parameters.codec.container] || '.mov';
    const outputPath = join(outputDir, `${inputBasename}_processed${outputExt}`);

    // For interlaced content, frame count doubles after deinterlacing
    // But if using "Convert to Half", it stays the same
    let totalFrames = videoInfo.frameCount;
    if (parameters.io.testMode) {
      totalFrames = Math.min(parameters.io.testFrames, totalFrames);
    }

    this.activeJob = {
      id: jobId,
      parameters,
      vspipeProcess: null,
      ffmpegProcess: null,
      startTime: Date.now(),
      totalFrames,
      currentFrame: 0,
      outputPath,
      videoInfo,
    };

    // Emit job started event
    this.emitEvent({
      type: 'job:started',
      jobId,
      inputFile: parameters.io.inputPath,
      totalFrames,
    });

    // Start the pipeline asynchronously
    this.runPipeline(parameters, outputPath).catch((error) => {
      this.emitEvent({
        type: 'job:failed',
        jobId,
        error: error.message,
        stage: 'processing',
      });
      this.cleanup();
    });

    return jobId;
  }

  private async runPipeline(parameters: ProcessingParameters, outputPath: string): Promise<void> {
    const jobId = this.activeJob?.id;
    if (!jobId) return;

    try {
      this.emitEvent({ type: 'log:info', message: `Starting pipeline for: ${parameters.io.inputPath}`, timestamp: Date.now() });

      // Build the params object for vspipe (matching original Python structure)
      const params = this.buildParamsObject(parameters);

      // Build vspipe arguments (matching original: -a input_file=path -a params=JSON)
      const vspipeArgs = this.buildVspipeArgs(parameters, params);

      // Build ffmpeg arguments (using rawvideo input, not y4m)
      const ffmpegArgs = this.buildFfmpegArgs(outputPath, parameters, this.activeJob!.videoInfo);

      this.emitEvent({ type: 'log:debug', message: `vspipe args: ${vspipeArgs.join(' ')}`, timestamp: Date.now() });
      this.emitEvent({ type: 'log:debug', message: `ffmpeg args: ${ffmpegArgs.join(' ')}`, timestamp: Date.now() });

      // Spawn vspipe
      const vspipePath = this.pluginManager.getBinaryPath('vspipe');
      const vspipe = this.pluginManager.spawn(vspipePath, vspipeArgs, {
        stdio: ['pipe', 'pipe', 'pipe'],
      });
      this.activeJob!.vspipeProcess = vspipe;

      // Spawn ffmpeg
      const ffmpegPath = this.pluginManager.getBinaryPath('ffmpeg');
      const ffmpeg = this.pluginManager.spawn(ffmpegPath, ffmpegArgs, {
        stdio: ['pipe', 'pipe', 'pipe'],
      });
      this.activeJob!.ffmpegProcess = ffmpeg;

      // Pipe vspipe stdout to ffmpeg stdin
      vspipe.stdout?.pipe(ffmpeg.stdin!);

      // Monitor vspipe stderr for progress/errors
      vspipe.stderr?.on('data', (data) => {
        const message = data.toString().trim();
        if (message) {
          // Check for frame progress from vspipe
          const frameMatch = message.match(/Frame:\s*(\d+)\s*\/\s*(\d+)/);
          if (frameMatch) {
            const currentFrame = parseInt(frameMatch[1], 10);
            const totalFrames = parseInt(frameMatch[2], 10);
            this.updateProgress(currentFrame, totalFrames, 0);
          }
          this.emitEvent({ type: 'log:debug', message: `[vspipe] ${message}`, timestamp: Date.now() });
        }
      });

      // Monitor ffmpeg stderr for progress
      ffmpeg.stderr?.on('data', (data) => {
        this.parseFFmpegProgress(data.toString());
      });

      // Handle process errors
      vspipe.on('error', (error) => {
        this.emitEvent({ type: 'log:error', message: `vspipe error: ${error.message}`, timestamp: Date.now() });
      });

      ffmpeg.on('error', (error) => {
        this.emitEvent({ type: 'log:error', message: `ffmpeg error: ${error.message}`, timestamp: Date.now() });
      });

      // Wait for completion
      const [vspipeCode, ffmpegCode] = await Promise.all([
        this.waitForProcess(vspipe, 'vspipe'),
        this.waitForProcess(ffmpeg, 'ffmpeg'),
      ]);

      if (vspipeCode !== 0) {
        throw new Error(`vspipe exited with code ${vspipeCode}`);
      }
      if (ffmpegCode !== 0) {
        throw new Error(`ffmpeg exited with code ${ffmpegCode}`);
      }

      // Verify output
      if (!existsSync(outputPath)) {
        throw new Error('Output file was not created');
      }

      // Emit completion
      const durationMs = Date.now() - this.activeJob!.startTime;
      this.emitEvent({
        type: 'job:completed',
        jobId,
        outputFile: outputPath,
        durationMs,
      });

      this.emitEvent({
        type: 'log:info',
        message: `Completed in ${(durationMs / 1000).toFixed(1)}s: ${outputPath}`,
        timestamp: Date.now()
      });

    } finally {
      this.cleanup();
    }
  }

  private buildParamsObject(parameters: ProcessingParameters): Record<string, unknown> {
    // Match the parameter names expected by upscale.vpy
    return {
      thread_count: parameters.performance.threadCount,
      source_filter: parameters.source.filter,
      // QTGMC params
      qtgmc_preset: parameters.qtgmc.preset,
      field_order: parameters.qtgmc.fieldOrder,
      source_matching: parameters.qtgmc.sourceMatching,
      lossless_mode: parameters.qtgmc.losslessMode,
      sharpening: parameters.qtgmc.sharpening,
      match_enhancement: parameters.qtgmc.matchEnhancement,
      tr0: parameters.qtgmc.tr0,
      tr1: parameters.qtgmc.tr1,
      tr2: parameters.qtgmc.tr2,
      enable_noise_processing: parameters.qtgmc.enableNoiseProcessing,
      noise_restoration: parameters.qtgmc.noiseRestoration,
      ez_denoise: parameters.qtgmc.ezDenoise,
      chroma_motion: parameters.qtgmc.chromaMotion,
      chroma_noise: parameters.qtgmc.chromaNoise,
      precise_mode: parameters.qtgmc.preciseMode,
      rep0: parameters.qtgmc.rep0,
      rep2: parameters.qtgmc.rep2,
      border_handling: parameters.qtgmc.borderHandling,
      frame_rate: parameters.qtgmc.frameRate,
      // Chroma params
      prev_frame_weight: parameters.chroma.prevFrameWeight,
      two_frame_weight: parameters.chroma.twoFrameWeight,
      vertical_strength: parameters.chroma.verticalStrength,
      aggressive_mode_thresh: parameters.chroma.aggressiveModeThresh,
      horizontal_smoothing: parameters.chroma.horizontalSmoothing,
      horizontal_blend: parameters.chroma.horizontalBlend,
      // Upscaling params
      enable_upscaling: parameters.upscaling.enabled,
      nn_size: parameters.upscaling.nnSize,
      neuron_count: parameters.upscaling.neuronCount,
      quality_level: parameters.upscaling.qualityLevel,
      edge_type: parameters.upscaling.edgeType,
      field_processing: parameters.upscaling.fieldProcessing,
      // Format params
      output_format: parameters.format.outputFormat,
      dithering: parameters.format.dithering,
      // Color space params
      source_colorspace: parameters.color.sourceColorSpace,
      target_colorspace: parameters.color.targetColorSpace,
      source_transfer: parameters.color.sourceTransfer,
      target_transfer: parameters.color.targetTransfer,
      chroma_resample: parameters.color.chromaResample,
      tonemapping: parameters.color.tonemapping,
      tonemapping_method: parameters.color.tonemappingMethod,
      // Framerate params
      framerate_mode: parameters.framerate.mode,
      target_framerate: parameters.framerate.targetFramerate === 'custom'
        ? parameters.framerate.customFramerate
        : parseFloat(parameters.framerate.targetFramerate),
      interpolation_method: parameters.framerate.interpolationMethod,
      decimate_method: parameters.framerate.decimateMethod,
      decimate_pattern: parameters.framerate.decimatePattern,
      deduplicate_frames: parameters.framerate.deduplicateFrames,
      deduplicate_threshold: parameters.framerate.deduplicateThreshold,
      // Debug
      debug: parameters.advanced.debugOutput,
    };
  }

  private buildVspipeArgs(parameters: ProcessingParameters, params: Record<string, unknown>): string[] {
    const scriptsPath = this.pluginManager.getScriptsPath();
    const scriptPath = join(scriptsPath, 'upscale.vpy');

    // Match original Python: -a input_file=path -a params=JSON script -
    const args = [
      '-a', `input_file=${parameters.io.inputPath}`,
      '-a', `params=${JSON.stringify(params)}`,
      scriptPath,
    ];

    // Add frame range for test mode
    if (parameters.io.testMode) {
      args.push('-s', '0', '-e', String(parameters.io.testFrames - 1));
    }

    // Output to stdout (pipe to ffmpeg)
    args.push('-');

    return args;
  }

  private buildFfmpegArgs(outputPath: string, parameters: ProcessingParameters, videoInfo: VideoInfo): string[] {
    // Calculate output dimensions
    // Square-pixel conversion: DAR 16:9 applied first, then optional NNEDI3 2x upscale
    const dar = 16 / 9;
    let baseWidth = Math.round(dar * videoInfo.height);
    if (baseWidth % 2) baseWidth += 1;
    const baseHeight = videoInfo.height;

    const scaleFactor = parameters.upscaling.enabled ? 2 : 1;
    const expectedWidth = baseWidth * scaleFactor;
    const expectedHeight = baseHeight * scaleFactor;
    const fps = this.getTargetFramerate(parameters, videoInfo);

    const args: string[] = [
      // Input format (rawvideo from vspipe)
      '-f', 'rawvideo',
      '-pix_fmt', this.getInputPixelFormat(parameters),
      '-s', `${expectedWidth}x${expectedHeight}`,
      '-r', fps,
      '-i', '-', // stdin from vspipe
    ];

    // Add codec-specific encoding arguments
    this.addCodecArgs(args, parameters);

    // Add color space metadata
    this.addColorArgs(args, parameters);

    // Add HDR metadata if enabled
    if (parameters.hdr.enabled) {
      this.addHdrArgs(args, parameters);
    }

    // Common output options
    args.push(
      '-threads', String(parameters.performance.threadCount),
      '-y', // Overwrite output
      outputPath,
    );

    return args;
  }

  private getTargetFramerate(parameters: ProcessingParameters, videoInfo: VideoInfo): string {
    if (parameters.framerate.mode === 'keep') {
      // Use detected framerate from source
      const srcFps = videoInfo.frameRate;
      // Convert common framerates to fractions
      if (Math.abs(srcFps - 23.976) < 0.01) return '24000/1001';
      if (Math.abs(srcFps - 29.97) < 0.01) return '30000/1001';
      if (Math.abs(srcFps - 59.94) < 0.01) return '60000/1001';
      return `${srcFps}/1`;
    }

    const fps = parameters.framerate.targetFramerate === 'custom'
      ? parameters.framerate.customFramerate
      : parseFloat(parameters.framerate.targetFramerate);

    // Convert common rates to fractions
    const fpsMap: Record<string, string> = {
      '23.976': '24000/1001',
      '29.97': '30000/1001',
      '59.94': '60000/1001',
    };

    return fpsMap[parameters.framerate.targetFramerate] || `${fps}/1`;
  }

  private getInputPixelFormat(parameters: ProcessingParameters): string {
    // Map VapourSynth output format to ffmpeg pixel format
    const formatMap: Record<string, string> = {
      'YUV422P10': 'yuv422p10le',
      'YUV444P10': 'yuv444p10le',
      'YUV420P10': 'yuv420p10le',
    };
    return formatMap[parameters.format.outputFormat] || 'yuv422p10le';
  }

  private addCodecArgs(args: string[], parameters: ProcessingParameters): void {
    const { codec } = parameters;

    switch (codec.codec) {
      case 'prores':
        this.addProResArgs(args, codec.proresProfile, parameters);
        break;
      case 'dnxhd':
      case 'dnxhr':
        this.addDNxArgs(args, codec.dnxProfile, parameters);
        break;
      case 'ffv1':
        this.addFFV1Args(args, codec.ffv1Slices);
        break;
      case 'h264':
        this.addH264Args(args, codec, parameters);
        break;
      case 'h265':
        this.addH265Args(args, codec, parameters);
        break;
    }
  }

  private addProResArgs(args: string[], profile: string, _parameters: ProcessingParameters): void {
    const profileMap: Record<string, number> = {
      'proxy': 0,
      'lt': 1,
      'standard': 2,
      'hq': 3,
      '4444': 4,
      '4444xq': 5,
    };

    const pixFmtMap: Record<string, string> = {
      'proxy': 'yuv422p10le',
      'lt': 'yuv422p10le',
      'standard': 'yuv422p10le',
      'hq': 'yuv422p10le',
      '4444': 'yuva444p10le',
      '4444xq': 'yuva444p10le',
    };

    args.push(
      '-c:v', 'prores_ks',
      '-profile:v', String(profileMap[profile] ?? 3),
      '-pix_fmt', pixFmtMap[profile] || 'yuv422p10le',
      '-vendor', 'apl0',
    );
  }

  private addDNxArgs(args: string[], profile: string, _parameters: ProcessingParameters): void {
    args.push('-c:v', 'dnxhd');

    // DNxHR profiles need specific pixel formats
    const pixFmtMap: Record<string, string> = {
      'dnxhd': 'yuv422p',
      'dnxhr_lb': 'yuv422p',
      'dnxhr_sq': 'yuv422p',
      'dnxhr_hq': 'yuv422p',
      'dnxhr_hqx': 'yuv422p10le',
      'dnxhr_444': 'yuv444p10le',
    };

    args.push(
      '-profile:v', profile,
      '-pix_fmt', pixFmtMap[profile] || 'yuv422p10le',
    );
  }

  private addFFV1Args(args: string[], slices: number): void {
    args.push(
      '-c:v', 'ffv1',
      '-level', '3',
      '-coder', '1', // Range coder
      '-context', '1',
      '-slicecrc', '1',
      '-slices', String(slices),
    );
  }

  private addH264Args(
    args: string[],
    codec: ProcessingParameters['codec'],
    parameters: ProcessingParameters
  ): void {
    args.push(
      '-c:v', 'libx264',
      '-preset', codec.h26xPreset,
    );

    if (codec.h26xTune) {
      args.push('-tune', codec.h26xTune);
    }

    if (codec.h26xBitrate > 0) {
      args.push('-b:v', `${codec.h26xBitrate}k`);
    } else {
      args.push('-crf', String(codec.h26xCrf));
    }

    // H.264 supports up to 10-bit in High 10 profile
    const pix = parameters.format.outputFormat === 'YUV444P10'
      ? 'yuv444p10le'
      : parameters.format.outputFormat === 'YUV420P10'
        ? 'yuv420p10le'
        : 'yuv422p10le';

    args.push('-pix_fmt', pix);
  }

  private addH265Args(
    args: string[],
    codec: ProcessingParameters['codec'],
    parameters: ProcessingParameters
  ): void {
    args.push(
      '-c:v', 'libx265',
      '-preset', codec.h26xPreset,
    );

    // H.265 tune options are different
    const validTunes = ['grain', 'animation', 'zerolatency', 'fastdecode'];
    if (codec.h26xTune && validTunes.includes(codec.h26xTune)) {
      args.push('-tune', codec.h26xTune);
    }

    if (codec.h26xBitrate > 0) {
      args.push('-b:v', `${codec.h26xBitrate}k`);
    } else {
      args.push('-crf', String(codec.h26xCrf));
    }

    // H.265 supports 10-bit and 12-bit
    const pix = parameters.format.outputFormat === 'YUV444P10'
      ? 'yuv444p10le'
      : parameters.format.outputFormat === 'YUV420P10'
        ? 'yuv420p10le'
        : 'yuv422p10le';

    args.push('-pix_fmt', pix);

    // Enable HDR signaling for H.265 if needed
    if (parameters.hdr.enabled) {
      args.push('-tag:v', 'hvc1'); // Needed for Apple compatibility
    }
  }

  private addColorArgs(args: string[], parameters: ProcessingParameters): void {
    const { color, hdr } = parameters;

    // Map target color space to ffmpeg values
    const colorParams = this.getColorSpaceParams(color.targetColorSpace, hdr.enabled);

    args.push(
      '-color_range', 'tv',
      '-color_primaries', colorParams.primaries,
      '-color_trc', colorParams.trc,
      '-colorspace', colorParams.matrix,
    );
  }

  private getColorSpaceParams(
    colorSpace: string,
    isHdr: boolean
  ): { primaries: string; trc: string; matrix: string } {
    // ffmpeg color parameter values
    // Primaries: bt709=1, bt470m=4, bt470bg=5, smpte170m=6, smpte240m=7, film=8, bt2020=9, smpte428=10, smpte431=11, smpte432=12
    // Transfer: bt709=1, gamma22=4, gamma28=5, smpte170m=6, smpte240m=7, linear=8, log100=9, log316=10, iec61966-2-4=11, bt1361e=12, iec61966-2-1=13, bt2020-10=14, bt2020-12=15, smpte2084=16, smpte428=17, arib-std-b67=18
    // Matrix: rgb=0, bt709=1, fcc=4, bt470bg=5, smpte170m=6, smpte240m=7, ycgco=8, bt2020nc=9, bt2020c=10, smpte2085=11, chroma-derived-nc=12, chroma-derived-c=13, ictcp=14

    const colorMap: Record<string, { primaries: string; trc: string; matrix: string }> = {
      'rec709': { primaries: '1', trc: '1', matrix: '1' },
      'dci_p3': { primaries: '12', trc: '11', matrix: '12' },
      'rec2020': { primaries: '9', trc: isHdr ? '16' : '14', matrix: '9' },
      'srgb': { primaries: '1', trc: '13', matrix: '1' },
      'aces_ap0': { primaries: '1', trc: '8', matrix: '1' }, // Linear
      'aces_ap1': { primaries: '1', trc: '8', matrix: '1' }, // Linear
      'aces_cg': { primaries: '1', trc: '8', matrix: '1' }, // Linear
      'linear_rec709': { primaries: '1', trc: '8', matrix: '1' },
      'linear_dci_p3': { primaries: '12', trc: '8', matrix: '12' },
      'linear_rec2020': { primaries: '9', trc: '8', matrix: '9' },
    };

    return colorMap[colorSpace] || colorMap['rec709'];
  }

  private addHdrArgs(args: string[], parameters: ProcessingParameters): void {
    const { hdr } = parameters;

    if (hdr.format === 'pq10' || hdr.format === 'hdr10plus') {
      // HDR10/HDR10+ uses PQ transfer
      // Update transfer characteristic to PQ (SMPTE ST 2084)
      const trcIdx = args.indexOf('-color_trc');
      if (trcIdx !== -1) {
        args[trcIdx + 1] = '16'; // smpte2084
      }
    } else if (hdr.format === 'hlg') {
      // HLG uses ARIB STD-B67
      const trcIdx = args.indexOf('-color_trc');
      if (trcIdx !== -1) {
        args[trcIdx + 1] = '18'; // arib-std-b67
      }
    }

    // Add mastering display and content light level metadata
    if (hdr.injectMetadata && hdr.masteringDisplay !== 'none') {
      const masteringParams = this.getMasteringDisplayParams(hdr.masteringDisplay);
      if (masteringParams) {
        args.push(
          '-master_display', masteringParams,
          '-max_cll', `${hdr.maxCLL},${hdr.maxFALL}`,
        );
      }
    }
  }

  private getMasteringDisplayParams(display: string): string | null {
    // Format: G(x,y)B(x,y)R(x,y)WP(x,y)L(max,min)
    // Values are in units of 0.00002 for chromaticity, 0.0001 for luminance
    const displayMap: Record<string, string> = {
      'dci_p3_1000': 'G(13250,34500)B(7500,3000)R(34000,16000)WP(15635,16450)L(10000000,1)',
      'dci_p3_4000': 'G(13250,34500)B(7500,3000)R(34000,16000)WP(15635,16450)L(40000000,1)',
      'rec2020_1000': 'G(8500,39850)B(6550,2300)R(35400,14600)WP(15635,16450)L(10000000,1)',
      'rec2020_4000': 'G(8500,39850)B(6550,2300)R(35400,14600)WP(15635,16450)L(40000000,1)',
      'rec2020_10000': 'G(8500,39850)B(6550,2300)R(35400,14600)WP(15635,16450)L(100000000,1)',
    };
    return displayMap[display] || null;
  }

  private updateProgress(currentFrame: number, totalFrames: number, fps: number): void {
    if (!this.activeJob) return;

    this.activeJob.currentFrame = currentFrame;
    const percentage = totalFrames > 0 ? (currentFrame / totalFrames) * 100 : 0;

    this.emitEvent({
      type: 'progress:processing',
      currentFrame,
      totalFrames,
      fps,
      percentage,
    });
  }

  private parseFFmpegProgress(output: string): void {
    if (!this.activeJob) return;

    // Parse frame= XXX fps= XX.X pattern
    const frameMatch = output.match(/frame=\s*(\d+)/);
    const fpsMatch = output.match(/fps=\s*([\d.]+)/);

    if (frameMatch) {
      const currentFrame = parseInt(frameMatch[1], 10);
      const fps = fpsMatch ? parseFloat(fpsMatch[1]) : 0;

      this.activeJob.currentFrame = currentFrame;
      const percentage = this.activeJob.totalFrames > 0
        ? (currentFrame / this.activeJob.totalFrames) * 100
        : 0;

      this.emitEvent({
        type: 'progress:encoding',
        currentFrame,
        totalFrames: this.activeJob.totalFrames,
        fps,
        percentage,
      });
    }
  }

  private waitForProcess(process: ChildProcess, name: string): Promise<number> {
    return new Promise((resolve, reject) => {
      process.on('close', (code) => {
        resolve(code ?? -1);
      });

      process.on('error', (error) => {
        reject(new Error(`${name} error: ${error.message}`));
      });
    });
  }

  private parseFrameRate(rateStr: string): number {
    const parts = rateStr.split('/');
    if (parts.length === 2) {
      const num = parseFloat(parts[0]);
      const den = parseFloat(parts[1]);
      return den !== 0 ? num / den : 25;
    }
    return parseFloat(rateStr) || 25;
  }

  async pauseJob(jobId?: string): Promise<void> {
    if (!this.activeJob || (jobId && this.activeJob.id !== jobId)) {
      throw new Error('No matching job to pause');
    }

    this.isPaused = true;

    // Send SIGSTOP to processes (Unix only)
    if (process.platform !== 'win32') {
      this.activeJob.vspipeProcess?.kill('SIGSTOP');
      this.activeJob.ffmpegProcess?.kill('SIGSTOP');
    }

    this.emitEvent({ type: 'log:info', message: 'Job paused', timestamp: Date.now() });
  }

  async resumeJob(jobId?: string): Promise<void> {
    if (!this.activeJob || (jobId && this.activeJob.id !== jobId)) {
      throw new Error('No matching job to resume');
    }

    this.isPaused = false;

    // Send SIGCONT to processes (Unix only)
    if (process.platform !== 'win32') {
      this.activeJob.vspipeProcess?.kill('SIGCONT');
      this.activeJob.ffmpegProcess?.kill('SIGCONT');
    }

    this.emitEvent({ type: 'log:info', message: 'Job resumed', timestamp: Date.now() });
  }

  async cancelJob(jobId?: string): Promise<void> {
    if (!this.activeJob || (jobId && this.activeJob.id !== jobId)) {
      return;
    }

    const currentJobId = this.activeJob.id;

    // Kill processes
    this.activeJob.vspipeProcess?.kill('SIGTERM');
    this.activeJob.ffmpegProcess?.kill('SIGTERM');

    this.emitEvent({ type: 'job:cancelled', jobId: currentJobId });
    this.cleanup();
  }

  getStatus(): PipelineStatus {
    if (!this.activeJob) {
      return {
        isRunning: false,
        isPaused: false,
        currentJobId: null,
        stage: 'idle',
        progress: {
          stage: 'idle',
          currentFrame: 0,
          totalFrames: 0,
          fps: 0,
          percentage: 0,
        },
        startTime: null,
        estimatedEndTime: null,
      };
    }

    const percentage = this.activeJob.totalFrames > 0
      ? (this.activeJob.currentFrame / this.activeJob.totalFrames) * 100
      : 0;

    return {
      isRunning: true,
      isPaused: this.isPaused,
      currentJobId: this.activeJob.id,
      stage: 'processing',
      progress: {
        stage: 'processing',
        currentFrame: this.activeJob.currentFrame,
        totalFrames: this.activeJob.totalFrames,
        fps: 0,
        percentage,
      },
      startTime: this.activeJob.startTime,
      estimatedEndTime: null,
    };
  }

  async getVideoInfo(filePath: string): Promise<VideoInfo> {
    const ffprobePath = this.pluginManager.getBinaryPath('ffprobe');

    return new Promise((resolve, reject) => {
      const args = [
        '-v', 'quiet',
        '-print_format', 'json',
        '-show_format',
        '-show_streams',
        '-select_streams', 'v:0',
        filePath,
      ];

      const ffprobe = this.pluginManager.spawn(ffprobePath, args);
      let output = '';
      let errorOutput = '';

      ffprobe.stdout?.on('data', (data) => {
        output += data.toString();
      });

      ffprobe.stderr?.on('data', (data) => {
        errorOutput += data.toString();
      });

      ffprobe.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`ffprobe exited with code ${code}: ${errorOutput}`));
          return;
        }

        try {
          const data = JSON.parse(output);
          const stream = data.streams?.[0];
          const format = data.format;

          if (!stream) {
            reject(new Error('No video stream found'));
            return;
          }

          // Calculate frame count
          let frameCount = parseInt(stream.nb_frames, 10);
          if (isNaN(frameCount) || frameCount === 0) {
            // Fallback: duration * framerate
            const duration = parseFloat(format.duration || stream.duration);
            const frameRate = this.parseFrameRate(stream.r_frame_rate || '25/1');
            frameCount = Math.ceil(duration * frameRate);
          }

          // Detect interlacing
          const fieldOrder = stream.field_order || 'unknown';
          const isInterlaced = ['tt', 'bb', 'tb', 'bt'].includes(fieldOrder);

          resolve({
            path: filePath,
            filename: basename(filePath),
            duration: parseFloat(format.duration || stream.duration || '0'),
            frameCount,
            frameRate: this.parseFrameRate(stream.r_frame_rate || '25/1'),
            width: stream.width,
            height: stream.height,
            codec: stream.codec_name,
            isInterlaced,
            fieldOrder: fieldOrder === 'tt' ? 'tff' : fieldOrder === 'bb' ? 'bff' : fieldOrder === 'progressive' ? 'progressive' : 'unknown',
            colorSpace: stream.color_space,
            bitDepth: stream.bits_per_raw_sample ? parseInt(stream.bits_per_raw_sample, 10) : undefined,
          });
        } catch (error) {
          reject(new Error(`Failed to parse ffprobe output: ${error}`));
        }
      });

      ffprobe.on('error', (error) => {
        reject(error);
      });
    });
  }

  private emitEvent(event: PipelineEvent): void {
    this.emit('event', event);
  }

  private cleanup(): void {
    this.activeJob = null;
    this.isPaused = false;
  }
}
