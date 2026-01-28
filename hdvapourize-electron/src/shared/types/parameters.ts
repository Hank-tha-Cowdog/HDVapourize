/**
 * Processing parameters for HDVapourize
 * These map directly to the VapourSynth pipeline arguments
 */

// Performance settings
export interface PerformanceParameters {
  threadCount: number; // 1-32, default: 10
}

// Source loading settings
export type SourceFilter = 'Auto-detect' | 'FFmpegSource2' | 'LSMASHSource';

export interface SourceParameters {
  filter: SourceFilter;
}

// QTGMC deinterlacing settings
export type QTGMCPreset = 'Draft' | 'Fast' | 'Medium' | 'Slow' | 'Slower' | 'Placebo';
export type FieldOrder = 'Auto-detect' | 'TFF' | 'BFF';
export type FrameRate = 'Keep Original' | 'Convert to Half';

export interface QTGMCParameters {
  preset: QTGMCPreset;
  fieldOrder: FieldOrder;
  sourceMatching: number; // 0-3, default: 3
  losslessMode: number; // 0-2, default: 2
  sharpening: number; // 0.0-2.0, default: 0.0
  matchEnhancement: number; // 0.0-1.0, default: 0.95
  tr0: number; // 0-3, default: 2
  tr1: number; // 0-3, default: 2
  tr2: number; // 0-3, default: 2
  enableNoiseProcessing: boolean;
  noiseRestoration: number; // 0.0-1.0, default: 0.3
  ezDenoise: number; // 0.0-10.0, default: 0.0
  chromaMotion: boolean;
  chromaNoise: boolean;
  preciseMode: boolean;
  rep0: number; // 0-5, default: 4 (primary repair)
  rep2: number; // 0-5, default: 4 (secondary repair)
  borderHandling: boolean;
  frameRate: FrameRate;
}

// Chroma cleanup settings
export type VerticalStrength = 'Light' | 'Medium' | 'Strong';

export interface ChromaParameters {
  prevFrameWeight: number; // 0.0-1.0, default: 0.3
  twoFrameWeight: number; // 0.0-1.0, default: 0.2
  verticalStrength: VerticalStrength;
  aggressiveModeThresh: number; // 1-10, default: 3
  horizontalSmoothing: boolean;
  horizontalBlend: number; // 0.0-1.0, default: 0.5
}

// Upscaling (NNEDI3) settings
export type NNSize = '8x6' | '16x6' | '32x6' | '64x6';
export type NeuronCount = 16 | 32 | 64 | 128 | 256;
export type EdgeType = 'Rectangle' | 'Ellipse';
export type FieldProcessing = 'Auto' | 'Top Field' | 'Bottom Field';

export interface UpscalingParameters {
  enabled: boolean; // Whether to apply NNEDI3 2x upscaling
  nnSize: NNSize;
  neuronCount: NeuronCount;
  qualityLevel: number; // 1-2, default: 2
  edgeType: EdgeType;
  fieldProcessing: FieldProcessing;
}

// Output format settings (VapourSynth internal format)
export type OutputFormat = 'YUV422P10' | 'YUV444P10' | 'YUV420P10';
export type DitheringMethod = 'None' | 'Ordered' | 'Error Diffusion';

// Output codec settings
export type OutputCodec = 'prores' | 'dnxhd' | 'dnxhr' | 'ffv1' | 'h264' | 'h265';
export type ProResProfile = 'proxy' | 'lt' | 'standard' | 'hq' | '4444' | '4444xq';
export type DNxProfile = 'dnxhd' | 'dnxhr_lb' | 'dnxhr_sq' | 'dnxhr_hq' | 'dnxhr_hqx' | 'dnxhr_444';
export type H264Preset = 'ultrafast' | 'superfast' | 'veryfast' | 'faster' | 'fast' | 'medium' | 'slow' | 'slower' | 'veryslow' | 'placebo';
export type H265Preset = H264Preset;
export type ContainerFormat = 'mov' | 'mxf' | 'mkv' | 'mp4' | 'avi';

// Color space settings
export type SourceColorSpace = 'auto' | 'rec601_525' | 'rec601_625' | 'rec709' | 'dci_p3' | 'rec2020' | 'aces_ap0' | 'aces_ap1' | 'srgb';
export type TargetColorSpace = 'rec709' | 'dci_p3' | 'rec2020' | 'aces_ap0' | 'aces_ap1' | 'aces_cg' | 'srgb' | 'linear_rec709' | 'linear_dci_p3' | 'linear_rec2020';
export type TransferFunction = 'auto' | 'bt709' | 'srgb' | 'pq' | 'hlg' | 'linear' | 'gamma22' | 'gamma24' | 'gamma26' | 'dci';

// HDR settings
export type HDRFormat = 'none' | 'pq10' | 'hlg' | 'hdr10plus' | 'dolby_vision';
export type HDRMasteringDisplay = 'none' | 'dci_p3_1000' | 'dci_p3_4000' | 'rec2020_1000' | 'rec2020_4000' | 'rec2020_10000';

// Framerate conversion settings
export type FramerateMode = 'keep' | 'convert' | 'interpolate' | 'decimate';
export type TargetFramerate = '23.976' | '24' | '25' | '29.97' | '30' | '48' | '50' | '59.94' | '60' | 'custom';
export type InterpolationMethod = 'mvtools' | 'rife' | 'svp' | 'blend';
export type DecimateMethod = 'dup' | 'blend' | 'pattern';

export interface CodecParameters {
  codec: OutputCodec;
  container: ContainerFormat;
  // ProRes specific
  proresProfile: ProResProfile;
  // DNx specific
  dnxProfile: DNxProfile;
  // FFV1 specific
  ffv1Slices: number; // 4, 6, 9, 12, 16, 24, 30
  // H.264/H.265 specific
  h26xPreset: H264Preset;
  h26xCrf: number; // 0-51, lower = better quality
  h26xBitrate: number; // kbps, 0 = use CRF
  h26xTune: string; // film, animation, grain, etc.
}

export interface ColorParameters {
  sourceColorSpace: SourceColorSpace;
  targetColorSpace: TargetColorSpace;
  sourceTransfer: TransferFunction;
  targetTransfer: TransferFunction;
  chromaResample: boolean;
  tonemapping: boolean;
  tonemappingMethod: 'hable' | 'reinhard' | 'mobius' | 'bt2390';
}

export interface HDRParameters {
  enabled: boolean;
  format: HDRFormat;
  masteringDisplay: HDRMasteringDisplay;
  maxCLL: number; // Max Content Light Level (nits)
  maxFALL: number; // Max Frame Average Light Level (nits)
  injectMetadata: boolean;
}

export interface FramerateParameters {
  mode: FramerateMode;
  targetFramerate: TargetFramerate;
  customFramerate: number;
  interpolationMethod: InterpolationMethod;
  decimateMethod: DecimateMethod;
  decimatePattern: string; // e.g., "2:3" for 3:2 pulldown removal
  deduplicateFrames: boolean;
  deduplicateThreshold: number; // 0.0-1.0, similarity threshold
}

export interface FormatParameters {
  outputFormat: OutputFormat;
  dithering: DitheringMethod;
}

// Advanced settings
export interface AdvancedParameters {
  debugOutput: boolean;
  gpuMonitoring: boolean;
  performanceProfiling: boolean;
}

// I/O settings
export interface IOParameters {
  inputPath: string;
  outputPath: string;
  batchMode: boolean;
  recursive: boolean;
  skipExisting: boolean;
  testMode: boolean;
  testFrames: number; // default: 200
}

// Complete processing parameters
export interface ProcessingParameters {
  performance: PerformanceParameters;
  source: SourceParameters;
  qtgmc: QTGMCParameters;
  chroma: ChromaParameters;
  upscaling: UpscalingParameters;
  format: FormatParameters;
  codec: CodecParameters;
  color: ColorParameters;
  hdr: HDRParameters;
  framerate: FramerateParameters;
  advanced: AdvancedParameters;
  io: IOParameters;
}

// Default values
export const DEFAULT_PARAMETERS: ProcessingParameters = {
  performance: {
    threadCount: 10,
  },
  source: {
    filter: 'Auto-detect',
  },
  qtgmc: {
    preset: 'Placebo',
    fieldOrder: 'TFF',
    sourceMatching: 3,
    losslessMode: 2,
    sharpening: 0.0,
    matchEnhancement: 0.95,
    tr0: 2,
    tr1: 2,
    tr2: 2,
    enableNoiseProcessing: true,
    noiseRestoration: 0.3,
    ezDenoise: 0.0,
    chromaMotion: true,
    chromaNoise: true,
    preciseMode: true,
    rep0: 4,
    rep2: 4,
    borderHandling: true,
    frameRate: 'Convert to Half',
  },
  chroma: {
    prevFrameWeight: 0.3,
    twoFrameWeight: 0.2,
    verticalStrength: 'Medium',
    aggressiveModeThresh: 3,
    horizontalSmoothing: true,
    horizontalBlend: 0.5,
  },
  upscaling: {
    enabled: true,
    nnSize: '32x6',
    neuronCount: 256,
    qualityLevel: 2,
    edgeType: 'Rectangle',
    fieldProcessing: 'Top Field',
  },
  format: {
    outputFormat: 'YUV422P10',
    dithering: 'Error Diffusion',
  },
  codec: {
    codec: 'prores',
    container: 'mov',
    proresProfile: 'hq',
    dnxProfile: 'dnxhr_hq',
    ffv1Slices: 12,
    h26xPreset: 'slow',
    h26xCrf: 18,
    h26xBitrate: 0,
    h26xTune: 'film',
  },
  color: {
    sourceColorSpace: 'auto',
    targetColorSpace: 'rec709',
    sourceTransfer: 'auto',
    targetTransfer: 'bt709',
    chromaResample: true,
    tonemapping: false,
    tonemappingMethod: 'hable',
  },
  hdr: {
    enabled: false,
    format: 'none',
    masteringDisplay: 'none',
    maxCLL: 1000,
    maxFALL: 400,
    injectMetadata: true,
  },
  framerate: {
    mode: 'keep',
    targetFramerate: '25',
    customFramerate: 25,
    interpolationMethod: 'mvtools',
    decimateMethod: 'dup',
    decimatePattern: '2:3',
    deduplicateFrames: false,
    deduplicateThreshold: 0.95,
  },
  advanced: {
    debugOutput: false,
    gpuMonitoring: false,
    performanceProfiling: false,
  },
  io: {
    inputPath: '',
    outputPath: '',
    batchMode: false,
    recursive: false,
    skipExisting: true,
    testMode: false,
    testFrames: 200,
  },
};

// Parameter group labels for UI
export const PARAMETER_GROUPS = {
  performance: 'Performance & Threading',
  source: 'Source Loading',
  qtgmc: 'Deinterlacing (QTGMC)',
  chroma: 'Chroma Cleanup',
  upscaling: 'Upscaling (NNEDI3)',
  format: 'Internal Format',
  codec: 'Output Codec',
  color: 'Color Space',
  hdr: 'HDR Settings',
  framerate: 'Framerate Conversion',
  advanced: 'Advanced Options',
  io: 'Input/Output',
} as const;

// Options for select/dropdown fields
export const PARAMETER_OPTIONS = {
  // Source options
  sourceFilter: ['Auto-detect', 'FFmpegSource2', 'LSMASHSource'] as const,

  // QTGMC options
  qtgmcPreset: ['Draft', 'Fast', 'Medium', 'Slow', 'Slower', 'Placebo'] as const,
  fieldOrder: ['Auto-detect', 'TFF', 'BFF'] as const,
  frameRate: ['Keep Original', 'Convert to Half'] as const,

  // Chroma options
  verticalStrength: ['Light', 'Medium', 'Strong'] as const,

  // Upscaling options
  nnSize: ['8x6', '16x6', '32x6', '64x6'] as const,
  neuronCount: [16, 32, 64, 128, 256] as const,
  edgeType: ['Rectangle', 'Ellipse'] as const,
  fieldProcessing: ['Auto', 'Top Field', 'Bottom Field'] as const,

  // Internal format options
  outputFormat: ['YUV422P10', 'YUV444P10', 'YUV420P10'] as const,
  dithering: ['None', 'Ordered', 'Error Diffusion'] as const,

  // Output codec options
  codec: [
    { value: 'prores', label: 'Apple ProRes' },
    { value: 'dnxhd', label: 'Avid DNxHD' },
    { value: 'dnxhr', label: 'Avid DNxHR' },
    { value: 'ffv1', label: 'FFV1 (Lossless)' },
    { value: 'h264', label: 'H.264/AVC' },
    { value: 'h265', label: 'H.265/HEVC' },
  ] as const,
  container: [
    { value: 'mov', label: 'QuickTime (.mov)' },
    { value: 'mxf', label: 'MXF (.mxf)' },
    { value: 'mkv', label: 'Matroska (.mkv)' },
    { value: 'mp4', label: 'MPEG-4 (.mp4)' },
    { value: 'avi', label: 'AVI (.avi)' },
  ] as const,
  proresProfile: [
    { value: 'proxy', label: 'ProRes 422 Proxy' },
    { value: 'lt', label: 'ProRes 422 LT' },
    { value: 'standard', label: 'ProRes 422' },
    { value: 'hq', label: 'ProRes 422 HQ' },
    { value: '4444', label: 'ProRes 4444' },
    { value: '4444xq', label: 'ProRes 4444 XQ' },
  ] as const,
  dnxProfile: [
    { value: 'dnxhd', label: 'DNxHD (1080p)' },
    { value: 'dnxhr_lb', label: 'DNxHR LB' },
    { value: 'dnxhr_sq', label: 'DNxHR SQ' },
    { value: 'dnxhr_hq', label: 'DNxHR HQ' },
    { value: 'dnxhr_hqx', label: 'DNxHR HQX (10-bit)' },
    { value: 'dnxhr_444', label: 'DNxHR 444 (12-bit)' },
  ] as const,
  h26xPreset: [
    { value: 'ultrafast', label: 'Ultra Fast' },
    { value: 'superfast', label: 'Super Fast' },
    { value: 'veryfast', label: 'Very Fast' },
    { value: 'faster', label: 'Faster' },
    { value: 'fast', label: 'Fast' },
    { value: 'medium', label: 'Medium' },
    { value: 'slow', label: 'Slow' },
    { value: 'slower', label: 'Slower' },
    { value: 'veryslow', label: 'Very Slow' },
    { value: 'placebo', label: 'Placebo' },
  ] as const,
  h26xTune: [
    { value: 'film', label: 'Film' },
    { value: 'animation', label: 'Animation' },
    { value: 'grain', label: 'Grain' },
    { value: 'stillimage', label: 'Still Image' },
    { value: 'fastdecode', label: 'Fast Decode' },
    { value: 'zerolatency', label: 'Zero Latency' },
  ] as const,
  ffv1Slices: [4, 6, 9, 12, 16, 24, 30] as const,

  // Color space options
  sourceColorSpace: [
    { value: 'auto', label: 'Auto-detect' },
    { value: 'rec601_525', label: 'Rec. 601 (NTSC/525)' },
    { value: 'rec601_625', label: 'Rec. 601 (PAL/625)' },
    { value: 'rec709', label: 'Rec. 709 (HD)' },
    { value: 'dci_p3', label: 'DCI-P3' },
    { value: 'rec2020', label: 'Rec. 2020 (UHD)' },
    { value: 'aces_ap0', label: 'ACES AP0 (ACES2065-1)' },
    { value: 'aces_ap1', label: 'ACES AP1 (ACEScg)' },
    { value: 'srgb', label: 'sRGB' },
  ] as const,
  targetColorSpace: [
    { value: 'rec709', label: 'Rec. 709 (HD)' },
    { value: 'dci_p3', label: 'DCI-P3' },
    { value: 'rec2020', label: 'Rec. 2020 (UHD)' },
    { value: 'aces_ap0', label: 'ACES AP0 (ACES2065-1)' },
    { value: 'aces_ap1', label: 'ACES AP1 (ACEScg)' },
    { value: 'aces_cg', label: 'ACEScg' },
    { value: 'srgb', label: 'sRGB' },
    { value: 'linear_rec709', label: 'Linear Rec. 709' },
    { value: 'linear_dci_p3', label: 'Linear DCI-P3' },
    { value: 'linear_rec2020', label: 'Linear Rec. 2020' },
  ] as const,
  transferFunction: [
    { value: 'auto', label: 'Auto-detect' },
    { value: 'bt709', label: 'BT.709' },
    { value: 'srgb', label: 'sRGB' },
    { value: 'pq', label: 'PQ (ST 2084)' },
    { value: 'hlg', label: 'HLG' },
    { value: 'linear', label: 'Linear' },
    { value: 'gamma22', label: 'Gamma 2.2' },
    { value: 'gamma24', label: 'Gamma 2.4' },
    { value: 'gamma26', label: 'Gamma 2.6' },
    { value: 'dci', label: 'DCI (Gamma 2.6)' },
  ] as const,
  tonemappingMethod: [
    { value: 'hable', label: 'Hable (Filmic)' },
    { value: 'reinhard', label: 'Reinhard' },
    { value: 'mobius', label: 'Mobius' },
    { value: 'bt2390', label: 'BT.2390 (ITU)' },
  ] as const,

  // HDR options
  hdrFormat: [
    { value: 'none', label: 'None (SDR)' },
    { value: 'pq10', label: 'HDR10 (PQ)' },
    { value: 'hlg', label: 'HLG (Hybrid Log-Gamma)' },
    { value: 'hdr10plus', label: 'HDR10+ (Dynamic)' },
    { value: 'dolby_vision', label: 'Dolby Vision' },
  ] as const,
  hdrMasteringDisplay: [
    { value: 'none', label: 'None' },
    { value: 'dci_p3_1000', label: 'DCI-P3 1000 nits' },
    { value: 'dci_p3_4000', label: 'DCI-P3 4000 nits' },
    { value: 'rec2020_1000', label: 'Rec. 2020 1000 nits' },
    { value: 'rec2020_4000', label: 'Rec. 2020 4000 nits' },
    { value: 'rec2020_10000', label: 'Rec. 2020 10000 nits' },
  ] as const,

  // Framerate options
  framerateMode: [
    { value: 'keep', label: 'Keep Original' },
    { value: 'convert', label: 'Convert (Drop/Duplicate)' },
    { value: 'interpolate', label: 'Interpolate (Motion)' },
    { value: 'decimate', label: 'Decimate (Remove Frames)' },
  ] as const,
  targetFramerate: [
    { value: '23.976', label: '23.976 fps (Film)' },
    { value: '24', label: '24 fps (Cinema)' },
    { value: '25', label: '25 fps (PAL)' },
    { value: '29.97', label: '29.97 fps (NTSC)' },
    { value: '30', label: '30 fps' },
    { value: '48', label: '48 fps (HFR)' },
    { value: '50', label: '50 fps (PAL HFR)' },
    { value: '59.94', label: '59.94 fps (NTSC HFR)' },
    { value: '60', label: '60 fps' },
    { value: 'custom', label: 'Custom' },
  ] as const,
  interpolationMethod: [
    { value: 'mvtools', label: 'MVTools (CPU)' },
    { value: 'rife', label: 'RIFE (AI/GPU)' },
    { value: 'svp', label: 'SVP (SmoothVideo)' },
    { value: 'blend', label: 'Blend (Simple)' },
  ] as const,
  decimateMethod: [
    { value: 'dup', label: 'Duplicate Detection' },
    { value: 'blend', label: 'Blend Removal' },
    { value: 'pattern', label: 'Pattern-Based (3:2 etc)' },
  ] as const,
} as const;

// Parameter ranges for numeric fields
export const PARAMETER_RANGES = {
  // Performance
  threadCount: { min: 1, max: 32, step: 1 },

  // QTGMC
  sourceMatching: { min: 0, max: 3, step: 1 },
  losslessMode: { min: 0, max: 2, step: 1 },
  sharpening: { min: 0.0, max: 2.0, step: 0.1 },
  matchEnhancement: { min: 0.0, max: 1.0, step: 0.05 },
  tr0: { min: 0, max: 3, step: 1 },
  tr1: { min: 0, max: 3, step: 1 },
  tr2: { min: 0, max: 3, step: 1 },
  noiseRestoration: { min: 0.0, max: 1.0, step: 0.05 },
  ezDenoise: { min: 0.0, max: 10.0, step: 0.5 },
  rep0: { min: 0, max: 5, step: 1 },
  rep2: { min: 0, max: 5, step: 1 },

  // Chroma
  prevFrameWeight: { min: 0.0, max: 1.0, step: 0.05 },
  twoFrameWeight: { min: 0.0, max: 1.0, step: 0.05 },
  aggressiveModeThresh: { min: 1, max: 10, step: 1 },
  horizontalBlend: { min: 0.0, max: 1.0, step: 0.05 },

  // Upscaling
  qualityLevel: { min: 1, max: 2, step: 1 },

  // Codec
  h26xCrf: { min: 0, max: 51, step: 1 },
  h26xBitrate: { min: 0, max: 500000, step: 1000 },

  // HDR
  maxCLL: { min: 0, max: 10000, step: 100 },
  maxFALL: { min: 0, max: 10000, step: 100 },

  // Framerate
  customFramerate: { min: 1, max: 240, step: 0.001 },
  deduplicateThreshold: { min: 0.0, max: 1.0, step: 0.01 },

  // I/O
  testFrames: { min: 10, max: 10000, step: 10 },
} as const;
