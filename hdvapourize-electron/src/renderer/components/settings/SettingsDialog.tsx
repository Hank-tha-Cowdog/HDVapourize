import { useState, useEffect } from 'react';

interface SettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

interface AppPaths {
  app: string;
  userData: string;
  resources: string;
  scripts: string;
  presets: string;
  logs: string;
}

interface DependencyStatus {
  vspipe: { available: boolean; version?: string; path?: string };
  ffmpeg: { available: boolean; version?: string; path?: string };
  ffprobe: { available: boolean; version?: string; path?: string };
  vapoursynth: { available: boolean; version?: string };
  plugins: { lsmas: boolean; nnedi3: boolean; mvtools: boolean };
  pythonLibs: { havsfunc: boolean; mvsfunc: boolean; adjust: boolean };
}

export function SettingsDialog({ isOpen, onClose }: SettingsDialogProps) {
  const [activeSection, setActiveSection] = useState<'general' | 'paths' | 'dependencies'>('general');
  const [appPaths, setAppPaths] = useState<AppPaths | null>(null);
  const [dependencies, setDependencies] = useState<DependencyStatus | null>(null);
  const [appVersion, setAppVersion] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    // Load app info
    window.electron.app.getVersion().then((res) => setAppVersion(res.version));
    window.electron.app.getPaths().then(setAppPaths);
    window.electron.app.checkDependencies().then(setDependencies);
  }, [isOpen]);

  if (!isOpen) return null;

  const sections: { id: typeof activeSection; label: string }[] = [
    { id: 'general', label: 'General' },
    { id: 'paths', label: 'Paths' },
    { id: 'dependencies', label: 'Dependencies' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div
        className="bg-hd-bg-secondary border border-hd-border rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-hd-border">
          <h2 className="text-lg font-semibold">Settings</h2>
          <button
            onClick={onClose}
            className="p-1 text-hd-text-muted hover:text-hd-text-primary rounded"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar nav */}
          <nav className="w-40 bg-hd-bg-primary border-r border-hd-border p-2 space-y-1">
            {sections.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`
                  w-full px-3 py-2 text-sm text-left rounded-lg transition-colors
                  ${activeSection === section.id
                    ? 'bg-hd-accent-primary text-white'
                    : 'text-hd-text-secondary hover:bg-hd-border hover:text-hd-text-primary'}
                `}
              >
                {section.label}
              </button>
            ))}
          </nav>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {activeSection === 'general' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-semibold text-hd-text-secondary mb-3">Application</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-hd-text-muted">Version</span>
                      <span className="font-mono">{appVersion || '...'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-hd-text-muted">Platform</span>
                      <span className="font-mono">Linux x64</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-hd-text-secondary mb-3">About</h3>
                  <p className="text-sm text-hd-text-muted">
                    HDVapourize is a professional video deinterlacing and upscaling application
                    powered by VapourSynth, QTGMC, and NNEDI3.
                  </p>
                </div>
              </div>
            )}

            {activeSection === 'paths' && (
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-hd-text-secondary mb-3">Application Paths</h3>
                {appPaths ? (
                  <div className="space-y-3">
                    {Object.entries(appPaths).map(([key, value]) => (
                      <div key={key} className="space-y-1">
                        <label className="text-xs font-medium text-hd-text-muted uppercase tracking-wide">
                          {key}
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={value}
                            readOnly
                            className="input-field flex-1 font-mono text-xs"
                          />
                          <button
                            onClick={() => navigator.clipboard.writeText(value)}
                            className="p-2 text-hd-text-muted hover:text-hd-text-primary hover:bg-hd-bg-tertiary rounded"
                            title="Copy path"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-hd-text-muted">Loading paths...</p>
                )}
              </div>
            )}

            {activeSection === 'dependencies' && (
              <div className="space-y-6">
                <h3 className="text-sm font-semibold text-hd-text-secondary mb-3">Dependency Status</h3>

                {dependencies ? (
                  <>
                    {/* Core binaries */}
                    <div>
                      <h4 className="text-xs font-semibold text-hd-text-muted uppercase tracking-wide mb-2">Core Binaries</h4>
                      <div className="space-y-2">
                        {(['vspipe', 'ffmpeg', 'ffprobe'] as const).map((bin) => (
                          <div key={bin} className="flex items-center justify-between p-2 bg-hd-bg-primary rounded">
                            <span className="text-sm font-mono">{bin}</span>
                            <span className={`text-xs font-medium ${dependencies[bin].available ? 'text-green-400' : 'text-red-400'}`}>
                              {dependencies[bin].available ? 'Available' : 'Not Found'}
                            </span>
                          </div>
                        ))}
                        <div className="flex items-center justify-between p-2 bg-hd-bg-primary rounded">
                          <span className="text-sm font-mono">VapourSynth</span>
                          <span className={`text-xs font-medium ${dependencies.vapoursynth.available ? 'text-green-400' : 'text-red-400'}`}>
                            {dependencies.vapoursynth.available ? 'Available' : 'Not Found'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* VS Plugins */}
                    <div>
                      <h4 className="text-xs font-semibold text-hd-text-muted uppercase tracking-wide mb-2">VapourSynth Plugins</h4>
                      <div className="space-y-2">
                        {Object.entries(dependencies.plugins).map(([name, available]) => (
                          <div key={name} className="flex items-center justify-between p-2 bg-hd-bg-primary rounded">
                            <span className="text-sm font-mono">{name}</span>
                            <span className={`text-xs font-medium ${available ? 'text-green-400' : 'text-red-400'}`}>
                              {available ? 'Installed' : 'Missing'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Python Libraries */}
                    <div>
                      <h4 className="text-xs font-semibold text-hd-text-muted uppercase tracking-wide mb-2">Python Libraries</h4>
                      <div className="space-y-2">
                        {Object.entries(dependencies.pythonLibs).map(([name, available]) => (
                          <div key={name} className="flex items-center justify-between p-2 bg-hd-bg-primary rounded">
                            <span className="text-sm font-mono">{name}</span>
                            <span className={`text-xs font-medium ${available ? 'text-green-400' : 'text-red-400'}`}>
                              {available ? 'Available' : 'Missing'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Refresh button */}
                    <button
                      onClick={() => window.electron.app.checkDependencies().then(setDependencies)}
                      className="btn-secondary text-sm"
                    >
                      Refresh Status
                    </button>
                  </>
                ) : (
                  <p className="text-sm text-hd-text-muted">Checking dependencies...</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
