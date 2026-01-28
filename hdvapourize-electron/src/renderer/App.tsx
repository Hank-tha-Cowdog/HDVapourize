import { useEffect } from 'react';
import { AppLayout } from './components/layout/AppLayout';
import { usePipelineStore, usePresetsStore } from './stores';

function App() {
  const handlePipelineEvent = usePipelineStore((state) => state.handlePipelineEvent);
  const loadPresets = usePresetsStore((state) => state.loadPresets);

  useEffect(() => {
    // Subscribe to pipeline events from main process
    const unsubscribe = window.electron.pipeline.onEvent(handlePipelineEvent);

    // Load presets on startup
    loadPresets();

    return () => {
      unsubscribe();
    };
  }, [handlePipelineEvent, loadPresets]);

  return <AppLayout />;
}

export default App;
