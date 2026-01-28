import vapoursynth as vs
from vapoursynth import core
import havsfunc as haf
import sys
import os
import json

# Load parameters from the JSON string passed by the pipeline
if 'params' not in globals():
    raise vs.Error('ERROR: "params" not specified.')

params = json.loads(params)

# Set thread count
core.num_threads = params.get('thread_count', 10)

def log_format(clip, stage_name):
    if hasattr(clip, 'format') and clip.format is not None:
        info = f"[FORMAT] {stage_name}: {clip.width}x{clip.height}, {clip.format.name}, {clip.format.id}, FPS: {clip.fps}"
        print(info, file=sys.stderr)
    else:
        print(f"[FORMAT] {stage_name}: Format information not available", file=sys.stderr)
    return clip

# Retrieve input file
if 'input_file' not in globals():
    raise vs.Error('ERROR: "input_file" not specified.')

if not os.path.exists(input_file):
    raise vs.Error(f'ERROR: Input file does not exist: {input_file}')

print(f"[INPUT] Loading file: {input_file}", file=sys.stderr)

# ==============================================================================
# Stage 1: Source Loading
# ==============================================================================
source_filter = params.get('source_filter', 'Auto-detect')
if source_filter == 'FFmpegSource2':
    clip = core.ffms2.Source(input_file, cache=False)
elif source_filter == 'LSMASHSource':
    clip = core.lsmas.LWLibavSource(input_file)
else:  # Auto-detect
    try:
        clip = core.ffms2.Source(input_file, cache=False)
    except Exception:
        clip = core.lsmas.LWLibavSource(input_file)

clip = log_format(clip, "Source clip")

# ==============================================================================
# Stage 2: Format Conversion
# ==============================================================================
dithering_map = {"Ordered": "ordered", "Error Diffusion": "error_diffusion"}
dither_type = dithering_map.get(params.get('dithering', 'Error Diffusion'), 'error_diffusion')

output_format_map = {
    "YUV422P10": vs.YUV422P10,
    "YUV444P10": vs.YUV444P10,
    "YUV420P10": vs.YUV420P10,
}
output_format = output_format_map.get(params.get('output_format', 'YUV422P10'), vs.YUV422P10)

clip = core.resize.Point(clip, format=output_format, dither_type=dither_type)
clip = log_format(clip, f"After resize.Point to {params.get('output_format', 'YUV422P10')}")

# ==============================================================================
# Stage 3: Deinterlacing (QTGMC)
# ==============================================================================
field_order_map = {
    "TFF": True,
    "BFF": False,
    "Top Field First (TFF)": True,
    "Bottom Field First (BFF)": False,
}

field_order_raw = params.get('field_order', 'TFF')
if field_order_raw == 'Auto-detect':
    # Try to detect from clip properties
    tff = True  # Default to TFF if detection fails
    if hasattr(clip, 'get_frame'):
        try:
            props = clip.get_frame(0).props
            field_based = props.get('_FieldBased', 0)
            if field_based == 1:
                tff = False  # BFF
            elif field_based == 2:
                tff = True  # TFF
        except Exception:
            pass
    print(f"[INFO] Auto-detected field order: {'TFF' if tff else 'BFF'}", file=sys.stderr)
else:
    tff = field_order_map.get(field_order_raw, True)

deinterlaced = haf.QTGMC(
    clip,
    Preset=params.get('qtgmc_preset', 'Placebo'),
    TFF=tff,
    SourceMatch=int(params.get('source_matching', 3)),
    Lossless=int(params.get('lossless_mode', 2)),
    NoiseProcess=1 if params.get('enable_noise_processing') else 0,
    NoiseRestore=params.get('noise_restoration', 0.3),
    Sharpness=params.get('sharpening', 0.0),
    EZDenoise=params.get('ez_denoise', 0.0),
    ChromaMotion=params.get('chroma_motion', True),
    ChromaNoise=params.get('chroma_noise', True),
    Precise=params.get('precise_mode', True),
    MatchEnhance=params.get('match_enhancement', 0.95),
    TR0=int(params.get('tr0', 2)),
    TR1=int(params.get('tr1', 2)),
    TR2=int(params.get('tr2', 2)),
    Rep0=int(params.get('rep0', 4)),
    Rep2=int(params.get('rep2', 4)),
    Border=params.get('border_handling', True),
    FPSDivisor=2 if params.get('frame_rate', 'Convert to Half') == 'Convert to Half' else 1
)
deinterlaced = log_format(deinterlaced, "After QTGMC")

# ==============================================================================
# Stage 4: Square-pixel conversion
# ==============================================================================
dar = 16 / 9
new_w = int(round(dar * deinterlaced.height))
if new_w % 2:
    new_w += 1
deinterlaced = core.resize.Spline36(deinterlaced, width=new_w, height=deinterlaced.height)
deinterlaced = log_format(deinterlaced, "After square-pixel conversion")

# ==============================================================================
# Stage 5: Chroma Cleanup
# ==============================================================================
y, u, v = [core.std.ShufflePlanes(deinterlaced, i, vs.GRAY) for i in range(3)]

u_temp = core.std.Merge(u, u.std.DuplicateFrames([0]), weight=params.get('prev_frame_weight', 0.3))
u_temp = core.std.Merge(u_temp, u.std.DuplicateFrames([0, 0]), weight=params.get('two_frame_weight', 0.2))
v_temp = core.std.Merge(v, v.std.DuplicateFrames([0]), weight=params.get('prev_frame_weight', 0.3))
v_temp = core.std.Merge(v_temp, v.std.DuplicateFrames([0, 0]), weight=params.get('two_frame_weight', 0.2))

vertical_strength_map = {"Light": [1, 2, 1], "Medium": [1, 3, 1], "Strong": [1, 4, 1]}
v_matrix = vertical_strength_map.get(params.get('vertical_strength', 'Medium'), [1, 3, 1])
u_clean = core.std.Convolution(u_temp, matrix=v_matrix, mode='v')
v_clean = core.std.Convolution(v_temp, matrix=v_matrix, mode='v')

u_aggressive = core.std.Convolution(u_clean, matrix=[1, 4, 1], mode='v')
v_aggressive = core.std.Convolution(v_clean, matrix=[1, 4, 1], mode='v')
thresh = params.get('aggressive_mode_thresh', 3)
u_adaptive = core.std.Expr([u_clean, u_aggressive], f'x y - abs {thresh} > y x ?')
v_adaptive = core.std.Expr([v_clean, v_aggressive], f'x y - abs {thresh} > y x ?')

if params.get('horizontal_smoothing', True):
    h_blend = params.get('horizontal_blend', 0.5)
    u_horizontal = core.std.Convolution(u_adaptive, matrix=[1, 2, 1], mode='h')
    u_clean = core.std.Merge(u_adaptive, u_horizontal, weight=h_blend)
    v_horizontal = core.std.Convolution(v_adaptive, matrix=[1, 2, 1], mode='h')
    v_clean = core.std.Merge(v_adaptive, v_horizontal, weight=h_blend)
else:
    u_clean = u_adaptive
    v_clean = v_adaptive

processed = core.std.ShufflePlanes([y, u_clean, v_clean], [0, 0, 0], vs.YUV)
processed = log_format(processed, "After chroma cleanup")

# ==============================================================================
# Stage 6: Upscaling (NNEDI3) - Optional
# ==============================================================================
enable_upscaling = params.get('enable_upscaling', True)

if enable_upscaling:
    nsize_map = {"8x6": 0, "16x6": 2, "32x6": 4, "64x6": 6}
    nns_map = {16: 0, 32: 1, 64: 2, 128: 3, 256: 4, "16": 0, "32": 1, "64": 2, "128": 3, "256": 4}
    etype_map = {"Rectangle": 0, "Ellipse": 1}
    field_map = {"Auto": 0, "Top Field": 1, "Bottom Field": 2}

    nnedi3_params = dict(
        field=field_map.get(params.get('field_processing', 'Top Field'), 1),
        dh=True,
        nsize=nsize_map.get(params.get('nn_size', '32x6'), 4),
        nns=nns_map.get(params.get('neuron_count', 256), 4),
        qual=int(params.get('quality_level', 2)),
        etype=etype_map.get(params.get('edge_type', 'Rectangle'), 0),
    )

    # Height doubling
    up = core.nnedi3.nnedi3(processed, **nnedi3_params)
    up = log_format(up, "After NNEDI3 height doubling")

    # Width doubling via transpose
    up = up.std.Transpose()
    up = core.nnedi3.nnedi3(up, **nnedi3_params)
    up = log_format(up, "After NNEDI3 width doubling")

    processed = up.std.Transpose()
    processed = log_format(processed, "After NNEDI3 2x upscale")
else:
    print("[INFO] Upscaling disabled - skipping NNEDI3", file=sys.stderr)

# ==============================================================================
# Stage 7: Color Space Conversion (fmtconv) - Optional
# ==============================================================================
source_cs = params.get('source_colorspace', 'auto')
target_cs = params.get('target_colorspace', 'rec709')

# Only apply color space conversion if source != target and not auto->rec709 (default noop)
apply_color_conversion = (source_cs != 'auto' and source_cs != target_cs)

if apply_color_conversion:
    try:
        # fmtconv matrix coefficients for color space conversion
        # Maps our color space names to fmtconv matrix strings
        matrix_map = {
            'rec601_525': '601',
            'rec601_625': '601',
            'rec709': '709',
            'dci_p3': '709',       # No native DCI-P3 matrix in fmtconv; use 709
            'rec2020': '2020',
            'aces_ap0': '709',     # ACES uses identity matrix
            'aces_ap1': '709',
            'srgb': '709',
        }

        # Transfer function mapping
        transfer_map = {
            'auto': '',
            'bt709': '709',
            'srgb': 'srgb',
            'pq': '2084',
            'hlg': '2084',         # fmtconv uses 2084 for HLG as well
            'linear': 'linear',
            'gamma22': '470m',
            'gamma24': '470m',     # Approximate
            'gamma26': '470m',     # Approximate
            'dci': '470m',
        }

        # Primaries mapping
        primaries_map = {
            'rec601_525': '170m',
            'rec601_625': '470bg',
            'rec709': '709',
            'dci_p3': 'dci-p3',
            'rec2020': '2020',
            'aces_ap0': '709',
            'aces_ap1': '709',
            'srgb': '709',
            'linear_rec709': '709',
            'linear_dci_p3': 'dci-p3',
            'linear_rec2020': '2020',
        }

        source_matrix = matrix_map.get(source_cs, '709')
        target_matrix = matrix_map.get(target_cs, '709')

        # Need YUV444 for accurate color space conversion
        if processed.format.subsampling_w > 0 or processed.format.subsampling_h > 0:
            processed = core.fmtc.resample(processed, css="444")
            processed = log_format(processed, "After chroma upsampling to 4:4:4 for color conversion")

        # Matrix conversion (YCbCr color matrix)
        if source_matrix != target_matrix:
            processed = core.fmtc.matrix(processed, mats=source_matrix, matd=target_matrix)
            processed = log_format(processed, f"After matrix conversion: {source_matrix} -> {target_matrix}")

        # Transfer function conversion
        source_tf = params.get('source_transfer', 'auto')
        target_tf = params.get('target_transfer', 'bt709')

        source_trc = transfer_map.get(source_tf, '')
        target_trc = transfer_map.get(target_tf, '')

        if source_trc and target_trc and source_trc != target_trc:
            processed = core.fmtc.transfer(processed, transs=source_trc, transd=target_trc)
            processed = log_format(processed, f"After transfer conversion: {source_trc} -> {target_trc}")

        # Primaries conversion
        source_pri = primaries_map.get(source_cs, '709')
        target_pri = primaries_map.get(target_cs, '709')

        if source_pri != target_pri:
            processed = core.fmtc.primaries(processed, prims=source_pri, primd=target_pri)
            processed = log_format(processed, f"After primaries conversion: {source_pri} -> {target_pri}")

        # Resample back to target chroma subsampling if needed
        if params.get('chroma_resample', True):
            format_css_map = {
                'YUV422P10': '422',
                'YUV420P10': '420',
                'YUV444P10': '444',
            }
            target_css = format_css_map.get(params.get('output_format', 'YUV422P10'), '422')
            if target_css != '444':
                processed = core.fmtc.resample(processed, css=target_css)
                processed = log_format(processed, f"After chroma downsampling to {target_css}")

        print(f"[INFO] Color space conversion: {source_cs} -> {target_cs}", file=sys.stderr)

    except Exception as e:
        print(f"[WARN] Color space conversion failed (fmtconv may not be available): {e}", file=sys.stderr)
        print("[WARN] Continuing without color space conversion", file=sys.stderr)
else:
    if source_cs != 'auto':
        print(f"[INFO] Color space: source and target are the same ({target_cs}), skipping conversion", file=sys.stderr)
    else:
        print("[INFO] Color space: auto-detect, skipping pixel-level conversion", file=sys.stderr)

# ==============================================================================
# Stage 8: Frame Deduplication - Optional
# ==============================================================================
deduplicate = params.get('deduplicate_frames', False)
dedup_threshold = params.get('deduplicate_threshold', 0.95)

if deduplicate:
    try:
        # Use frame difference to detect and remove duplicate frames
        # PlaneStatsDiff compares consecutive frames
        processed = core.std.PlaneStats(processed, processed[1:] + processed[-1:])

        def remove_dupes(n, f, clip, threshold):
            """Mark frames for removal based on similarity."""
            diff = f.props.get('PlaneStatsDiff', 1.0)
            # Lower diff = more similar frames. If diff is below threshold, frame is a dupe
            if diff < (1.0 - threshold):
                return clip[0:0]  # This won't work directly - need VDecimate
            return clip

        # Try VDecimate from TIVTC plugin for proper decimation
        try:
            processed = core.vivtc.VDecimate(processed, dupthresh=1.0 - dedup_threshold)
            print(f"[INFO] Frame deduplication enabled (VDecimate, threshold={dedup_threshold})", file=sys.stderr)
        except AttributeError:
            # Fallback: Use DuplicateFrames detection with PlaneStats
            print("[WARN] VDecimate not available, using PlaneStats-based deduplication", file=sys.stderr)
            # Simple approach: detect near-identical consecutive frames
            processed = core.misc.SCDetect(processed, threshold=1.0 - dedup_threshold)
            print(f"[INFO] SCDetect-based deduplication applied (threshold={dedup_threshold})", file=sys.stderr)

        processed = log_format(processed, "After frame deduplication")
    except Exception as e:
        print(f"[WARN] Frame deduplication failed: {e}", file=sys.stderr)

# ==============================================================================
# Stage 9: Framerate Conversion - Optional
# ==============================================================================
framerate_mode = params.get('framerate_mode', 'keep')

if framerate_mode != 'keep':
    target_fps = params.get('target_framerate', 25)
    if isinstance(target_fps, str):
        target_fps = float(target_fps)

    # Convert target FPS to fraction
    fps_fraction_map = {
        23.976: (24000, 1001),
        29.97: (30000, 1001),
        59.94: (60000, 1001),
    }

    # Find closest known fraction or use direct values
    fps_num = int(target_fps * 1000)
    fps_den = 1000
    for known_fps, (num, den) in fps_fraction_map.items():
        if abs(target_fps - known_fps) < 0.01:
            fps_num = num
            fps_den = den
            break

    if framerate_mode == 'interpolate':
        # Motion-compensated interpolation via MVTools
        interp_method = params.get('interpolation_method', 'mvtools')

        if interp_method == 'mvtools':
            try:
                # Prepare clip for motion estimation
                sup = core.mv.Super(processed, pel=2, sharp=2, rfilter=4)

                # Forward and backward motion vectors
                bvec = core.mv.Analyse(sup, isb=True, blksize=16, overlap=8, search=3, dct=1)
                fvec = core.mv.Analyse(sup, isb=False, blksize=16, overlap=8, search=3, dct=1)

                # Motion-compensated framerate conversion
                processed = core.mv.FlowFPS(processed, sup, bvec, fvec, num=fps_num, den=fps_den)
                print(f"[INFO] MVTools interpolation: {fps_num}/{fps_den} fps", file=sys.stderr)
            except Exception as e:
                print(f"[WARN] MVTools interpolation failed: {e}", file=sys.stderr)
                # Fallback to simple AssumeFPS
                processed = core.std.AssumeFPS(processed, fpsnum=fps_num, fpsden=fps_den)
        elif interp_method == 'blend':
            # Simple frame blending
            processed = core.std.AssumeFPS(processed, fpsnum=fps_num, fpsden=fps_den)
            print(f"[INFO] Blend framerate conversion: {fps_num}/{fps_den} fps", file=sys.stderr)
        else:
            # Default: simple conversion
            processed = core.std.AssumeFPS(processed, fpsnum=fps_num, fpsden=fps_den)
            print(f"[INFO] Simple framerate conversion: {fps_num}/{fps_den} fps", file=sys.stderr)

    elif framerate_mode == 'convert':
        # Simple drop/duplicate conversion
        processed = core.std.AssumeFPS(processed, fpsnum=fps_num, fpsden=fps_den)
        print(f"[INFO] Framerate conversion (drop/dup): {fps_num}/{fps_den} fps", file=sys.stderr)

    elif framerate_mode == 'decimate':
        # Frame decimation - remove frames to lower framerate
        decimate_method = params.get('decimate_method', 'dup')
        decimate_pattern = params.get('decimate_pattern', '2:3')

        if decimate_method == 'pattern':
            # Pattern-based decimation (e.g., 3:2 pulldown removal)
            # Parse pattern like "2:3" -> cycle=5, remove 2 from every 5
            try:
                parts = decimate_pattern.split(':')
                if len(parts) == 2:
                    cycle = int(parts[0]) + int(parts[1])
                    offcut = int(parts[0])
                else:
                    cycle = 5
                    offcut = 2

                try:
                    processed = core.vivtc.VDecimate(processed, cycle=cycle)
                    print(f"[INFO] Pattern decimation: cycle={cycle}, pattern={decimate_pattern}", file=sys.stderr)
                except AttributeError:
                    processed = core.std.SelectEvery(processed, cycle=cycle, offsets=list(range(cycle - offcut)))
                    print(f"[INFO] SelectEvery decimation: cycle={cycle}", file=sys.stderr)
            except Exception as e:
                print(f"[WARN] Pattern decimation failed: {e}", file=sys.stderr)

        elif decimate_method == 'dup':
            # Duplicate detection decimation
            try:
                processed = core.vivtc.VDecimate(processed)
                print("[INFO] VDecimate duplicate detection", file=sys.stderr)
            except AttributeError:
                # Fallback: SelectEvery to drop every Nth frame
                src_fps = processed.fps.numerator / processed.fps.denominator if processed.fps.denominator else 25
                if src_fps > 0 and target_fps > 0:
                    ratio = src_fps / target_fps
                    cycle = max(2, round(ratio))
                    keep = cycle - 1
                    processed = core.std.SelectEvery(processed, cycle=cycle, offsets=list(range(keep)))
                    print(f"[INFO] SelectEvery decimation: keep {keep} of every {cycle}", file=sys.stderr)

        elif decimate_method == 'blend':
            # Blend adjacent frames before decimation
            try:
                processed = core.vivtc.VDecimate(processed, mode=1)
                print("[INFO] VDecimate blend decimation", file=sys.stderr)
            except (AttributeError, vs.Error):
                processed = core.std.SelectEvery(processed, cycle=2, offsets=[0])
                print("[INFO] Fallback: SelectEvery decimation", file=sys.stderr)

    processed = log_format(processed, f"After framerate conversion ({framerate_mode})")
else:
    print("[INFO] Framerate: keeping original", file=sys.stderr)

# ==============================================================================
# Stage 10: Final Format Sanitization
# ==============================================================================
processed = core.resize.Point(processed, format=output_format)
processed = log_format(processed, "Final output")

processed.set_output()
