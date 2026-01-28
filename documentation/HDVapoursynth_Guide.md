# HDVapourize User Guide

This guide provides a comprehensive overview of all the parameters available in the HDVapourize user interface.

## Performance and Threading

### Thread Count
- **Purpose:** This setting determines the number of threads that VapourSynth will use for processing.
- **Effect:** Higher values can lead to faster processing times, but only if your CPU has enough cores. Setting this value too high can actually slow down processing due to thread management overhead.
- **Default:** 10

## Source Loading Options

### Source Filter
- **Purpose:** This setting determines which VapourSynth source filter is used to open your video files.
- **Options:**
    - **Auto-detect:** The application will attempt to choose the best source filter automatically. This is the recommended setting.
    - **Force FFmpegSource2:** Forces the use of FFmpegSource2, which is a reliable and widely compatible source filter.
    - **Force LSMASHSource:** Forces the use of LSMASHSource, which can sometimes be faster but may have issues with certain file types.
- **Default:** Auto-detect

## Deinterlacing (QTGMC)

### Preset
- **Purpose:** QTGMC is a high-quality deinterlacer. The preset determines the trade-off between processing speed and quality.
- **Options:** Draft, Fast, Medium, Slow, Slower, Placebo.
- **Effect:** "Draft" is the fastest but lowest quality, while "Placebo" is the slowest but highest quality.
- **Default:** Placebo

### Field Order
- **Purpose:** Specifies the field order of the interlaced source video.
- **Options:**
    - **Auto-detect:** The application will attempt to determine the field order automatically.
    - **TFF (Top Field First):** Use this if you know your source is TFF.
    - **BFF (Bottom Field First):** Use this if you know your source is BFF.
- **Default:** Top Field First (TFF)

### Source Matching
- **Purpose:** Controls how QTGMC matches fields to create progressive frames.
- **Effect:** Higher values are better for clean sources, while lower values may be better for noisy or damaged sources.
- **Range:** 0 to 3
- **Default:** 3

### Lossless Mode
- **Purpose:** Determines how much detail is preserved during the deinterlacing process.
- **Effect:** Higher values preserve more detail but can also preserve more noise and artifacts.
- **Range:** 0 to 2
- **Default:** 2

### Sharpening
- **Purpose:** Controls the amount of sharpening applied after deinterlacing.
- **Effect:** Higher values result in a sharper image, but can also amplify noise and create halos around edges.
- **Range:** 0.0 to 2.0
- **Default:** 0.0

### Match Enhancement
- **Purpose:** Improves the quality of the field matching.
- **Effect:** Higher values can improve detail and reduce artifacts, but may also introduce new artifacts on some sources.
- **Range:** 0.0 to 1.0
- **Default:** 0.95

### Base Temporal Radius
- **Purpose:** Sets the base temporal radius for motion analysis.
- **Effect:** Higher values consider more frames, which can improve motion analysis but also significantly increase processing time.
- **Range:** 0 to 3
- **Default:** 2

### Motion Search Radius
- **Purpose:** Sets the radius for the motion search.
- **Effect:** Higher values can better detect motion, but will also increase processing time.
- **Range:** 0 to 3
- **Default:** 2

### Post-Process Radius
- **Purpose:** Sets the temporal radius for post-processing.
- **Effect:** Higher values can help clean up remaining artifacts, but may also soften the image.
- **Range:** 0 to 3
- **Default:** 2

### Enable Noise Processing
- **Purpose:** Enables or disables QTGMC's internal denoising functionality.
- **Default:** Enabled

### Noise Restoration
- **Purpose:** Controls how much of the original noise is re-introduced after denoising.
- **Effect:** This can be used to preserve the original look of the film grain.
- **Range:** 0.0 to 1.0
- **Default:** 0.3

### EZ Denoise
- **Purpose:** Controls the strength of a pre-denoising filter.
- **Effect:** This helps the deinterlacer distinguish between noise and detail.
- **Range:** 0.0 to 10.0
- **Default:** 0.0

### Chroma Motion
- **Purpose:** Enables or disables motion analysis for the chroma channels.
- **Default:** Enabled

### Chroma Noise
- **Purpose:** Enables or disables chroma-specific noise filtering.
- **Default:** Enabled

### Precise Mode
- **Purpose:** Enables a more precise (and slower) mode for motion analysis.
- **Default:** Enabled

### Primary Repair
- **Purpose:** Controls the strength of the primary artifact repair mechanism.
- **Range:** 0 to 5
- **Default:** 4

### Secondary Repair
- **Purpose:** Controls the strength of the secondary artifact repair mechanism.
- **Range:** 0 to 5
- **Default:** 4

### Border Handling
- **Purpose:** Enables or disables special processing for the borders of the video.
- **Default:** Enabled

### Frame Rate
- **Purpose:** Controls the output frame rate.
- **Options:**
    - **Keep Original:** The output frame rate will be the same as the source.
    - **Convert to Half:** The output frame rate will be half of the source (e.g., 59.94i -> 29.97p).
- **Default:** Convert to Half

## Chroma Cleanup

### Previous Frame Weight
- **Purpose:** Controls the weight of the previous frame in the temporal chroma smoothing.
- **Range:** 0.0 to 1.0
- **Default:** 0.3

### Two-Frame Weight
- **Purpose:** Controls the weight of the frame before the previous one in the temporal chroma smoothing.
- **Range:** 0.0 to 1.0
- **Default:** 0.2

### Vertical Strength
- **Purpose:** Controls the strength of the vertical chroma smoothing.
- **Options:** Light, Medium, Strong
- **Default:** Medium

### Aggressive Mode Threshold
- **Purpose:** Sets the threshold for activating a more aggressive chroma cleanup mode.
- **Effect:** Lower values will make the aggressive mode more sensitive.
- **Range:** 1 to 10
- **Default:** 3

### Horizontal Smoothing
- **Purpose:** Enables or disables horizontal chroma smoothing.
- **Default:** Enabled

### Horizontal Blend
- **Purpose:** Controls the blend between the original and horizontally smoothed chroma.
- **Range:** 0.0 to 1.0
- **Default:** 0.5

## Upscaling (NNEDI3)

### Neural Network Size
- **Purpose:** Sets the size of the neural network used for upscaling.
- **Effect:** Larger sizes can produce better results but are significantly slower.
- **Options:** 8x6, 16x6, 32x6, 64x6
- **Default:** 32x6

### Neuron Count
- **Purpose:** Sets the number of neurons in the neural network.
- **Effect:** More neurons can produce better results but are slower.
- **Options:** 16, 32, 64, 128, 256
- **Default:** 256

### Quality Level
- **Purpose:** Controls the quality of the upscaling.
- **Effect:** Higher values are slower but produce better results.
- **Range:** 1 to 2
- **Default:** 2

### Edge Type
- **Purpose:** Determines the shape of the edge detection kernel.
- **Options:** Rectangle, Ellipse
- **Default:** Rectangle

### Field Processing
- **Purpose:** Determines which field is used for upscaling.
- **Options:** Auto, Top Field, Bottom Field
- **Default:** Top Field

## Format and Color Space

### Output Format
- **Purpose:** Sets the pixel format of the output video.
- **Options:** YUV422P10, YUV444P10, YUV420P10
- **Default:** YUV422P10

### Dithering Method
- **Purpose:** Sets the dithering method used when converting between pixel formats.
- **Options:** None, Ordered, Error Diffusion
- **Default:** Error Diffusion

### Color Space Handling
- **Purpose:** This is a notification that the DCI-P3 color space is applied during the final FFmpeg encoding step.

## Advanced Options

### Enable Debug Output
- **Purpose:** Enables verbose logging for debugging purposes.
- **Default:** Disabled

### GPU Memory Monitoring
- **Purpose:** Enables monitoring of GPU memory usage.
- **Default:** Disabled

### Performance Profiling
- **Purpose:** Enables performance profiling to identify bottlenecks in the processing pipeline.
- **Default:** Disabled
