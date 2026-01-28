#!/bin/bash
set -e

# HDVapourize Linux x64 Build Script
# Builds VapourSynth and all required plugins for bundling

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BUILD_DIR="${BUILD_DIR:-/tmp/hdvapourize-build}"
OUTPUT_DIR="${OUTPUT_DIR:-$SCRIPT_DIR/output}"
JOBS="${JOBS:-$(nproc)}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

log_info() { echo -e "${GREEN}[INFO]${NC} $1"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# Create directories
setup_dirs() {
    log_info "Setting up build directories..."
    mkdir -p "$BUILD_DIR"
    mkdir -p "$OUTPUT_DIR"/{bin,lib/vapoursynth,python,share/nnedi3}
}

# Check dependencies
check_deps() {
    log_info "Checking build dependencies..."

    local missing=()

    for cmd in git gcc g++ make autoconf automake libtoolize pkg-config meson ninja yasm nasm python3 cython3; do
        if ! command -v $cmd &> /dev/null; then
            missing+=($cmd)
        fi
    done

    if [ ${#missing[@]} -ne 0 ]; then
        log_error "Missing dependencies: ${missing[*]}"
        log_info "Install with: sudo apt-get install build-essential git autoconf automake libtool pkg-config meson ninja-build yasm nasm python3-dev cython3"
        exit 1
    fi

    log_info "All build dependencies found"
}

# Build VapourSynth
build_vapoursynth() {
    log_info "Building VapourSynth R70..."
    cd "$BUILD_DIR"

    if [ ! -d "vapoursynth" ]; then
        git clone --depth 1 --branch R70 https://github.com/vapoursynth/vapoursynth.git
    fi

    cd vapoursynth
    ./autogen.sh
    ./configure --prefix="$OUTPUT_DIR"
    make -j$JOBS
    make install

    log_info "VapourSynth built successfully"
}

# Build L-SMASH library
build_lsmash_lib() {
    log_info "Building L-SMASH library..."
    cd "$BUILD_DIR"

    if [ ! -d "l-smash" ]; then
        git clone --depth 1 https://github.com/l-smash/l-smash.git
    fi

    cd l-smash
    ./configure --prefix="$OUTPUT_DIR" --enable-shared
    make -j$JOBS
    make install

    log_info "L-SMASH library built successfully"
}

# Build L-SMASH-Works plugin
build_lsmash_works() {
    log_info "Building L-SMASH-Works plugin..."
    cd "$BUILD_DIR"

    if [ ! -d "L-SMASH-Works" ]; then
        git clone --depth 1 https://github.com/HomeOfAviSynthPlusEvolution/L-SMASH-Works.git
    fi

    cd L-SMASH-Works/VapourSynth
    rm -rf build
    PKG_CONFIG_PATH="$OUTPUT_DIR/lib/pkgconfig:$PKG_CONFIG_PATH" meson setup build
    ninja -C build

    cp build/libvslsmashsource.so "$OUTPUT_DIR/lib/vapoursynth/"

    log_info "L-SMASH-Works plugin built successfully"
}

# Build NNEDI3 plugin
build_nnedi3() {
    log_info "Building NNEDI3 plugin..."
    cd "$BUILD_DIR"

    if [ ! -d "vapoursynth-nnedi3" ]; then
        git clone --depth 1 https://github.com/dubhater/vapoursynth-nnedi3.git
    fi

    cd vapoursynth-nnedi3
    ./autogen.sh
    PKG_CONFIG_PATH="$OUTPUT_DIR/lib/pkgconfig:$PKG_CONFIG_PATH" ./configure
    make -j$JOBS

    cp .libs/libnnedi3.so "$OUTPUT_DIR/lib/vapoursynth/"

    # Download weights file
    log_info "Downloading NNEDI3 weights..."
    wget -q -O "$OUTPUT_DIR/share/nnedi3/nnedi3_weights.bin" \
        https://github.com/dubhater/vapoursynth-nnedi3/raw/master/src/nnedi3_weights.bin

    log_info "NNEDI3 plugin built successfully"
}

# Build MVTools plugin
build_mvtools() {
    log_info "Building MVTools plugin..."
    cd "$BUILD_DIR"

    if [ ! -d "vapoursynth-mvtools" ]; then
        git clone --depth 1 https://github.com/dubhater/vapoursynth-mvtools.git
    fi

    cd vapoursynth-mvtools
    rm -rf build
    PKG_CONFIG_PATH="$OUTPUT_DIR/lib/pkgconfig:$PKG_CONFIG_PATH" meson setup build
    ninja -C build

    cp build/libmvtools.so "$OUTPUT_DIR/lib/vapoursynth/"

    log_info "MVTools plugin built successfully"
}

# Build EEDI3 plugin (edge-directed interpolation, required by QTGMC)
build_eedi3() {
    log_info "Building EEDI3 plugin..."
    cd "$BUILD_DIR"

    if [ ! -d "vapoursynth-eedi3" ]; then
        git clone --depth 1 https://github.com/HomeOfVapourSynthEvolution/VapourSynth-EEDI3.git vapoursynth-eedi3
    fi

    cd vapoursynth-eedi3
    rm -rf build
    PKG_CONFIG_PATH="$OUTPUT_DIR/lib/pkgconfig:$PKG_CONFIG_PATH" meson setup build
    ninja -C build

    cp build/libeedi3m.so "$OUTPUT_DIR/lib/vapoursynth/"

    log_info "EEDI3 plugin built successfully"
}

# Build RemoveGrain plugin (required by QTGMC)
build_removegrain() {
    log_info "Building RemoveGrain plugin..."
    cd "$BUILD_DIR"

    if [ ! -d "vs-removegrain" ]; then
        git clone --depth 1 https://github.com/vapoursynth/vs-removegrain.git
    fi

    cd vs-removegrain
    rm -rf build
    PKG_CONFIG_PATH="$OUTPUT_DIR/lib/pkgconfig:$PKG_CONFIG_PATH" meson setup build
    ninja -C build

    cp build/libremovegrain.so "$OUTPUT_DIR/lib/vapoursynth/"

    log_info "RemoveGrain plugin built successfully"
}

# Build fmtconv plugin (color space conversion)
build_fmtconv() {
    log_info "Building fmtconv plugin..."
    cd "$BUILD_DIR"

    if [ ! -d "fmtconv" ]; then
        git clone --depth 1 https://github.com/EleonoreMizo/fmtconv.git
    fi

    cd fmtconv/build/unix
    ./autogen.sh
    PKG_CONFIG_PATH="$OUTPUT_DIR/lib/pkgconfig:$PKG_CONFIG_PATH" ./configure
    make -j$JOBS

    cp .libs/libfmtconv.so "$OUTPUT_DIR/lib/vapoursynth/"

    log_info "fmtconv plugin built successfully"
}

# Build TIVTC plugin (field matching and decimation)
build_tivtc() {
    log_info "Building TIVTC plugin..."
    cd "$BUILD_DIR"

    if [ ! -d "vapoursynth-tivtc" ]; then
        git clone --depth 1 https://github.com/dubhater/vapoursynth-tivtc.git
    fi

    cd vapoursynth-tivtc
    rm -rf build
    PKG_CONFIG_PATH="$OUTPUT_DIR/lib/pkgconfig:$PKG_CONFIG_PATH" meson setup build
    ninja -C build

    cp build/libtivtc.so "$OUTPUT_DIR/lib/vapoursynth/"

    log_info "TIVTC plugin built successfully"
}

# Build miscellaneous filters (SCDetect etc.)
build_miscfilters() {
    log_info "Building miscellaneous filters..."
    cd "$BUILD_DIR"

    if [ ! -d "vapoursynth-miscfilters-obsolete" ]; then
        git clone --depth 1 https://github.com/vapoursynth/vs-miscfilters-obsolete.git vapoursynth-miscfilters-obsolete
    fi

    cd vapoursynth-miscfilters-obsolete
    rm -rf build
    PKG_CONFIG_PATH="$OUTPUT_DIR/lib/pkgconfig:$PKG_CONFIG_PATH" meson setup build
    ninja -C build

    cp build/libmiscfilters.so "$OUTPUT_DIR/lib/vapoursynth/"

    log_info "Miscellaneous filters built successfully"
}

# Download ffmpeg and ffprobe static binaries
download_ffmpeg() {
    log_info "Downloading ffmpeg and ffprobe static binaries..."

    local FFMPEG_URL="https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz"
    local TEMP_DIR="$BUILD_DIR/ffmpeg-download"

    mkdir -p "$TEMP_DIR"
    cd "$TEMP_DIR"

    if [ ! -f "ffmpeg-release-amd64-static.tar.xz" ]; then
        wget -q --show-progress "$FFMPEG_URL" -O ffmpeg-release-amd64-static.tar.xz
    fi

    tar xf ffmpeg-release-amd64-static.tar.xz --strip-components=1

    cp ffmpeg "$OUTPUT_DIR/bin/ffmpeg"
    cp ffprobe "$OUTPUT_DIR/bin/ffprobe"
    chmod +x "$OUTPUT_DIR/bin/ffmpeg" "$OUTPUT_DIR/bin/ffprobe"

    # Verify
    if "$OUTPUT_DIR/bin/ffmpeg" -version | head -1 | grep -q "ffmpeg version"; then
        log_info "ffmpeg: OK ($("$OUTPUT_DIR/bin/ffmpeg" -version | head -1))"
    else
        log_error "ffmpeg download/extraction failed"
        exit 1
    fi

    if "$OUTPUT_DIR/bin/ffprobe" -version | head -1 | grep -q "ffprobe version"; then
        log_info "ffprobe: OK"
    else
        log_error "ffprobe download/extraction failed"
        exit 1
    fi

    log_info "ffmpeg and ffprobe downloaded successfully"
}

# Download Python libraries
download_python_libs() {
    log_info "Downloading Python libraries..."
    cd "$OUTPUT_DIR/python"

    wget -q -O havsfunc.py \
        https://raw.githubusercontent.com/HomeOfVapourSynthEvolution/havsfunc/r33/havsfunc.py

    wget -q -O mvsfunc.py \
        https://raw.githubusercontent.com/HomeOfVapourSynthEvolution/mvsfunc/r10/mvsfunc.py

    wget -q -O adjust.py \
        https://raw.githubusercontent.com/dubhater/vapoursynth-adjust/master/adjust.py

    log_info "Python libraries downloaded successfully"
}

# Verify installation
verify_build() {
    log_info "Verifying build..."

    export LD_LIBRARY_PATH="$OUTPUT_DIR/lib:$LD_LIBRARY_PATH"
    export PYTHONPATH="$OUTPUT_DIR/python:$OUTPUT_DIR/lib/python3.12/site-packages:$PYTHONPATH"
    export VAPOURSYNTH_PLUGIN_PATH="$OUTPUT_DIR/plugins/core"

    # Test vspipe
    if "$OUTPUT_DIR/bin/vspipe" --version | grep -q "VapourSynth"; then
        log_info "vspipe: OK"
    else
        log_error "vspipe: FAILED"
        exit 1
    fi

    # Test ffmpeg
    if "$OUTPUT_DIR/bin/ffmpeg" -version &>/dev/null; then
        log_info "ffmpeg: OK"
    else
        log_warn "ffmpeg: NOT FOUND (run download_ffmpeg separately)"
    fi

    # Test ffprobe
    if "$OUTPUT_DIR/bin/ffprobe" -version &>/dev/null; then
        log_info "ffprobe: OK"
    else
        log_warn "ffprobe: NOT FOUND (run download_ffmpeg separately)"
    fi

    # Test Python bindings
    if python3 -c "import vapoursynth; print(vapoursynth.__api_version__)" 2>/dev/null; then
        log_info "VapourSynth Python: OK"
    else
        log_error "VapourSynth Python: FAILED"
        exit 1
    fi

    # Test plugins
    python3 << 'EOF'
import vapoursynth as vs
core = vs.core

plugins = {
    'lsmas': 'L-SMASH-Works',
    'nnedi3': 'NNEDI3',
    'mv': 'MVTools',
    'fmtc': 'fmtconv',
    'vivtc': 'TIVTC',
    'misc': 'Misc Filters',
}

for namespace, name in plugins.items():
    if hasattr(core, namespace):
        print(f"  {name}: OK")
    else:
        print(f"  {name}: FAILED (optional)")
EOF

    # Test havsfunc
    if python3 -c "import havsfunc; assert hasattr(havsfunc, 'QTGMC')" 2>/dev/null; then
        log_info "havsfunc (QTGMC): OK"
    else
        log_error "havsfunc (QTGMC): FAILED"
        exit 1
    fi

    log_info "All components verified successfully!"
}

# Print final summary
print_summary() {
    echo ""
    echo "=========================================="
    echo "  HDVapourize Linux x64 Build Complete"
    echo "=========================================="
    echo ""
    echo "Output directory: $OUTPUT_DIR"
    echo ""
    echo "Contents:"
    echo "  bin/vspipe"
    echo "  bin/ffmpeg"
    echo "  bin/ffprobe"
    echo "  lib/libvapoursynth*.so"
    echo "  lib/liblsmash.so"
    echo "  lib/vapoursynth/libvslsmashsource.so"
    echo "  lib/vapoursynth/libnnedi3.so"
    echo "  lib/vapoursynth/libmvtools.so"
    echo "  lib/vapoursynth/libfmtconv.so"
    echo "  lib/vapoursynth/libtivtc.so"
    echo "  lib/vapoursynth/libmiscfilters.so"
    echo "  python/havsfunc.py"
    echo "  python/mvsfunc.py"
    echo "  python/adjust.py"
    echo "  share/nnedi3/nnedi3_weights.bin"
    echo ""
    echo "To use in Electron, copy to:"
    echo "  resources/linux-x64/"
    echo ""
}

# Clean build directory
clean() {
    log_info "Cleaning build directory..."
    rm -rf "$BUILD_DIR"
    log_info "Clean complete"
}

# Main
main() {
    case "${1:-all}" in
        all)
            setup_dirs
            check_deps
            build_vapoursynth
            build_lsmash_lib
            build_lsmash_works
            build_nnedi3
            build_mvtools
            build_eedi3
            build_removegrain
            build_fmtconv
            build_tivtc
            build_miscfilters
            download_ffmpeg
            download_python_libs
            verify_build
            print_summary
            ;;
        vapoursynth)
            build_vapoursynth
            ;;
        lsmash)
            build_lsmash_lib
            build_lsmash_works
            ;;
        nnedi3)
            build_nnedi3
            ;;
        mvtools)
            build_mvtools
            ;;
        eedi3)
            build_eedi3
            ;;
        removegrain)
            build_removegrain
            ;;
        fmtconv)
            build_fmtconv
            ;;
        tivtc)
            build_tivtc
            ;;
        miscfilters)
            build_miscfilters
            ;;
        ffmpeg)
            download_ffmpeg
            ;;
        python)
            download_python_libs
            ;;
        verify)
            verify_build
            ;;
        clean)
            clean
            ;;
        *)
            echo "Usage: $0 {all|vapoursynth|lsmash|nnedi3|mvtools|fmtconv|tivtc|miscfilters|ffmpeg|python|verify|clean}"
            exit 1
            ;;
    esac
}

main "$@"
