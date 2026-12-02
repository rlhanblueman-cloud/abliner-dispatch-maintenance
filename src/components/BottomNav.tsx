import React from 'react';
import { Activity, ClipboardList, RefreshCw, Send, Wrench } from 'lucide-react';
import { AppTab } from '../types';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  pendingCount: number;
  unresolvedTroublesCount: number;
}

const NAV_ITEMS: {
  id: AppTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'dispatch', label: 'Dispatch', icon: Send },
  { id: 'arrival', label: 'Arrival', icon: Wrench },
  { id: 'logs', label: 'Logs', icon: ClipboardList },
  { id: 'monitoring', label: 'Monitor', icon: Activity },
  { id: 'sync', label: 'Sync', icon: RefreshCw },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  pendingCount,
  unresolvedTroublesCount,
}) => {
  return (
    <nav
      aria-label="Primary Terminal Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#1E3A5F] bg-[#0A192F]/95 backdrop-blur-md pb-safe"
    >
      <div className="mx-auto grid h-16 max-w-5xl grid-cols-5 items-center">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const badgeCount =
            item.id === 'sync'
              ? pendingCount
              : item.id === 'arrival'
                ? unresolvedTroublesCount
                : 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative flex h-full min-h-[48px] flex-col items-center justify-center gap-1 px-1 transition-colors active:scale-[0.96] ${
                isActive
                  ? 'text-[#64FFDA]'
                  : 'text-[#8892B0] hover:text-[#CCD6F6]'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              {isActive && (
                <span className="absolute top-0 h-0.5 w-10 rounded-b-full bg-[#64FFDA]" />
              )}

              <div className="relative">
                <Icon className="h-5 w-5" />
                {badgeCount > 0 && (
                  <span
                    className={`absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums ${
                      item.id === 'arrival'
                        ? 'bg-red-500 text-white'
                        : 'bg-amber-400 text-[#0A192F]'
                    }`}
                  >
                    {badgeCount > 99 ? '99+' : badgeCount}
                  </span>
                )}
              </div>

              <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
