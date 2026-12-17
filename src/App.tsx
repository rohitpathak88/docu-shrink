/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { FlutterAppBar } from './components/common/FlutterAppBar';
import { FlutterBottomNavBar } from './components/common/FlutterBottomNavBar';
import { MergeTab } from './components/merge/MergeTab';
import { TargetCompressTab } from './components/compress/TargetCompressTab';
import { HistoryTab } from './components/history/HistoryTab';
import { PreviewModal } from './components/common/PreviewModal';
import { HelpModal } from './components/common/HelpModal';
import { InterstitialAdModal } from './components/ads/InterstitialAdModal';
import { DocumentItem, ProcessedResult, ActiveTab, DownloadRequest } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('merge');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('docushrink_dark');
      if (saved !== null) return saved === 'true';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  // Merge items queue
  const [mergeItems, setMergeItems] = useState<DocumentItem[]>([]);

  // History of processed documents
  const [history, setHistory] = useState<ProcessedResult[]>([]);

  // Interstitial full-screen ad on download state
  const [pendingDownload, setPendingDownload] = useState<DownloadRequest | null>(null);

  // Preview modal
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
  const [previewFilename, setPreviewFilename] = useState<string>('');

  // Help modal
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  // Sync dark mode class on <html>
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('docushrink_dark', darkMode.toString());
  }, [darkMode]);

  const handleAddResultToHistory = (result: ProcessedResult) => {
    setHistory((prev) => [result, ...prev]);
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  const handleRemoveHistoryItem = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handlePreviewBlob = (blob: Blob, name: string) => {
    setPreviewBlob(blob);
    setPreviewFilename(name);
  };

  const handleResetMergeQueue = () => {
    setMergeItems([]);
  };

  // Called when user clicks "Download" anywhere in the app
  const handleRequestDownload = (blob: Blob, filename: string) => {
    setPendingDownload({ blob, filename });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors">
      {/* Flutter Style Top App Bar */}
      <FlutterAppBar
        activeTab={activeTab}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode(!darkMode)}
        onResetFiles={activeTab === 'merge' && mergeItems.length > 0 ? handleResetMergeQueue : undefined}
        hasFiles={activeTab === 'merge' && mergeItems.length > 0}
        onOpenHelp={() => setIsHelpOpen(true)}
      />

      {/* Flutter Bottom Navigation Bar / Desktop Navigation Strip */}
      <FlutterBottomNavBar
        activeTab={activeTab}
        onChangeTab={(tab) => setActiveTab(tab)}
        historyCount={history.length}
        mergeQueueCount={mergeItems.length}
      />

      {/* Main Responsive Viewport */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-4 py-4 sm:py-6">
        {activeTab === 'merge' && (
          <MergeTab
            items={mergeItems}
            setItems={setMergeItems}
            onAddResultToHistory={handleAddResultToHistory}
            onPreviewBlob={handlePreviewBlob}
            onRequestDownload={handleRequestDownload}
          />
        )}

        {activeTab === 'compress' && (
          <TargetCompressTab
            onAddResultToHistory={handleAddResultToHistory}
            onPreviewBlob={handlePreviewBlob}
            onRequestDownload={handleRequestDownload}
          />
        )}

        {activeTab === 'history' && (
          <HistoryTab
            history={history}
            onClearHistory={handleClearHistory}
            onRemoveItem={handleRemoveHistoryItem}
            onPreviewBlob={handlePreviewBlob}
            onRequestDownload={handleRequestDownload}
            onSwitchTab={(tab) => setActiveTab(tab)}
          />
        )}
      </main>

      {/* Clean Footer (Desktop & Tablet) */}
      <footer className="hidden md:block py-6 border-t border-slate-200/80 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 text-center text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-4xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>DocuShrink · Fast PDF & Image Merge & Target Size Compressor</span>
          <div className="flex items-center gap-3">
            <span>Client-First & Privacy Guaranteed</span>
            <span aria-hidden="true">·</span>
            <span>Google AdSense Monetization</span>
          </div>
        </div>
      </footer>

      {/* Full Interstitial Ad Modal on Download */}
      <InterstitialAdModal
        downloadRequest={pendingDownload}
        onClose={() => setPendingDownload(null)}
      />

      {/* Preview Modal */}
      <PreviewModal
        blob={previewBlob}
        filename={previewFilename}
        onClose={() => setPreviewBlob(null)}
        onRequestDownload={handleRequestDownload}
      />

      {/* Help & Guide Modal */}
      <HelpModal
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
      />
    </div>
  );
}
