import React from 'react';
import { Layers, Minimize2, Clock } from 'lucide-react';
import { ActiveTab } from '../../types';

interface FlutterBottomNavBarProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  historyCount: number;
  mergeQueueCount: number;
}

export const FlutterBottomNavBar: React.FC<FlutterBottomNavBarProps> = ({
  activeTab,
  onChangeTab,
  historyCount,
  mergeQueueCount,
}) => {
  const tabs = [
    {
      id: 'merge' as const,
      label: 'Merge & PDF',
      icon: Layers,
      badge: mergeQueueCount > 0 ? mergeQueueCount : null,
    },
    {
      id: 'compress' as const,
      label: 'Target Size',
      icon: Minimize2,
      badge: null,
    },
    {
      id: 'history' as const,
      label: 'Saved Files',
      icon: Clock,
      badge: historyCount > 0 ? historyCount : null,
    },
  ];

  return (
    <>
      {/* Desktop / Tablet Navigation Bar (rendered below app bar as clean segmented pill) */}
      <div className="hidden md:block w-full border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
        <div className="max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-2xl">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => onChangeTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    isActive
                      ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-m3-1'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  {tab.badge !== null && (
                    <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <span>Fast Drag-and-Drop</span>
            <span aria-hidden="true">·</span>
            <span>Zero Login Required</span>
          </div>
        </div>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (Material 3 style) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-lg border-t border-slate-200/80 dark:border-slate-800 shadow-m3-2 pb-safe"
      >
        <div className="grid grid-cols-3 items-center h-16 max-w-lg mx-auto px-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => onChangeTab(tab.id)}
                className="relative flex flex-col items-center justify-center min-h-[48px] py-1 cursor-pointer transition-transform active:scale-95 group"
                aria-selected={isActive}
              >
                {/* Active Pill Indicator (Material 3 style) */}
                <div
                  className={`relative flex items-center justify-center w-14 h-7 rounded-full transition-colors ${
                    isActive
                      ? 'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-300'
                      : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-5 h-5 transition-transform" />
                  {tab.badge !== null && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold bg-indigo-600 text-white flex items-center justify-center border-2 border-white dark:border-slate-900">
                      {tab.badge}
                    </span>
                  )}
                </div>

                {/* Tab Label */}
                <span
                  className={`text-[11px] font-semibold mt-1 tracking-tight truncate max-w-[80px] transition-colors ${
                    isActive
                      ? 'text-indigo-600 dark:text-indigo-300 font-bold'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
