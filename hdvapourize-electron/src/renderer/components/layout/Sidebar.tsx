import { useQueueStore, usePipelineStore } from '../../stores';

type TabId = 'parameters' | 'queue' | 'preview';

interface SidebarProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  onOpenSettings: () => void;
}

const tabs: { id: TabId; label: string; icon: JSX.Element }[] = [
  {
    id: 'parameters',
    label: 'Parameters',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
        />
      </svg>
    ),
  },
  {
    id: 'queue',
    label: 'Queue',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M4 6h16M4 10h16M4 14h16M4 18h16"
        />
      </svg>
    ),
  },
  {
    id: 'preview',
    label: 'Preview',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
        />
      </svg>
    ),
  },
];

export function Sidebar({ activeTab, onTabChange, onOpenSettings }: SidebarProps) {
  const queueStats = useQueueStore((state) => state.stats);
  const pipelineStatus = usePipelineStore((state) => state.status);

  return (
    <aside className="w-16 bg-hd-bg-secondary border-r border-hd-border flex flex-col items-center py-4">
      {/* Tab buttons */}
      <nav className="flex flex-col gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`
              relative w-12 h-12 flex flex-col items-center justify-center rounded-lg
              transition-colors
              ${
                activeTab === tab.id
                  ? 'bg-hd-accent-primary text-white'
                  : 'text-hd-text-secondary hover:bg-hd-border hover:text-hd-text-primary'
              }
            `}
            title={tab.label}
          >
            {tab.icon}
            <span className="text-[10px] mt-0.5">{tab.label}</span>

            {/* Badge for queue count */}
            {tab.id === 'queue' && queueStats.pendingItems > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-hd-accent-primary text-white text-[10px] font-medium rounded-full flex items-center justify-center">
                {queueStats.pendingItems > 99 ? '99+' : queueStats.pendingItems}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Status indicator */}
      <div className="flex flex-col items-center gap-2 mb-4">
        {pipelineStatus.isRunning && (
          <div className="relative">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
            <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] text-hd-text-muted whitespace-nowrap">
              Processing
            </span>
          </div>
        )}
      </div>

      {/* Settings button */}
      <button
        className="w-12 h-12 flex items-center justify-center text-hd-text-secondary hover:bg-hd-border hover:text-hd-text-primary rounded-lg transition-colors"
        title="Settings"
        onClick={onOpenSettings}
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
      </button>
    </aside>
  );
}
