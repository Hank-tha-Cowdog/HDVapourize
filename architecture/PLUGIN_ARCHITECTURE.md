# HDVapourize Plugin Architecture

This document describes the plugin management architecture for HDVapourize, designed for flexibility and easy addition of new VapourSynth plugins and libraries.

## Directory Structure

```
hdvapourize/
├── resources/                      # Platform-specific binaries (bundled with app)
│   ├── darwin-arm64/
│   │   ├── bin/                    # vspipe, ffmpeg, ffprobe
│   │   ├── lib/                    # libvapoursynth, liblsmash, etc.
│   │   ├── plugins/                # VapourSynth plugins (.dylib)
│   │   │   ├── core/               # Required plugins
│   │   │   │   ├── libvslsmashsource.dylib
│   │   │   │   ├── libnnedi3.dylib
│   │   │   │   └── libmvtools.dylib
│   │   │   └── optional/           # Optional/future plugins
│   │   └── python/                 # Python scripts & libraries
│   │       ├── havsfunc.py
│   │       ├── mvsfunc.py
│   │       └── adjust.py
│   │
│   └── linux-x64/
│       ├── bin/
│       ├── lib/
│       ├── plugins/
│       │   ├── core/
│       │   └── optional/
│       └── python/
│
├── scripts/                        # VapourSynth processing scripts
│   ├── upscale.vpy
│   ├── rewrap.py
│   └── filters/                    # Future: modular filter scripts
│
└── src/                            # Electron app source
    └── services/
        └── plugins/
            ├── PluginManager.ts    # Plugin discovery & loading
            ├── PluginRegistry.ts   # Plugin metadata & capabilities
            └── types.ts            # Plugin interface definitions
```

## Plugin Registry

Each plugin is registered with metadata describing its capabilities:

```typescript
// src/services/plugins/types.ts

interface VapourSynthPlugin {
  id: string;                    // e.g., "nnedi3", "mvtools"
  name: string;                  // Human-readable name
  version: string;
  category: PluginCategory;
  required: boolean;             // Is this required for core functionality?
  platforms: Platform[];         // ['darwin-arm64', 'linux-x64']

  // File locations (relative to resources/{platform}/)
  library: string;               // e.g., "plugins/core/libnnedi3.so"
  dependencies?: string[];       // Other plugins this depends on

  // Runtime info
  namespace: string;             // VapourSynth namespace, e.g., "nnedi3"
  functions: string[];           // Available functions

  // Optional: Python dependencies
  pythonModules?: string[];      // e.g., ["havsfunc", "mvsfunc"]
}

type PluginCategory =
  | 'source'        // Source loaders (lsmas, ffms2)
  | 'deinterlace'   // Deinterlacing (QTGMC via havsfunc)
  | 'upscale'       // Upscaling (nnedi3, waifu2x, etc.)
  | 'denoise'       // Denoising (bm3d, nlmeans, etc.)
  | 'motion'        // Motion analysis (mvtools)
  | 'utility'       // Utility filters
  | 'format';       // Format conversion

type Platform = 'darwin-arm64' | 'linux-x64' | 'win32-x64';
```

## Plugin Registry File

```json
// resources/plugins.json

{
  "version": "1.0.0",
  "plugins": [
    {
      "id": "lsmas",
      "name": "L-SMASH-Works",
      "version": "r1177",
      "category": "source",
      "required": true,
      "platforms": ["darwin-arm64", "linux-x64"],
      "library": "plugins/core/libvslsmashsource",
      "namespace": "lsmas",
      "functions": ["LWLibavSource", "LibavSMASHSource"]
    },
    {
      "id": "nnedi3",
      "name": "NNEDI3",
      "version": "12",
      "category": "upscale",
      "required": true,
      "platforms": ["darwin-arm64", "linux-x64"],
      "library": "plugins/core/libnnedi3",
      "namespace": "nnedi3",
      "functions": ["nnedi3"],
      "extraFiles": ["share/nnedi3/nnedi3_weights.bin"]
    },
    {
      "id": "mvtools",
      "name": "MVTools",
      "version": "24",
      "category": "motion",
      "required": true,
      "platforms": ["darwin-arm64", "linux-x64"],
      "library": "plugins/core/libmvtools",
      "namespace": "mv",
      "functions": ["Super", "Analyse", "Compensate", "Degrain1", "Degrain2", "Degrain3"]
    }
  ],

  "pythonLibraries": [
    {
      "id": "havsfunc",
      "name": "HAvsFunc",
      "file": "python/havsfunc.py",
      "provides": ["QTGMC"],
      "dependencies": ["mvsfunc", "adjust"]
    },
    {
      "id": "mvsfunc",
      "name": "MVsFunc",
      "file": "python/mvsfunc.py"
    },
    {
      "id": "adjust",
      "name": "Adjust",
      "file": "python/adjust.py"
    }
  ]
}
```

## Plugin Manager

```typescript
// src/services/plugins/PluginManager.ts

import { app } from 'electron';
import path from 'path';
import fs from 'fs';

class PluginManager {
  private resourcesPath: string;
  private platform: string;
  private registry: PluginRegistry;

  constructor() {
    this.platform = this.detectPlatform();
    this.resourcesPath = path.join(
      app.isPackaged ? process.resourcesPath : app.getAppPath(),
      'resources',
      this.platform
    );
    this.registry = this.loadRegistry();
  }

  private detectPlatform(): string {
    const arch = process.arch;
    const platform = process.platform;

    if (platform === 'darwin' && arch === 'arm64') return 'darwin-arm64';
    if (platform === 'linux' && arch === 'x64') return 'linux-x64';
    if (platform === 'win32' && arch === 'x64') return 'win32-x64';

    throw new Error(`Unsupported platform: ${platform}-${arch}`);
  }

  // Get environment variables for spawning vspipe/ffmpeg
  getEnvironment(): NodeJS.ProcessEnv {
    const env = { ...process.env };

    const libPath = path.join(this.resourcesPath, 'lib');
    const pluginPath = path.join(this.resourcesPath, 'plugins', 'core');
    const pythonPath = path.join(this.resourcesPath, 'python');
    const binPath = path.join(this.resourcesPath, 'bin');

    // Platform-specific library path variable
    if (process.platform === 'darwin') {
      env.DYLD_LIBRARY_PATH = `${libPath}:${env.DYLD_LIBRARY_PATH || ''}`;
    } else if (process.platform === 'linux') {
      env.LD_LIBRARY_PATH = `${libPath}:${env.LD_LIBRARY_PATH || ''}`;
    }

    env.VAPOURSYNTH_PLUGIN_PATH = pluginPath;
    env.PYTHONPATH = `${pythonPath}:${env.PYTHONPATH || ''}`;
    env.PATH = `${binPath}:${env.PATH}`;

    return env;
  }

  // Get path to a binary
  getBinaryPath(name: 'vspipe' | 'ffmpeg' | 'ffprobe'): string {
    const ext = process.platform === 'win32' ? '.exe' : '';
    return path.join(this.resourcesPath, 'bin', `${name}${ext}`);
  }

  // Check if all required plugins are available
  async validatePlugins(): Promise<ValidationResult> {
    const results: PluginValidation[] = [];

    for (const plugin of this.registry.plugins) {
      const libPath = this.getPluginLibraryPath(plugin);
      const exists = fs.existsSync(libPath);

      results.push({
        plugin: plugin.id,
        available: exists,
        path: libPath,
        required: plugin.required
      });
    }

    const missingRequired = results.filter(r => r.required && !r.available);

    return {
      valid: missingRequired.length === 0,
      plugins: results,
      missingRequired: missingRequired.map(r => r.plugin)
    };
  }

  // Add a new plugin (for development/testing)
  async installPlugin(pluginPath: string, metadata: Partial<VapourSynthPlugin>): Promise<void> {
    const targetDir = metadata.required
      ? path.join(this.resourcesPath, 'plugins', 'core')
      : path.join(this.resourcesPath, 'plugins', 'optional');

    // Copy plugin file
    const filename = path.basename(pluginPath);
    await fs.promises.copyFile(pluginPath, path.join(targetDir, filename));

    // Update registry
    // ... registry update logic
  }

  private getPluginLibraryPath(plugin: VapourSynthPlugin): string {
    const ext = process.platform === 'darwin' ? '.dylib' : '.so';
    return path.join(this.resourcesPath, `${plugin.library}${ext}`);
  }
}
```

## Adding New Plugins

### Step 1: Build the plugin for target platforms

```bash
# Example: Building a new plugin for Linux x64
cd /path/to/plugin-source
meson setup build
ninja -C build
# Copy libplugin.so to resources/linux-x64/plugins/optional/
```

### Step 2: Register in plugins.json

```json
{
  "id": "newplugin",
  "name": "New Plugin",
  "version": "1.0.0",
  "category": "denoise",
  "required": false,
  "platforms": ["linux-x64"],
  "library": "plugins/optional/libnewplugin",
  "namespace": "newplugin",
  "functions": ["Filter1", "Filter2"]
}
```

### Step 3: Update VapourSynth scripts (if needed)

```python
# scripts/filters/denoise.vpy
# New filter can now be used:
# clip = core.newplugin.Filter1(clip, param=value)
```

## Build Scripts

Create platform-specific build scripts:

```bash
# scripts/build-plugins.sh

#!/bin/bash
PLATFORM=$1  # darwin-arm64 or linux-x64
OUTPUT_DIR="resources/$PLATFORM"

# Build each plugin
build_lsmash_works() {
    git clone --depth 1 https://github.com/HomeOfAviSynthPlusEvolution/L-SMASH-Works.git
    cd L-SMASH-Works/VapourSynth
    meson setup build
    ninja -C build
    cp build/libvslsmashsource.* "$OUTPUT_DIR/plugins/core/"
}

build_nnedi3() {
    git clone --depth 1 https://github.com/dubhater/vapoursynth-nnedi3.git
    cd vapoursynth-nnedi3
    ./autogen.sh && ./configure && make
    cp .libs/libnnedi3.* "$OUTPUT_DIR/plugins/core/"
    mkdir -p "$OUTPUT_DIR/share/nnedi3"
    cp src/nnedi3_weights.bin "$OUTPUT_DIR/share/nnedi3/"
}

build_mvtools() {
    git clone --depth 1 https://github.com/dubhater/vapoursynth-mvtools.git
    cd vapoursynth-mvtools
    meson setup build
    ninja -C build
    cp build/libmvtools.* "$OUTPUT_DIR/plugins/core/"
}

# Run builds
build_lsmash_works
build_nnedi3
build_mvtools
```

## Future Plugin Candidates

| Plugin | Purpose | Priority |
|--------|---------|----------|
| BM3D | High-quality denoising | Medium |
| waifu2x | AI upscaling | Low |
| vs-mlrt | ML/AI inference | Low |
| FFT3DFilter | Temporal denoising | Medium |
| DFTTest | Frequency domain denoising | Medium |
| KNLMeansCL | GPU denoising | Medium |
| EEDI3 | Alternative edge-directed interpolation | Low |

## Testing New Plugins

```typescript
// Quick plugin test
const pm = new PluginManager();
const validation = await pm.validatePlugins();

if (!validation.valid) {
  console.error('Missing plugins:', validation.missingRequired);
}

// Test specific plugin
const env = pm.getEnvironment();
const result = spawn(pm.getBinaryPath('vspipe'), [
  '-c', 'y4m',
  '-a', 'test_plugin=newplugin',
  'scripts/test_plugin.vpy',
  '-'
], { env });
```
