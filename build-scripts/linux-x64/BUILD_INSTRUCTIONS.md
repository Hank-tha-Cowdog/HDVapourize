# HDVapourize Linux x64 Build Instructions

This document describes how to build VapourSynth and all required plugins for bundling with the HDVapourize Electron app on Ubuntu Linux (22.04/24.04).

## Prerequisites

```bash
sudo apt-get update
sudo apt-get install -y \
    build-essential \
    git \
    python3-dev \
    python3-pip \
    autoconf \
    automake \
    libtool \
    pkg-config \
    cython3 \
    meson \
    ninja-build \
    yasm \
    nasm \
    zlib1g-dev \
    libass-dev \
    libzimg-dev \
    libfftw3-dev \
    libxxhash-dev \
    libavcodec-dev \
    libavformat-dev \
    libavutil-dev \
    libswscale-dev \
    libswresample-dev \
    ffmpeg
```

## Build Directory Structure

```bash
mkdir -p /tmp/hdvapourize-build
cd /tmp/hdvapourize-build

# Output directory
mkdir -p output/{bin,lib,plugins/core,plugins/optional,python,share/nnedi3}
```

## 1. Build VapourSynth Core

```bash
cd /tmp/hdvapourize-build

git clone --depth 1 --branch R70 https://github.com/vapoursynth/vapoursynth.git
cd vapoursynth

./autogen.sh
./configure --prefix=/tmp/hdvapourize-build/output
make -j$(nproc)
make install

# Verify
/tmp/hdvapourize-build/output/bin/vspipe --version
```

**Expected output:**
```
VapourSynth Video Processing Library
Copyright (c) 2012-2024 Fredrik Mellbin
Core R70
API R4.1
```

## 2. Build L-SMASH Library (dependency for L-SMASH-Works)

```bash
cd /tmp/hdvapourize-build

git clone --depth 1 https://github.com/l-smash/l-smash.git
cd l-smash

./configure --prefix=/tmp/hdvapourize-build/output --enable-shared
make -j$(nproc)
make install
```

## 3. Build L-SMASH-Works (Source Loader Plugin)

```bash
cd /tmp/hdvapourize-build

git clone --depth 1 https://github.com/HomeOfAviSynthPlusEvolution/L-SMASH-Works.git
cd L-SMASH-Works/VapourSynth

PKG_CONFIG_PATH=/tmp/hdvapourize-build/output/lib/pkgconfig:$PKG_CONFIG_PATH \
    meson setup build
ninja -C build

# Install
cp build/libvslsmashsource.so /tmp/hdvapourize-build/output/plugins/core/
```

## 4. Build NNEDI3 (Upscaling Plugin)

```bash
cd /tmp/hdvapourize-build

git clone --depth 1 https://github.com/dubhater/vapoursynth-nnedi3.git
cd vapoursynth-nnedi3

./autogen.sh
PKG_CONFIG_PATH=/tmp/hdvapourize-build/output/lib/pkgconfig:$PKG_CONFIG_PATH \
    ./configure
make -j$(nproc)

# Install plugin
cp .libs/libnnedi3.so /tmp/hdvapourize-build/output/plugins/core/

# Install weights file (REQUIRED)
wget -O /tmp/hdvapourize-build/output/share/nnedi3/nnedi3_weights.bin \
    https://github.com/dubhater/vapoursynth-nnedi3/raw/master/src/nnedi3_weights.bin
```

## 5. Build MVTools (Motion Analysis Plugin)

```bash
cd /tmp/hdvapourize-build

git clone --depth 1 https://github.com/dubhater/vapoursynth-mvtools.git
cd vapoursynth-mvtools

PKG_CONFIG_PATH=/tmp/hdvapourize-build/output/lib/pkgconfig:$PKG_CONFIG_PATH \
    meson setup build
ninja -C build

# Install
cp build/libmvtools.so /tmp/hdvapourize-build/output/plugins/core/
```

## 6. Install Python Libraries

```bash
cd /tmp/hdvapourize-build/output/python

# havsfunc (classic version with QTGMC)
wget -O havsfunc.py \
    https://raw.githubusercontent.com/HomeOfVapourSynthEvolution/havsfunc/r33/havsfunc.py

# mvsfunc (required by havsfunc)
wget -O mvsfunc.py \
    https://raw.githubusercontent.com/HomeOfVapourSynthEvolution/mvsfunc/r10/mvsfunc.py

# adjust (required by havsfunc)
wget -O adjust.py \
    https://raw.githubusercontent.com/dubhater/vapoursynth-adjust/master/adjust.py
```

## 7. Verify Installation

Create a test script:

```bash
cat > /tmp/test_vs.py << 'EOF'
import sys
sys.path.insert(0, '/tmp/hdvapourize-build/output/python')

import vapoursynth as vs
core = vs.core
core.std.LoadPlugin('/tmp/hdvapourize-build/output/plugins/core/libvslsmashsource.so')
core.std.LoadPlugin('/tmp/hdvapourize-build/output/plugins/core/libnnedi3.so')
core.std.LoadPlugin('/tmp/hdvapourize-build/output/plugins/core/libmvtools.so')

print(f"VapourSynth API: {vs.__api_version__}")
print(f"lsmas functions: {len([f for f in dir(core.lsmas) if not f.startswith('_')])}")
print(f"nnedi3 functions: {len([f for f in dir(core.nnedi3) if not f.startswith('_')])}")
print(f"mv functions: {len([f for f in dir(core.mv) if not f.startswith('_')])}")

import havsfunc
print(f"QTGMC available: {'QTGMC' in dir(havsfunc)}")

print("\nAll plugins loaded successfully!")
EOF

# Run test
export LD_LIBRARY_PATH=/tmp/hdvapourize-build/output/lib:$LD_LIBRARY_PATH
export PYTHONPATH=/tmp/hdvapourize-build/output/lib/python3.12/site-packages:$PYTHONPATH
python3 /tmp/test_vs.py
```

**Expected output:**
```
VapourSynth API: R4.1
lsmas functions: 2
nnedi3 functions: 1
mv functions: 22
QTGMC available: True

All plugins loaded successfully!
```

## Final Output Structure

```
output/
├── bin/
│   └── vspipe
├── lib/
│   ├── libvapoursynth.so -> libvapoursynth.so.0
│   ├── libvapoursynth.so.0
│   ├── libvapoursynth-script.so -> libvapoursynth-script.so.0
│   ├── libvapoursynth-script.so.0
│   ├── liblsmash.so -> liblsmash.so.2
│   ├── liblsmash.so.2
│   └── python3.12/
│       └── site-packages/
│           └── vapoursynth.so
├── plugins/
│   ├── core/
│   │   ├── libvslsmashsource.so
│   │   ├── libnnedi3.so
│   │   └── libmvtools.so
│   └── optional/
├── python/
│   ├── havsfunc.py
│   ├── mvsfunc.py
│   └── adjust.py
└── share/
    └── nnedi3/
        └── nnedi3_weights.bin
```

## Bundling for Electron

Copy the output directory to your Electron app:

```bash
cp -r /tmp/hdvapourize-build/output/* \
    /path/to/hdvapourize/resources/linux-x64/
```

## Environment Variables for Runtime

When spawning vspipe from Electron, set these environment variables:

```javascript
const env = {
  ...process.env,
  LD_LIBRARY_PATH: `${resourcesPath}/lib:${process.env.LD_LIBRARY_PATH || ''}`,
  VAPOURSYNTH_PLUGIN_PATH: `${resourcesPath}/plugins/core`,
  PYTHONPATH: `${resourcesPath}/python:${resourcesPath}/lib/python3.12/site-packages`,
  PATH: `${resourcesPath}/bin:${process.env.PATH}`
};
```

## Troubleshooting

### "Failed to initialize VSScript"
- Ensure `LD_LIBRARY_PATH` includes the lib directory
- Ensure `PYTHONPATH` includes the vapoursynth.so location

### "nnedi3: Couldn't open file 'nnedi3_weights.bin'"
- Copy `nnedi3_weights.bin` to `share/nnedi3/` directory
- Or set `NNEDI3_WEIGHTS_PATH` environment variable

### Plugin not found
- Check `VAPOURSYNTH_PLUGIN_PATH` is set correctly
- Verify the .so file has execute permissions: `chmod +x *.so`

### Missing shared library
```bash
# Check what libraries a plugin needs
ldd /path/to/plugin.so

# Common missing libraries and their packages:
# libfftw3f.so.3 -> libfftw3-3
# libxxhash.so.0 -> libxxhash0
```
