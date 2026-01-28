# VapourSynth Installation Guide - Ubuntu Linux (x64)

This guide covers installing VapourSynth and all required plugins on Ubuntu (20.04, 22.04, or 24.04).

## Prerequisites

Update your system:
```bash
sudo apt update && sudo apt upgrade -y
```

## Step 1: Install VapourSynth Core

### Option A: From Ubuntu Repositories (may be older version)

```bash
sudo apt install vapoursynth python3-vapoursynth
```

### Option B: From PPA (Recommended - latest version)

```bash
# Add the VapourSynth PPA
sudo add-apt-repository ppa:djcj/vapoursynth
sudo apt update

# Install VapourSynth
sudo apt install vapoursynth vapoursynth-dev python3-vapoursynth
```

### Option C: Build from Source (latest)

```bash
# Install build dependencies
sudo apt install build-essential git python3-dev python3-pip \
    autoconf automake libtool pkg-config cython3 \
    zlib1g-dev libass-dev libfftw3-dev

# Clone and build
git clone https://github.com/vapoursynth/vapoursynth.git
cd vapoursynth
./autogen.sh
./configure
make -j$(nproc)
sudo make install
sudo ldconfig
```

Verify installation:
```bash
vspipe --version
python3 -c "import vapoursynth; print(vapoursynth.__api_version__)"
```

## Step 2: Install FFmpeg

```bash
sudo apt install ffmpeg

# Verify
ffmpeg -version
ffprobe -version
```

## Step 3: Install VapourSynth Plugins

### Using vsrepo (Recommended)

```bash
# Install vsrepo
pip3 install vsrepo

# Install required plugins
vsrepo install ffms2
vsrepo install lsmas
vsrepo install nnedi3
vsrepo install mvtools
```

### Using APT (if available)

```bash
# Check available plugins
apt search vapoursynth-plugin

# Example installations
sudo apt install vapoursynth-ffms2
```

### Building Plugins from Source

#### FFmpegSource2 (ffms2)

```bash
sudo apt install libavcodec-dev libavformat-dev libavutil-dev libswscale-dev

git clone https://github.com/FFMS/ffms2.git
cd ffms2
./autogen.sh
./configure --enable-vapoursynth
make -j$(nproc)
sudo make install
```

#### L-SMASH-Works (lsmas)

```bash
git clone https://github.com/AkarinVS/L-SMASH-Works.git
cd L-SMASH-Works/VapourSynth
meson build
ninja -C build
sudo ninja -C build install
```

#### NNEDI3

```bash
git clone https://github.com/dubhater/vapoursynth-nnedi3.git
cd vapoursynth-nnedi3
meson build
ninja -C build
sudo ninja -C build install
```

#### MVTools

```bash
sudo apt install libfftw3-dev

git clone https://github.com/dubhater/vapoursynth-mvtools.git
cd vapoursynth-mvtools
meson build
ninja -C build
sudo ninja -C build install
```

## Step 4: Install Python Dependencies

```bash
# Create a virtual environment (optional but recommended)
python3 -m venv ~/hdvapourize-venv
source ~/hdvapourize-venv/bin/activate

# Install havsfunc (contains QTGMC)
pip install havsfunc

# Ensure VapourSynth bindings are available
pip install vapoursynth
```

## Step 5: Configure Plugin Path

```bash
# Check where VapourSynth looks for plugins
vspipe --info

# Common plugin locations on Linux:
# - /usr/lib/x86_64-linux-gnu/vapoursynth/
# - /usr/local/lib/vapoursynth/
# - ~/.local/lib/vapoursynth/

# Create user plugin directory if needed
mkdir -p ~/.local/lib/vapoursynth

# Set environment variable (add to ~/.bashrc or ~/.zshrc)
export VAPOURSYNTH_PLUGIN_PATH="/usr/local/lib/vapoursynth:~/.local/lib/vapoursynth"
```

After installing plugins, refresh library cache:
```bash
sudo ldconfig
```

## Step 6: Run the Test

```bash
cd /path/to/HDVapourize/platform-tests
python3 test_vapoursynth.py

# Or test with a real video file:
python3 test_vapoursynth.py --with-video /path/to/test/video.mp4
```

## Troubleshooting

### "vspipe: error while loading shared libraries"

```bash
# Add library path
echo "/usr/local/lib" | sudo tee /etc/ld.so.conf.d/vapoursynth.conf
sudo ldconfig
```

### "No module named 'vapoursynth'"

```bash
# Check Python path
python3 -c "import sys; print(sys.path)"

# Install to user site-packages
pip3 install --user vapoursynth
```

### Plugin not loading

```bash
# Check plugin is in the right location
ls -la /usr/local/lib/vapoursynth/

# Check for missing dependencies
ldd /usr/local/lib/vapoursynth/libnnedi3.so
```

### QTGMC "MVTools not found"

```bash
# Ensure mvtools plugin is installed
vsrepo install mvtools

# Or build from source (see above)
```

### Permission errors

```bash
# Ensure your user can access plugin directories
sudo chmod 755 /usr/local/lib/vapoursynth
```

## Docker Alternative

If you want an isolated environment:

```bash
# Create Dockerfile
cat << 'EOF' > Dockerfile
FROM ubuntu:22.04

RUN apt-get update && apt-get install -y \
    python3 python3-pip python3-venv \
    vapoursynth python3-vapoursynth \
    ffmpeg \
    && rm -rf /var/lib/apt/lists/*

RUN pip3 install havsfunc vsrepo
RUN vsrepo install ffms2 lsmas nnedi3 mvtools

WORKDIR /app
EOF

# Build and run
docker build -t hdvapourize-test .
docker run -it -v $(pwd):/app hdvapourize-test python3 test_vapoursynth.py
```

## Expected Test Output

When all components are working:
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
