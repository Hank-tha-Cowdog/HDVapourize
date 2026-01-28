#!/usr/bin/env python3
"""
VapourSynth Platform Compatibility Test
Run this script to verify all required components are working.

Usage:
    python test_vapoursynth.py [--with-video /path/to/test/video.mp4]
"""

import sys
import os
import subprocess
import shutil

def print_header(text):
    print(f"\n{'='*60}")
    print(f" {text}")
    print('='*60)

def print_result(name, success, details=""):
    status = "\033[92mPASS\033[0m" if success else "\033[91mFAIL\033[0m"
    print(f"  [{status}] {name}")
    if details:
        print(f"         {details}")

def check_command(cmd, name):
    """Check if a command-line tool is available."""
    path = shutil.which(cmd)
    if path:
        # Get version if possible
        try:
            result = subprocess.run([cmd, "-version"], capture_output=True, text=True, timeout=5)
            version = result.stdout.split('\n')[0] if result.stdout else "version unknown"
        except:
            version = f"found at {path}"
        print_result(name, True, version)
        return True
    else:
        print_result(name, False, "not found in PATH")
        return False

def check_vapoursynth():
    """Check VapourSynth core installation."""
    try:
        import vapoursynth as vs
        core = vs.core
        version = f"API {vs.__api_version__}"
        print_result("VapourSynth Core", True, version)
        return True, core
    except ImportError as e:
        print_result("VapourSynth Core", False, str(e))
        return False, None

def check_plugin(core, plugin_namespace, plugin_name, test_func=None):
    """Check if a VapourSynth plugin is available."""
    try:
        plugin = getattr(core, plugin_namespace, None)
        if plugin is None:
            print_result(plugin_name, False, f"namespace '{plugin_namespace}' not found")
            return False

        # Try to access plugin functions
        funcs = dir(plugin)
        func_count = len([f for f in funcs if not f.startswith('_')])
        print_result(plugin_name, True, f"{func_count} functions available")
        return True
    except Exception as e:
        print_result(plugin_name, False, str(e))
        return False

def check_havsfunc():
    """Check havsfunc (contains QTGMC) installation."""
    try:
        import havsfunc as haf
        # Check for QTGMC specifically
        if hasattr(haf, 'QTGMC'):
            print_result("havsfunc (QTGMC)", True, "QTGMC function available")
            return True
        else:
            print_result("havsfunc (QTGMC)", False, "havsfunc loaded but QTGMC not found")
            return False
    except ImportError as e:
        print_result("havsfunc (QTGMC)", False, str(e))
        return False

def test_basic_pipeline(core, video_path=None):
    """Test a basic VapourSynth pipeline."""
    import vapoursynth as vs
    print_header("Basic Pipeline Test")

    if video_path and os.path.exists(video_path):
        # Test with real video
        try:
            # Try lsmas first, then ffms2
            try:
                clip = core.lsmas.LWLibavSource(video_path)
                print_result("Load video (lsmas)", True, f"{clip.width}x{clip.height}, {clip.num_frames} frames")
            except:
                clip = core.ffms2.Source(video_path, cache=False)
                print_result("Load video (ffms2)", True, f"{clip.width}x{clip.height}, {clip.num_frames} frames")

            # Test resize
            resized = core.resize.Bilinear(clip, width=640, height=360)
            print_result("Resize filter", True, f"{resized.width}x{resized.height}")

            # Test getting a frame
            frame = resized.get_frame(0)
            print_result("Get frame", True, f"frame 0 retrieved")

            return True
        except Exception as e:
            print_result("Pipeline test", False, str(e))
            return False
    else:
        # Test with blank clip
        try:
            clip = core.std.BlankClip(width=1920, height=1080, length=100, format=vs.YUV420P8)
            print_result("Create blank clip", True, f"{clip.width}x{clip.height}")

            # Test basic operations
            resized = core.resize.Bilinear(clip, width=640, height=360)
            print_result("Resize filter", True, f"{resized.width}x{resized.height}")

            return True
        except Exception as e:
            print_result("Pipeline test", False, str(e))
            return False

def test_nnedi3(core):
    """Test NNEDI3 upscaling."""
    print_header("NNEDI3 Upscaling Test")

    try:
        import vapoursynth as vs
        # Create a test clip
        clip = core.std.BlankClip(width=960, height=540, length=10, format=vs.YUV420P8)

        # Test NNEDI3 doubling
        up = core.nnedi3.nnedi3(clip, field=1, dh=True, nsize=4, nns=3, qual=2)
        print_result("NNEDI3 height double", True, f"{clip.height} -> {up.height}")

        return True
    except Exception as e:
        print_result("NNEDI3 test", False, str(e))
        return False

def get_platform_info():
    """Get platform information."""
    import platform

    print_header("Platform Information")
    print(f"  OS: {platform.system()} {platform.release()}")
    print(f"  Architecture: {platform.machine()}")
    print(f"  Python: {platform.python_version()}")

    # Check for Apple Silicon
    if platform.system() == "Darwin" and platform.machine() == "arm64":
        print(f"  Note: Running on Apple Silicon (ARM64)")

    return platform.system(), platform.machine()

def main():
    video_path = None
    if len(sys.argv) > 2 and sys.argv[1] == "--with-video":
        video_path = sys.argv[2]
        print(f"Will test with video: {video_path}")

    results = {}

    # Platform info
    os_name, arch = get_platform_info()

    # Check command-line tools
    print_header("Command-Line Tools")
    results['ffmpeg'] = check_command('ffmpeg', 'FFmpeg')
    results['ffprobe'] = check_command('ffprobe', 'FFprobe')
    results['vspipe'] = check_command('vspipe', 'VSPipe')

    # Check VapourSynth
    print_header("VapourSynth Core & Plugins")
    vs_ok, core = check_vapoursynth()
    results['vapoursynth'] = vs_ok

    if core:
        results['ffms2'] = check_plugin(core, 'ffms2', 'FFmpegSource2 (ffms2)')
        results['lsmas'] = check_plugin(core, 'lsmas', 'LSMASHSource (lsmas)')
        results['nnedi3'] = check_plugin(core, 'nnedi3', 'NNEDI3')
        results['mv'] = check_plugin(core, 'mv', 'MVTools')
        results['std'] = check_plugin(core, 'std', 'Standard filters (std)')
        results['resize'] = check_plugin(core, 'resize', 'Resize filters')

    # Check Python libraries
    print_header("Python Libraries")
    results['havsfunc'] = check_havsfunc()

    # Pipeline tests
    if core:
        import vapoursynth as vs
        results['pipeline'] = test_basic_pipeline(core, video_path)
        if results.get('nnedi3'):
            results['nnedi3_test'] = test_nnedi3(core)

    # Summary
    print_header("Summary")

    # Source loader: ffms2 OR lsmas is required (not both)
    has_source_loader = results.get('ffms2', False) or results.get('lsmas', False)
    results['source_loader'] = has_source_loader

    critical = ['vapoursynth', 'ffmpeg', 'ffprobe', 'vspipe', 'source_loader', 'nnedi3', 'mv', 'havsfunc']

    critical_pass = sum(1 for k in critical if results.get(k, False))
    critical_total = len(critical)

    print(f"\n  Critical components: {critical_pass}/{critical_total} passed")

    if has_source_loader:
        loader = "ffms2" if results.get('ffms2') else "lsmas"
        print(f"  Source loader: {loader}")

    if critical_pass == critical_total:
        print("\n  \033[92mAll critical components are working!\033[0m")
        print("  Your platform is ready for HDVapourize development.")
        return 0
    else:
        missing = [k for k in critical if not results.get(k, False)]
        print(f"\n  \033[91mMissing critical components: {', '.join(missing)}\033[0m")
        print("  Please install the missing components before proceeding.")
        return 1

if __name__ == "__main__":
    sys.exit(main())
