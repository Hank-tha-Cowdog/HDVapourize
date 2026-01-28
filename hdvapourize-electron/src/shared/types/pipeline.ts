/**
 * Pipeline types for job processing and progress tracking
 */

export type PipelineStage = 'idle' | 'rewrap' | 'processing' | 'encoding' | 'verifying' | 'complete' | 'failed';

export interface PipelineProgress {
  stage: PipelineStage;
  currentFrame: number;
  totalFrames: number;
  fps: number;
  percentage: number;
  eta?: string; // Estimated time remaining
}

// Pipeline events emitted from main process to renderer
export type PipelineEvent =
  | { type: 'job:started'; jobId: string; inputFile: string; totalFrames: number }
  | { type: 'job:completed'; jobId: string; outputFile: string; durationMs: number }
  | { type: 'job:failed'; jobId: string; error: string; stage: PipelineStage }
  | { type: 'job:cancelled'; jobId: string }
  | { type: 'progress:rewrap'; currentFrame: number; totalFrames: number; percentage: number }
  | { type: 'progress:processing'; currentFrame: number; totalFrames: number; fps: number; percentage: number }
  | { type: 'progress:encoding'; currentFrame: number; totalFrames: number; fps: number; percentage: number }
  | { type: 'batch:started'; totalFiles: number }
  | { type: 'batch:file-started'; fileIndex: number; totalFiles: number; filename: string }
  | { type: 'batch:file-completed'; fileIndex: number; totalFiles: number; filename: string; durationMs: number }
  | { type: 'batch:completed'; totalFiles: number; successCount: number; failCount: number; totalDurationMs: number }
  | { type: 'log:info'; message: string; timestamp: number }
  | { type: 'log:warn'; message: string; timestamp: number }
  | { type: 'log:error'; message: string; timestamp: number }
  | { type: 'log:debug'; message: string; timestamp: number };

// Pipeline command from renderer to main process
export interface PipelineCommand {
  action: 'start' | 'pause' | 'resume' | 'cancel';
  jobId?: string;
}

// Pipeline status for the current running job
export interface PipelineStatus {
  isRunning: boolean;
  isPaused: boolean;
  currentJobId: string | null;
  stage: PipelineStage;
  progress: PipelineProgress;
  startTime: number | null;
  estimatedEndTime: number | null;
}

// Video file info extracted via ffprobe
export interface VideoInfo {
  path: string;
  filename: string;
  duration: number; // seconds
  frameCount: number;
  frameRate: number;
  width: number;
  height: number;
  codec: string;
  isInterlaced: boolean;
  fieldOrder: 'tff' | 'bff' | 'progressive' | 'unknown';
  colorSpace?: string;
  bitDepth?: number;
}

// Job result after processing
export interface JobResult {
  success: boolean;
  outputPath?: string;
  error?: string;
  stage?: PipelineStage;
  inputInfo: VideoInfo;
  outputInfo?: VideoInfo;
  durationMs: number;
  averageFps: number;
}

// Log entry for the log viewer
export interface LogEntry {
  id: string;
  timestamp: number;
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
  source?: 'vspipe' | 'ffmpeg' | 'rewrap' | 'system';
}

// Default pipeline status
export const DEFAULT_PIPELINE_STATUS: PipelineStatus = {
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

// Progress parsing regex patterns (matching vs_pipeline.py)
export const PROGRESS_PATTERNS = {
  // FFmpeg progress: frame=  123 fps= 45.6 q=...
  ffmpeg: /frame=\s*(\d+)\s+fps=\s*([\d.]+)/,
  // VapourSynth frame output
  vspipe: /Frame:\s*(\d+)\s*\/\s*(\d+)/,
  // Rewrap progress
  rewrap: /Progress:\s*(\d+(?:\.\d+)?)\s*%/,
};
