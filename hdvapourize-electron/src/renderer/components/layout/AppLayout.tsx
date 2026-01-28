import { useState } from 'react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { FileSelector } from '../file-selector/FileSelector';
import { ParameterPanel } from '../parameters/ParameterPanel';
import { ProgressView } from '../progress/ProgressView';
import { LogViewer } from '../log/LogViewer';
import { QueuePanel } from '../queue/QueuePanel';
import { PreviewPanel } from '../preview/PreviewPanel';
import { PresetDialog } from '../presets/PresetDialog';
import { SettingsDialog } from '../settings/SettingsDialog';

type TabId = 'parameters' | 'queue' | 'preview';

export function AppLayout() {
  const [activeTab, setActiveTab] = useState<TabId>('parameters');
  const [isPresetDialogOpen, setPresetDialogOpen] = useState(false);
  const [isSettingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="flex flex-col h-screen bg-hd-bg-primary text-hd-text-primary">
      {/* Header */}
      <Header onOpenPresetDialog={() => setPresetDialogOpen(true)} />

      {/* Main content area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <Sidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        {/* Main panel */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {/* File selector */}
          <FileSelector />

          {/* Tab content */}
          <div className="flex-1 overflow-hidden">
            {activeTab === 'parameters' && (
              <div className="h-full overflow-y-auto p-4">
                <ParameterPanel />
              </div>
            )}
            {activeTab === 'queue' && (
              <div className="h-full overflow-y-auto p-4">
                <QueuePanel />
              </div>
            )}
            {activeTab === 'preview' && (
              <div className="h-full overflow-y-auto p-4">
                <PreviewPanel />
              </div>
            )}
          </div>

          {/* Progress and controls */}
          <ProgressView />

          {/* Log viewer */}
          <LogViewer />
        </main>
      </div>

      {/* Dialogs */}
      <PresetDialog isOpen={isPresetDialogOpen} onClose={() => setPresetDialogOpen(false)} />
      <SettingsDialog isOpen={isSettingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
