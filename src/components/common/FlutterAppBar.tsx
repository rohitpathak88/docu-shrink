import React from 'react';
import { Layers, Moon, Sun, RotateCcw, HelpCircle, ShieldCheck } from 'lucide-react';

import { ActiveTab } from '../../types';

interface FlutterAppBarProps {
  activeTab: ActiveTab;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onResetFiles?: () => void;
  hasFiles: boolean;
  onOpenHelp: () => void;
}

export const FlutterAppBar: React.FC<FlutterAppBarProps> = ({
  activeTab,
  darkMode,
  onToggleDarkMode,
  onResetFiles,
  hasFiles,
  onOpenHelp,
}) => {
  const getTabTitle = () => {
    switch (activeTab) {
      case 'merge':
        return 'Merge & Ultra-Compress';
      case 'compress':
        return 'Target Size Compressor';
      case 'history':
        return 'Recent Documents';
    }
  };

  return (
    <header className="sticky top-0 z-30 w-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 transition-colors">
      <div className="max-w-6xl mx-auto px-4 h-14 sm:h-16 flex items-center justify-between">
        {/* Brand Zone: Flutter Material 3 style title */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white flex items-center justify-center shadow-m3-1 shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
                DocuShrink
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Zero Uploads · Client First</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium sm:hidden truncate max-w-[170px]">
              {getTabTitle()}
            </p>
          </div>
        </div>

        {/* Action Controls: 44px+ hitboxes for mobile touch ergonomics */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {hasFiles && onResetFiles && (
            <button
              onClick={onResetFiles}
              className="min-h-[44px] min-w-[44px] px-2.5 py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-300 dark:hover:text-rose-400 dark:hover:bg-rose-950/30 transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Reset current files"
              aria-label="Reset files"
            >
              <RotateCcw className="w-4 h-4" />
              <span className="hidden sm:inline">Clear Queue</span>
            </button>
          )}

          <button
            onClick={onOpenHelp}
            className="min-h-[44px] min-w-[44px] p-2.5 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center cursor-pointer"
            title="How it works"
            aria-label="How it works"
          >
            <HelpCircle className="w-5 h-5" />
          </button>

          <button
            onClick={onToggleDarkMode}
            className="min-h-[44px] min-w-[44px] p-2.5 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center cursor-pointer"
            title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle dark mode"
          >
            {darkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-slate-600" />}
          </button>
        </div>
      </div>
    </header>
  );
};
