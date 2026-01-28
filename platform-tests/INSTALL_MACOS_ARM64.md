# VapourSynth Installation Guide - macOS Apple Silicon (ARM64)

This guide covers installing VapourSynth and all required plugins on macOS with Apple Silicon (M1/M2/M3/M4).

## Prerequisites

1. **Homebrew** - Install from https://brew.sh if not already installed:
   ```bash
   /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
   ```

2. **Python 3.11+** (Homebrew version recommended):
   ```bash
   brew install python@3.11
   ```

## Step 1: Install VapourSynth Core

```bash
# Install VapourSynth via Homebrew
brew install vapoursynth

# Verify installation
vspipe --version
```

## Step 2: Install FFmpeg

```bash
brew install ffmpeg

# Verify
ffmpeg -version
ffprobe -version
```

## Step 3: Install VapourSynth Plugins

### Option A: Using vsrepo (Recommended)

VapourSynth has a package manager called `vsrepo`:

```bash
# Install vsrepo
pip3 install vsrepo

# Install required plugins
vsrepo install ffms2
vsrepo install lsmas
vsrepo install nnedi3
vsrepo install mvtools
```

### Option B: Manual Installation via Homebrew

Some plugins may be available via Homebrew:

```bash
# Check what's available
brew search vapoursynth
```

### Option C: Build from Source

If plugins aren't available pre-built for ARM64, you may need to compile:

```bash
# Example: Building NNEDI3
git clone https://github.com/dubhater/vapoursynth-nnedi3.git
cd vapoursynth-nnedi3
meson build
ninja -C build
# Copy the resulting .dylib to your VapourSynth plugins folder
```

## Step 4: Install Python Dependencies

```bash
# Create a virtual environment (optional but recommended)
python3.11 -m venv ~/hdvapourize-venv
source ~/hdvapourize-venv/bin/activate

# Install havsfunc (contains QTGMC)
pip install havsfunc

# Install VapourSynth Python bindings if not already
pip install vapoursynth
```

## Step 5: Configure Plugin Path

VapourSynth needs to know where plugins are located:

```bash
# Check current plugin path
vspipe --info

# Common plugin locations on macOS:
# - /opt/homebrew/lib/vapoursynth/
# - ~/.local/lib/vapoursynth/

# Set environment variable if needed (add to ~/.zshrc)
export VAPOURSYNTH_PLUGIN_PATH="/opt/homebrew/lib/vapoursynth"
```

## Step 6: Run the Test

```bash
cd /path/to/HDVapourize/platform-tests
python test_vapoursynth.py

# Or test with a real video file:
python test_vapoursynth.py --with-video /path/to/test/video.mp4
```

## Troubleshooting

### "No module named 'vapoursynth'"
```bash
# Ensure you're using the right Python
which python3
pip3 install vapoursynth
```

### Plugin not found
```bash
# List installed plugins
vspipe --info

# Check if plugin file exists
ls -la /opt/homebrew/lib/vapoursynth/
```

### QTGMC errors about missing dependencies
QTGMC requires MVTools and NNEDI3. Ensure both are installed:
```bash
vsrepo install mvtools
vsrepo install nnedi3
```

### ARM64 compatibility issues
Some plugins may not have ARM64 builds. Check:
- https://github.com/vapoursynth/vapoursynth/issues
- Plugin-specific GitHub repositories

If a plugin lacks ARM64 support, you may need to:
1. Build from source
2. Request ARM64 support from the maintainer
3. Use Rosetta 2 (x86 emulation) as a fallback

## Rosetta 2 Fallback (x86 Emulation)

If ARM64 builds aren't available:

```bash
# Install Rosetta 2
softwareupdate --install-rosetta

# Run terminal in x86 mode
arch -x86_64 /bin/zsh

# Install x86 Homebrew (installs to /usr/local)
arch -x86_64 /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install x86 versions
arch -x86_64 /usr/local/bin/brew install vapoursynth ffmpeg
```

Note: Rosetta 2 has significant performance overhead. Native ARM64 builds are strongly preferred.

## Expected Test Output

When all components are working, you should see:
```
============================================================
 VapourSynth Core & Plugins
============================================================
  [PASS] VapourSynth Core - API 4.x
  [PASS] FFmpegSource2 (ffms2) - X functions available
  [PASS] LSMASHSource (lsmas) - X functions available
  [PASS] NNEDI3 - X functions available
  [PASS] MVTools - X functions available
...
  Critical components: 8/8 passed

  All critical components are working!
```
