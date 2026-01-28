#!/usr/bin/env python3
"""
Full Pipeline Test for HDVapourize
Tests the complete processing chain: source loading -> QTGMC -> NNEDI3 -> output

Usage:
    python test_full_pipeline.py /path/to/test/video.mp4

This creates a short test output to verify the entire pipeline works.
"""

import sys
import os
import subprocess
import tempfile
import shutil

def print_step(step_num, text):
    print(f"\n[Step {step_num}] {text}")
    print("-" * 50)

def run_command(cmd, description):
    """Run a command and return success status."""
    print(f"  Running: {' '.join(cmd[:4])}...")
    try:
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
        if result.returncode == 0:
            print(f"  \033[92mSuccess\033[0m")
            return True
        else:
            print(f"  \033[91mFailed\033[0m: {result.stderr[:200]}")
            return False
    except subprocess.TimeoutExpired:
        print(f"  \033[91mTimeout\033[0m")
        return False
    except Exception as e:
        print(f"  \033[91mError\033[0m: {e}")
        return False

def test_full_pipeline(input_video):
    """Run the complete HDVapourize pipeline on a test video."""

    if not os.path.exists(input_video):
        print(f"Error: Input video not found: {input_video}")
        return False

    # Create temp directory for outputs
    temp_dir = tempfile.mkdtemp(prefix="hdvapourize_test_")
    print(f"Using temp directory: {temp_dir}")

    try:
        # Step 1: Probe input video
        print_step(1, "Analyzing input video")
        probe_cmd = [
            'ffprobe', '-v', 'error',
            '-select_streams', 'v:0',
            '-show_entries', 'stream=width,height,codec_name,pix_fmt,r_frame_rate',
            '-of', 'default=noprint_wrappers=1',
            input_video
        ]
        result = subprocess.run(probe_cmd, capture_output=True, text=True)
        if result.returncode == 0:
            print(f"  Input properties:\n{result.stdout}")
        else:
            print(f"  Warning: Could not probe video")

        # Step 2: Test VapourSynth script (process just 10 frames)
        print_step(2, "Testing VapourSynth pipeline (10 frames)")

        # Create a minimal test script
        test_vpy = os.path.join(temp_dir, "test.vpy")
        raw_output = os.path.join(temp_dir, "test_output.raw")

        with open(test_vpy, 'w') as f:
            f.write(f'''
import vapoursynth as vs
from vapoursynth import core
import havsfunc as haf

# Load source
try:
    clip = core.ffms2.Source(r"{input_video}", cache=False)
except:
    clip = core.lsmas.LWLibavSource(r"{input_video}")

print(f"Source: {{clip.width}}x{{clip.height}}, {{clip.num_frames}} frames", file=__import__('sys').stderr)

# Convert to YUV422P10 for processing
clip = core.resize.Point(clip, format=vs.YUV422P10)

# Test QTGMC (simplified settings for speed)
processed = haf.QTGMC(clip, Preset="Fast", TFF=True, FPSDivisor=2)
print(f"After QTGMC: {{processed.width}}x{{processed.height}}", file=__import__('sys').stderr)

# Test NNEDI3 (height doubling only for speed)
up = core.nnedi3.nnedi3(processed, field=1, dh=True, nsize=0, nns=1, qual=1)
print(f"After NNEDI3: {{up.width}}x{{up.height}}", file=__import__('sys').stderr)

# Output first 10 frames
up[:10].set_output()
''')

        # Run vspipe
        vspipe_cmd = ['vspipe', '-p', test_vpy, '-']
        result = subprocess.run(vspipe_cmd, capture_output=True, timeout=120)

        if result.returncode == 0:
            print(f"  \033[92mVapourSynth pipeline works!\033[0m")
            # Print stderr which contains our debug output
            for line in result.stderr.decode('utf-8', errors='replace').split('\n'):
                if line.strip():
                    print(f"  {line}")
        else:
            print(f"  \033[91mVapourSynth pipeline failed\033[0m")
            print(f"  Error: {result.stderr.decode('utf-8', errors='replace')[:500]}")
            return False

        # Step 3: Test full output with FFmpeg encoding
        print_step(3, "Testing FFmpeg encoding (10 frames)")

        test_output = os.path.join(temp_dir, "test_output.mov")

        # Pipe vspipe output to ffmpeg
        vspipe_proc = subprocess.Popen(
            ['vspipe', '-c', 'y4m', test_vpy, '-'],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE
        )

        ffmpeg_cmd = [
            'ffmpeg', '-y',
            '-i', 'pipe:0',
            '-c:v', 'prores_ks',
            '-profile:v', '3',
            '-pix_fmt', 'yuv422p10le',
            '-frames:v', '10',
            test_output
        ]

        ffmpeg_proc = subprocess.Popen(
            ffmpeg_cmd,
            stdin=vspipe_proc.stdout,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE
        )

        vspipe_proc.stdout.close()
        ffmpeg_out, ffmpeg_err = ffmpeg_proc.communicate(timeout=120)

        if ffmpeg_proc.returncode == 0 and os.path.exists(test_output):
            size = os.path.getsize(test_output)
            print(f"  \033[92mFFmpeg encoding works!\033[0m")
            print(f"  Output file: {size / 1024:.1f} KB")

            # Verify output
            verify_cmd = ['ffprobe', '-v', 'error', '-select_streams', 'v:0',
                         '-show_entries', 'stream=width,height,codec_name',
                         '-of', 'default=noprint_wrappers=1', test_output]
            verify_result = subprocess.run(verify_cmd, capture_output=True, text=True)
            if verify_result.returncode == 0:
                print(f"  Output properties:\n{verify_result.stdout}")
        else:
            print(f"  \033[91mFFmpeg encoding failed\033[0m")
            print(f"  Error: {ffmpeg_err.decode('utf-8', errors='replace')[:500]}")
            return False

        print("\n" + "=" * 60)
        print(" \033[92mFULL PIPELINE TEST PASSED!\033[0m")
        print("=" * 60)
        print("\nYour platform is ready for HDVapourize development.")
        print(f"Test outputs saved in: {temp_dir}")

        return True

    except Exception as e:
        print(f"\n\033[91mTest failed with error:\033[0m {e}")
        import traceback
        traceback.print_exc()
        return False

    finally:
        # Optionally clean up
        # shutil.rmtree(temp_dir)
        print(f"\nTemp files preserved at: {temp_dir}")
        print("Delete manually when done inspecting.")

def main():
    if len(sys.argv) < 2:
        print("Usage: python test_full_pipeline.py /path/to/test/video.mp4")
        print("\nThis script tests the complete HDVapourize pipeline:")
        print("  1. Load source video (ffms2/lsmas)")
        print("  2. Deinterlace with QTGMC")
        print("  3. Upscale with NNEDI3")
        print("  4. Encode with FFmpeg to ProRes")
        print("\nProvide any video file (interlaced HDV/DV ideal, but any video works)")
        return 1

    input_video = sys.argv[1]

    if test_full_pipeline(input_video):
        return 0
    else:
        return 1

if __name__ == "__main__":
    sys.exit(main())
