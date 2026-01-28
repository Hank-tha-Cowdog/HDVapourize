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

# Source loading
source_filter = params.get('source_filter', 'Auto-detect')
if source_filter == 'FFmpegSource2':
    clip = core.ffms2.Source(input_file, cache=False)
elif source_filter == 'LSMASHSource':
    clip = core.lsmas.LWLibavSource(input_file)
else: # Auto-detect
    try:
        clip = core.ffms2.Source(input_file, cache=False)
    except Exception:
        clip = core.lsmas.LWLibavSource(input_file)

clip = log_format(clip, "Source clip")

# Format Conversion
dithering_map = {"Ordered": "ordered", "Error Diffusion": "error_diffusion"}
dither_type = dithering_map.get(params.get('dithering', 'Error Diffusion'), 'error_diffusion')

output_format_map = {
    "YUV422P10": vs.YUV422P10,
    "YUV444P10": vs.YUV444P10,
    "YUV420P10": vs.YUV420P10,
}
output_format = output_format_map.get(params.get('output_format', 'YUV422P10'), vs.YUV422P10)

clip = core.resize.Point(clip, format=output_format, dither_type=dither_type)
clip = log_format(clip, f"After resize.Point to {output_format.name}")

# Deinterlacing (QTGMC)
field_order_map = {"Top Field First (TFF)": True, "Bottom Field First (BFF)": False}
tff = field_order_map.get(params.get('field_order', 'Top Field First (TFF)'), True)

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

# Square-pixel conversion
dar = 16/9
new_w = int(round(dar * deinterlaced.height))
if new_w % 2: new_w += 1
deinterlaced = core.resize.Spline36(deinterlaced, width=new_w, height=deinterlaced.height)
deinterlaced = log_format(deinterlaced, "After square-pixel conversion")

# Chroma Cleanup
y, u, v = [core.std.ShufflePlanes(deinterlaced, i, vs.GRAY) for i in range(3)]

u_temp = core.std.Merge(u, u.std.DuplicateFrames([0]), weight=params.get('prev_frame_weight', 0.3))
u_temp = core.std.Merge(u_temp, u.std.DuplicateFrames([0,0]), weight=params.get('two_frame_weight', 0.2))
v_temp = core.std.Merge(v, v.std.DuplicateFrames([0]), weight=params.get('prev_frame_weight', 0.3))
v_temp = core.std.Merge(v_temp, v.std.DuplicateFrames([0,0]), weight=params.get('two_frame_weight', 0.2))

vertical_strength_map = {"Light": [1,2,1], "Medium": [1,3,1], "Strong": [1,4,1]}
v_matrix = vertical_strength_map.get(params.get('vertical_strength', 'Medium'), [1,3,1])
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

# Upscaling (NNEDI3)
nsize_map = {"8x6": 0, "16x6": 2, "32x6": 4, "64x6": 6}
nns_map = {"16": 0, "32": 1, "64": 2, "128": 3, "256": 4}
etype_map = {"Rectangle": 0, "Ellipse": 1}
field_map = {"Auto": 0, "Top Field": 1, "Bottom Field": 2}

up = core.nnedi3.nnedi3(
    processed,
    field=field_map.get(params.get('field_processing', 'Top Field'), 1),
    dh=True,
    nsize=nsize_map.get(params.get('nn_size', '32x6'), 4),
    nns=nns_map.get(params.get('neuron_count', '256'), 4),
    qual=int(params.get('quality_level', 2)),
    etype=etype_map.get(params.get('edge_type', 'Rectangle'), 0)
)
up = log_format(up, "After NNEDI3 height doubling")
up = up.std.Transpose()
up = core.nnedi3.nnedi3(
    up,
    field=field_map.get(params.get('field_processing', 'Top Field'), 1),
    dh=True,
    nsize=nsize_map.get(params.get('nn_size', '32x6'), 4),
    nns=nns_map.get(params.get('neuron_count', '256'), 4),
    qual=int(params.get('quality_level', 2)),
    etype=etype_map.get(params.get('edge_type', 'Rectangle'), 0)
)
up = log_format(up, "After NNEDI3 width doubling")
final = up.std.Transpose()
final = log_format(final, "Final output (NNEDI3 2x)")

# Final format sanitization
final = core.resize.Point(final, format=output_format)
final = log_format(final, "After format sanitization")

final.set_output()