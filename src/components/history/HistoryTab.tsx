import React from 'react';
import {
  Clock,
  Download,
  Eye,
  Trash2,
  FileCheck,
  CheckCircle2,
  HardDrive,
  Layers,
  Minimize2,
} from 'lucide-react';
import { ProcessedResult } from '../../types';
import { APP_CONFIG } from '../../config/appConfig';
import { formatBytes } from '../../utils/pdfProcessor';
import { GoogleAdUnit } from '../ads/GoogleAdUnit';

interface HistoryTabProps {
  history: ProcessedResult[];
  onClearHistory: () => void;
  onRemoveItem: (id: string) => void;
  onPreviewBlob: (blob: Blob, name: string) => void;
  onRequestDownload: (blob: Blob, name: string) => void;
  onSwitchTab: (tab: 'merge' | 'compress') => void;
}

export const HistoryTab: React.FC<HistoryTabProps> = ({
  history,
  onClearHistory,
  onRemoveItem,
  onPreviewBlob,
  onRequestDownload,
  onSwitchTab,
}) => {
  const totalOriginal = history.reduce((acc, h) => acc + h.originalSizeBytes, 0);
  const totalCompressed = history.reduce((acc, h) => acc + h.compressedSizeBytes, 0);
  const totalSaved = Math.max(0, totalOriginal - totalCompressed);

  return (
    <div className="space-y-6 pb-20">
      {/* Top Banner Ad Unit */}
      <GoogleAdUnit type="top-banner" adSettings={APP_CONFIG.ADS} className="mb-2" />

      {/* History Header & Aggregate Savings Stats */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-m3-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Saved Documents
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Your processed and compressed files from this session are stored locally for immediate download.
            </p>
          </div>

          {history.length > 0 && (
            <button
              onClick={onClearHistory}
              className="min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear History</span>
            </button>
          )}
        </div>

        {/* Aggregated Savings Bar */}
        {history.length > 0 && (
          <div className="mt-4 grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700">
            <div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                Files Processed
              </span>
              <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 font-mono">
                {history.length}
              </span>
            </div>

            <div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                Total Storage Saved
              </span>
              <span className="text-sm sm:text-base font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                {formatBytes(totalSaved)}
              </span>
            </div>

            <div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                Avg. Compression
              </span>
              <span className="text-sm sm:text-base font-bold text-indigo-600 dark:text-indigo-400 font-mono">
                {totalOriginal > 0 ? Math.round((totalSaved / totalOriginal) * 100) : 0}%
              </span>
            </div>
          </div>
        )}
      </div>

      {/* History List or Empty State */}
      {history.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 sm:p-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
            <Clock className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              No files processed yet
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              Start by merging multiple documents or compressing a file to your target size threshold.
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              onClick={() => onSwitchTab('merge')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors shadow-xs"
            >
              <Layers className="w-4 h-4" />
              <span>Merge & Shrink</span>
            </button>
            <button
              onClick={() => onSwitchTab('compress')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Minimize2 className="w-4 h-4" />
              <span>Target Compressor</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-m3-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-slate-300 transition-colors"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 mt-0.5">
                  <FileCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate max-w-[220px] sm:max-w-md">
                    {item.filename}
                  </h4>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    <span className="capitalize">{item.type}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{formatBytes(item.compressedSizeBytes)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      {item.reductionPercentage}% saved
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                <button
                  onClick={() => onPreviewBlob(item.blob, item.filename)}
                  className="min-h-[44px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                  title="Preview"
                >
                  <Eye className="w-4 h-4" />
                  <span>Preview</span>
                </button>

                <button
                  onClick={() => onRequestDownload(item.blob, item.filename)}
                  className="min-h-[44px] px-3.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                  title="Download with Interstitial Ad"
                >
                  <Download className="w-4 h-4" />
                  <span>Download</span>
                </button>

                <button
                  onClick={() => onRemoveItem(item.id)}
                  className="min-h-[44px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                  title="Delete from list"
                  aria-label="Delete item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* In-Feed Google Ad Unit */}
      <GoogleAdUnit type="in-feed" adSettings={APP_CONFIG.ADS} className="my-4" />
    </div>
  );
};
