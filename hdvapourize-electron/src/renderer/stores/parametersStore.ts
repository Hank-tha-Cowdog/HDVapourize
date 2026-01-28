/**
 * Parameters Store - Manages all processing parameters
 */

import { create } from 'zustand';
import { produce } from 'immer';
import {
  ProcessingParameters,
  DEFAULT_PARAMETERS,
  SourceParameters,
  QTGMCParameters,
  ChromaParameters,
  UpscalingParameters,
  FormatParameters,
  CodecParameters,
  ColorParameters,
  HDRParameters,
  FramerateParameters,
} from '../../shared/types/parameters';

interface ParametersState {
  // Current parameters
  parameters: ProcessingParameters;

  // Track if parameters have been modified from current preset
  isDirty: boolean;

  // Actions - Performance
  setThreadCount: (count: number) => void;

  // Actions - Source
  setSourceFilter: (filter: SourceParameters['filter']) => void;

  // Actions - QTGMC
  setQTGMCPreset: (preset: QTGMCParameters['preset']) => void;
  setFieldOrder: (order: QTGMCParameters['fieldOrder']) => void;
  setSourceMatching: (value: number) => void;
  setLosslessMode: (value: number) => void;
  setSharpening: (value: number) => void;
  setMatchEnhancement: (value: number) => void;
  setTR0: (value: number) => void;
  setTR1: (value: number) => void;
  setTR2: (value: number) => void;
  setEnableNoiseProcessing: (enabled: boolean) => void;
  setNoiseRestoration: (value: number) => void;
  setEZDenoise: (value: number) => void;
  setChromaMotion: (enabled: boolean) => void;
  setChromaNoise: (enabled: boolean) => void;
  setPreciseMode: (enabled: boolean) => void;
  setRep0: (value: number) => void;
  setRep2: (value: number) => void;
  setBorderHandling: (enabled: boolean) => void;
  setFrameRate: (rate: QTGMCParameters['frameRate']) => void;

  // Actions - Chroma
  setPrevFrameWeight: (value: number) => void;
  setTwoFrameWeight: (value: number) => void;
  setVerticalStrength: (strength: ChromaParameters['verticalStrength']) => void;
  setAggressiveModeThresh: (value: number) => void;
  setHorizontalSmoothing: (enabled: boolean) => void;
  setHorizontalBlend: (value: number) => void;

  // Actions - Upscaling
  setUpscalingEnabled: (enabled: boolean) => void;
  setNNSize: (size: UpscalingParameters['nnSize']) => void;
  setNeuronCount: (count: UpscalingParameters['neuronCount']) => void;
  setQualityLevel: (level: number) => void;
  setEdgeType: (type: UpscalingParameters['edgeType']) => void;
  setFieldProcessing: (processing: UpscalingParameters['fieldProcessing']) => void;

  // Actions - Format
  setOutputFormat: (format: FormatParameters['outputFormat']) => void;
  setDithering: (method: FormatParameters['dithering']) => void;

  // Actions - Codec
  setCodec: (codec: CodecParameters['codec']) => void;
  setContainer: (container: CodecParameters['container']) => void;
  setProResProfile: (profile: CodecParameters['proresProfile']) => void;
  setDNxProfile: (profile: CodecParameters['dnxProfile']) => void;
  setFFV1Slices: (slices: number) => void;
  setH26xPreset: (preset: CodecParameters['h26xPreset']) => void;
  setH26xCrf: (crf: number) => void;
  setH26xBitrate: (bitrate: number) => void;
  setH26xTune: (tune: string) => void;

  // Actions - Color
  setSourceColorSpace: (space: ColorParameters['sourceColorSpace']) => void;
  setTargetColorSpace: (space: ColorParameters['targetColorSpace']) => void;
  setSourceTransfer: (transfer: ColorParameters['sourceTransfer']) => void;
  setTargetTransfer: (transfer: ColorParameters['targetTransfer']) => void;
  setChromaResample: (enabled: boolean) => void;
  setTonemapping: (enabled: boolean) => void;
  setTonemappingMethod: (method: ColorParameters['tonemappingMethod']) => void;

  // Actions - HDR
  setHDREnabled: (enabled: boolean) => void;
  setHDRFormat: (format: HDRParameters['format']) => void;
  setMasteringDisplay: (display: HDRParameters['masteringDisplay']) => void;
  setMaxCLL: (value: number) => void;
  setMaxFALL: (value: number) => void;
  setInjectMetadata: (enabled: boolean) => void;

  // Actions - Framerate
  setFramerateMode: (mode: FramerateParameters['mode']) => void;
  setTargetFramerate: (rate: FramerateParameters['targetFramerate']) => void;
  setCustomFramerate: (rate: number) => void;
  setInterpolationMethod: (method: FramerateParameters['interpolationMethod']) => void;
  setDecimateMethod: (method: FramerateParameters['decimateMethod']) => void;
  setDecimatePattern: (pattern: string) => void;
  setDeduplicateFrames: (enabled: boolean) => void;
  setDeduplicateThreshold: (threshold: number) => void;

  // Actions - Advanced
  setDebugOutput: (enabled: boolean) => void;
  setGPUMonitoring: (enabled: boolean) => void;
  setPerformanceProfiling: (enabled: boolean) => void;

  // Actions - I/O
  setInputPath: (path: string) => void;
  setOutputPath: (path: string) => void;
  setBatchMode: (enabled: boolean) => void;
  setRecursive: (enabled: boolean) => void;
  setSkipExisting: (enabled: boolean) => void;
  setTestMode: (enabled: boolean) => void;
  setTestFrames: (frames: number) => void;

  // Bulk actions
  setParameters: (params: ProcessingParameters) => void;
  setParametersFromPreset: (params: Omit<ProcessingParameters, 'io'>) => void;
  resetToDefaults: () => void;
  markClean: () => void;
}

export const useParametersStore = create<ParametersState>((set) => ({
  parameters: DEFAULT_PARAMETERS,
  isDirty: false,

  // Performance
  setThreadCount: (count) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.performance.threadCount = count;
        state.isDirty = true;
      })
    ),

  // Source
  setSourceFilter: (filter) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.source.filter = filter;
        state.isDirty = true;
      })
    ),

  // QTGMC
  setQTGMCPreset: (preset) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.qtgmc.preset = preset;
        state.isDirty = true;
      })
    ),

  setFieldOrder: (order) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.qtgmc.fieldOrder = order;
        state.isDirty = true;
      })
    ),

  setSourceMatching: (value) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.qtgmc.sourceMatching = value;
        state.isDirty = true;
      })
    ),

  setLosslessMode: (value) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.qtgmc.losslessMode = value;
        state.isDirty = true;
      })
    ),

  setSharpening: (value) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.qtgmc.sharpening = value;
        state.isDirty = true;
      })
    ),

  setMatchEnhancement: (value) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.qtgmc.matchEnhancement = value;
        state.isDirty = true;
      })
    ),

  setTR0: (value) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.qtgmc.tr0 = value;
        state.isDirty = true;
      })
    ),

  setTR1: (value) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.qtgmc.tr1 = value;
        state.isDirty = true;
      })
    ),

  setTR2: (value) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.qtgmc.tr2 = value;
        state.isDirty = true;
      })
    ),

  setEnableNoiseProcessing: (enabled) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.qtgmc.enableNoiseProcessing = enabled;
        state.isDirty = true;
      })
    ),

  setNoiseRestoration: (value) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.qtgmc.noiseRestoration = value;
        state.isDirty = true;
      })
    ),

  setEZDenoise: (value) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.qtgmc.ezDenoise = value;
        state.isDirty = true;
      })
    ),

  setChromaMotion: (enabled) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.qtgmc.chromaMotion = enabled;
        state.isDirty = true;
      })
    ),

  setChromaNoise: (enabled) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.qtgmc.chromaNoise = enabled;
        state.isDirty = true;
      })
    ),

  setPreciseMode: (enabled) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.qtgmc.preciseMode = enabled;
        state.isDirty = true;
      })
    ),

  setRep0: (value) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.qtgmc.rep0 = value;
        state.isDirty = true;
      })
    ),

  setRep2: (value) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.qtgmc.rep2 = value;
        state.isDirty = true;
      })
    ),

  setBorderHandling: (enabled) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.qtgmc.borderHandling = enabled;
        state.isDirty = true;
      })
    ),

  setFrameRate: (rate) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.qtgmc.frameRate = rate;
        state.isDirty = true;
      })
    ),

  // Chroma
  setPrevFrameWeight: (value) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.chroma.prevFrameWeight = value;
        state.isDirty = true;
      })
    ),

  setTwoFrameWeight: (value) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.chroma.twoFrameWeight = value;
        state.isDirty = true;
      })
    ),

  setVerticalStrength: (strength) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.chroma.verticalStrength = strength;
        state.isDirty = true;
      })
    ),

  setAggressiveModeThresh: (value) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.chroma.aggressiveModeThresh = value;
        state.isDirty = true;
      })
    ),

  setHorizontalSmoothing: (enabled) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.chroma.horizontalSmoothing = enabled;
        state.isDirty = true;
      })
    ),

  setHorizontalBlend: (value) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.chroma.horizontalBlend = value;
        state.isDirty = true;
      })
    ),

  // Upscaling
  setUpscalingEnabled: (enabled) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.upscaling.enabled = enabled;
        state.isDirty = true;
      })
    ),

  setNNSize: (size) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.upscaling.nnSize = size;
        state.isDirty = true;
      })
    ),

  setNeuronCount: (count) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.upscaling.neuronCount = count;
        state.isDirty = true;
      })
    ),

  setQualityLevel: (level) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.upscaling.qualityLevel = level;
        state.isDirty = true;
      })
    ),

  setEdgeType: (type) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.upscaling.edgeType = type;
        state.isDirty = true;
      })
    ),

  setFieldProcessing: (processing) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.upscaling.fieldProcessing = processing;
        state.isDirty = true;
      })
    ),

  // Format
  setOutputFormat: (format) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.format.outputFormat = format;
        state.isDirty = true;
      })
    ),

  setDithering: (method) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.format.dithering = method;
        state.isDirty = true;
      })
    ),

  // Codec
  setCodec: (codec) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.codec.codec = codec;
        state.isDirty = true;
      })
    ),

  setContainer: (container) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.codec.container = container;
        state.isDirty = true;
      })
    ),

  setProResProfile: (profile) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.codec.proresProfile = profile;
        state.isDirty = true;
      })
    ),

  setDNxProfile: (profile) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.codec.dnxProfile = profile;
        state.isDirty = true;
      })
    ),

  setFFV1Slices: (slices) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.codec.ffv1Slices = slices;
        state.isDirty = true;
      })
    ),

  setH26xPreset: (preset) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.codec.h26xPreset = preset;
        state.isDirty = true;
      })
    ),

  setH26xCrf: (crf) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.codec.h26xCrf = crf;
        state.isDirty = true;
      })
    ),

  setH26xBitrate: (bitrate) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.codec.h26xBitrate = bitrate;
        state.isDirty = true;
      })
    ),

  setH26xTune: (tune) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.codec.h26xTune = tune;
        state.isDirty = true;
      })
    ),

  // Color
  setSourceColorSpace: (space) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.color.sourceColorSpace = space;
        state.isDirty = true;
      })
    ),

  setTargetColorSpace: (space) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.color.targetColorSpace = space;
        state.isDirty = true;
      })
    ),

  setSourceTransfer: (transfer) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.color.sourceTransfer = transfer;
        state.isDirty = true;
      })
    ),

  setTargetTransfer: (transfer) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.color.targetTransfer = transfer;
        state.isDirty = true;
      })
    ),

  setChromaResample: (enabled) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.color.chromaResample = enabled;
        state.isDirty = true;
      })
    ),

  setTonemapping: (enabled) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.color.tonemapping = enabled;
        state.isDirty = true;
      })
    ),

  setTonemappingMethod: (method) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.color.tonemappingMethod = method;
        state.isDirty = true;
      })
    ),

  // HDR
  setHDREnabled: (enabled) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.hdr.enabled = enabled;
        state.isDirty = true;
      })
    ),

  setHDRFormat: (format) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.hdr.format = format;
        state.isDirty = true;
      })
    ),

  setMasteringDisplay: (display) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.hdr.masteringDisplay = display;
        state.isDirty = true;
      })
    ),

  setMaxCLL: (value) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.hdr.maxCLL = value;
        state.isDirty = true;
      })
    ),

  setMaxFALL: (value) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.hdr.maxFALL = value;
        state.isDirty = true;
      })
    ),

  setInjectMetadata: (enabled) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.hdr.injectMetadata = enabled;
        state.isDirty = true;
      })
    ),

  // Framerate
  setFramerateMode: (mode) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.framerate.mode = mode;
        state.isDirty = true;
      })
    ),

  setTargetFramerate: (rate) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.framerate.targetFramerate = rate;
        state.isDirty = true;
      })
    ),

  setCustomFramerate: (rate) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.framerate.customFramerate = rate;
        state.isDirty = true;
      })
    ),

  setInterpolationMethod: (method) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.framerate.interpolationMethod = method;
        state.isDirty = true;
      })
    ),

  setDecimateMethod: (method) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.framerate.decimateMethod = method;
        state.isDirty = true;
      })
    ),

  setDecimatePattern: (pattern) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.framerate.decimatePattern = pattern;
        state.isDirty = true;
      })
    ),

  setDeduplicateFrames: (enabled) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.framerate.deduplicateFrames = enabled;
        state.isDirty = true;
      })
    ),

  setDeduplicateThreshold: (threshold) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.framerate.deduplicateThreshold = threshold;
        state.isDirty = true;
      })
    ),

  // Advanced
  setDebugOutput: (enabled) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.advanced.debugOutput = enabled;
        state.isDirty = true;
      })
    ),

  setGPUMonitoring: (enabled) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.advanced.gpuMonitoring = enabled;
        state.isDirty = true;
      })
    ),

  setPerformanceProfiling: (enabled) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.advanced.performanceProfiling = enabled;
        state.isDirty = true;
      })
    ),

  // I/O
  setInputPath: (path) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.io.inputPath = path;
      })
    ),

  setOutputPath: (path) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.io.outputPath = path;
      })
    ),

  setBatchMode: (enabled) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.io.batchMode = enabled;
      })
    ),

  setRecursive: (enabled) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.io.recursive = enabled;
      })
    ),

  setSkipExisting: (enabled) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.io.skipExisting = enabled;
      })
    ),

  setTestMode: (enabled) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.io.testMode = enabled;
      })
    ),

  setTestFrames: (frames) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.io.testFrames = frames;
      })
    ),

  // Bulk actions
  setParameters: (params) =>
    set({
      parameters: params,
      isDirty: false,
    }),

  setParametersFromPreset: (params) =>
    set(
      produce((state: ParametersState) => {
        state.parameters.performance = params.performance;
        state.parameters.source = params.source;
        state.parameters.qtgmc = params.qtgmc;
        state.parameters.chroma = params.chroma;
        state.parameters.upscaling = params.upscaling;
        state.parameters.format = params.format;
        state.parameters.codec = params.codec;
        state.parameters.color = params.color;
        state.parameters.hdr = params.hdr;
        state.parameters.framerate = params.framerate;
        state.parameters.advanced = params.advanced;
        state.isDirty = false;
      })
    ),

  resetToDefaults: () =>
    set({
      parameters: DEFAULT_PARAMETERS,
      isDirty: false,
    }),

  markClean: () =>
    set({ isDirty: false }),
}));
