import { useCallback } from 'react';
import { useParametersStore, usePipelineStore } from '../../stores';

export function FileSelector() {
  const {
    parameters,
    setInputPath,
    setOutputPath,
    setBatchMode,
    setRecursive,
    setSkipExisting,
    setTestMode,
    setTestFrames,
  } = useParametersStore();

  const { status } = usePipelineStore();
  const isProcessing = status.isRunning;

  const io = parameters.io;

  const handleSelectInput = useCallback(async () => {
    if (io.batchMode) {
      const result = await window.electron.fs.selectDirectory({
        title: 'Select Input Directory',
        defaultPath: io.inputPath || undefined,
      });
      if (!result.cancelled && result.dirPath) {
        setInputPath(result.dirPath);
      }
    } else {
      const result = await window.electron.fs.selectFile({
        title: 'Select Input Video',
        defaultPath: io.inputPath || undefined,
      });
      if (!result.cancelled && result.filePath) {
        setInputPath(result.filePath);
      }
    }
  }, [io.batchMode, io.inputPath, setInputPath]);

  const handleSelectOutput = useCallback(async () => {
    const result = await window.electron.fs.selectDirectory({
      title: 'Select Output Directory',
      defaultPath: io.outputPath || undefined,
    });
    if (!result.cancelled && result.dirPath) {
      setOutputPath(result.dirPath);
    }
  }, [io.outputPath, setOutputPath]);

  return (
    <div className="p-4 border-b border-hd-border bg-hd-bg-secondary">
      {/* Mode toggle */}
      <div className="flex items-center gap-4 mb-4">
        <span className="text-sm text-hd-text-secondary">Mode:</span>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            name="mode"
            checked={!io.batchMode}
            onChange={() => setBatchMode(false)}
            disabled={isProcessing}
            className="checkbox"
          />
          <span className="text-sm">Single File</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            name="mode"
            checked={io.batchMode}
            onChange={() => setBatchMode(true)}
            disabled={isProcessing}
            className="checkbox"
          />
          <span className="text-sm">Batch Mode</span>
        </label>
      </div>

      {/* Input/Output paths */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        {/* Input */}
        <div>
          <label className="block text-sm text-hd-text-secondary mb-1">
            {io.batchMode ? 'Input Directory' : 'Input File'}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={io.inputPath}
              onChange={(e) => setInputPath(e.target.value)}
              placeholder={io.batchMode ? 'Select input directory...' : 'Select input file...'}
              disabled={isProcessing}
              className="input-field flex-1"
            />
            <button
              onClick={handleSelectInput}
              disabled={isProcessing}
              className="btn-secondary"
            >
              Browse
            </button>
          </div>
        </div>

        {/* Output */}
        <div>
          <label className="block text-sm text-hd-text-secondary mb-1">Output Directory</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={io.outputPath}
              onChange={(e) => setOutputPath(e.target.value)}
              placeholder="Select output directory..."
              disabled={isProcessing}
              className="input-field flex-1"
            />
            <button
              onClick={handleSelectOutput}
              disabled={isProcessing}
              className="btn-secondary"
            >
              Browse
            </button>
          </div>
        </div>
      </div>

      {/* Batch options */}
      {io.batchMode && (
        <div className="flex items-center gap-6 mb-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={io.recursive}
              onChange={(e) => setRecursive(e.target.checked)}
              disabled={isProcessing}
              className="checkbox"
            />
            <span className="text-sm">Recursive (include subdirectories)</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={io.skipExisting}
              onChange={(e) => setSkipExisting(e.target.checked)}
              disabled={isProcessing}
              className="checkbox"
            />
            <span className="text-sm">Skip existing files</span>
          </label>
        </div>
      )}

      {/* Test mode */}
      <div className="flex items-center gap-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={io.testMode}
            onChange={(e) => setTestMode(e.target.checked)}
            disabled={isProcessing}
            className="checkbox"
          />
          <span className="text-sm">Test Mode</span>
        </label>
        {io.testMode && (
          <div className="flex items-center gap-2">
            <label className="text-sm text-hd-text-secondary">Frames:</label>
            <input
              type="number"
              value={io.testFrames}
              onChange={(e) => setTestFrames(parseInt(e.target.value) || 200)}
              min={10}
              max={10000}
              disabled={isProcessing}
              className="input-field w-24"
            />
          </div>
        )}
      </div>
    </div>
  );
}
