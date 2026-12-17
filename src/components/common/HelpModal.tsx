import React from 'react';
import { X, Layers, Minimize2, DollarSign, ShieldCheck, Zap } from 'lucide-react';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="relative w-full max-w-xl max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-m3-3 border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              DocuShrink Quick Guide
            </h3>
          </div>
          <button
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body content */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700">
            <h4 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>1. Merge Multiple PDFs & Images into 1 PDF</span>
            </h4>
            <p className="mt-1 text-slate-500 dark:text-slate-400 leading-relaxed text-xs">
              Drag and drop any mix of PDFs, JPGs, PNGs, and WebPs. Reorder pages using up/down arrows, select compression level (Extreme, Balanced, or High Quality), and generate a single ultra-compact PDF ready for email or web portal submission.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700">
            <h4 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Minimize2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>2. Compress to Target Threshold (e.g. &lt; 200 KB)</span>
            </h4>
            <p className="mt-1 text-slate-500 dark:text-slate-400 leading-relaxed text-xs">
              Need a document under 100 KB or 200 KB for a government portal, visa application, or form? Select or type your exact limit, and the engine dynamically iterates through quality and resolution curves to ensure the output fits under your target.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700">
            <h4 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>3. Google AdSense Revenue Ready</span>
            </h4>
            <p className="mt-1 text-slate-500 dark:text-slate-400 leading-relaxed text-xs">
              Responsive Google AdSense banners, native in-feed units, and full interstitial download ads are integrated. Publisher ID (<code className="font-mono">ca-pub-XXXXXXXXXXXXXXXX</code>) and slot IDs can be configured in <code className="font-mono">src/config/appConfig.ts</code>.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700">
            <h4 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>4. Zero Login & Private by Default</span>
            </h4>
            <p className="mt-1 text-slate-500 dark:text-slate-400 leading-relaxed text-xs">
              No account, email, or passwords needed. Your files are processed securely inside your browser memory without being stored on remote servers unless you configure a custom backend API.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex justify-end">
          <button
            onClick={onClose}
            className="min-h-[40px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer transition-colors"
          >
            Got it, Let&apos;s Shrink!
          </button>
        </div>
      </div>
    </div>
  );
};
