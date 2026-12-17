import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Download,
  X,
  ExternalLink,
  CheckCircle2,
  ShieldCheck,
  FileCheck,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { DownloadRequest } from '../../types';
import { APP_CONFIG } from '../../config/appConfig';
import { formatBytes } from '../../utils/pdfProcessor';

interface InterstitialAdModalProps {
  downloadRequest: DownloadRequest | null;
  onClose: () => void;
}

export const InterstitialAdModal: React.FC<InterstitialAdModalProps> = ({
  downloadRequest,
  onClose,
}) => {
  const [countdown, setCountdown] = useState<number>(APP_CONFIG.ADS.interstitialDurationSeconds);
  const [downloadStarted, setDownloadStarted] = useState<boolean>(false);
  const [canSkip, setCanSkip] = useState<boolean>(false);
  const hasTriggeredDownloadRef = useRef<boolean>(false);
  const interstitialAdRef = useRef<HTMLModElement | null>(null);

  // Trigger actual file download
  const triggerActualDownload = () => {
    if (!downloadRequest || hasTriggeredDownloadRef.current) return;
    hasTriggeredDownloadRef.current = true;

    try {
      const url = URL.createObjectURL(downloadRequest.blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = downloadRequest.filename;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);

      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 5000);

      setDownloadStarted(true);
    } catch (err) {
      console.error('Download trigger failed:', err);
    }
  };

  // Reset and handle countdown when modal opens
  useEffect(() => {
    if (!downloadRequest) {
      setCountdown(APP_CONFIG.ADS.interstitialDurationSeconds);
      setDownloadStarted(false);
      setCanSkip(false);
      hasTriggeredDownloadRef.current = false;
      return;
    }

    setCountdown(APP_CONFIG.ADS.interstitialDurationSeconds);
    setDownloadStarted(false);
    setCanSkip(false);
    hasTriggeredDownloadRef.current = false;

    // Push AdSense tag if in production
    if (!APP_CONFIG.ADS.testMode && typeof window !== 'undefined') {
      requestAnimationFrame(() => {
        if (!interstitialAdRef.current || interstitialAdRef.current.dataset.adsbygoogleStatus) {
          return;
        }
        try {
          window.adsbygoogle = window.adsbygoogle || [];
          window.adsbygoogle.push({});
        } catch (e) {
          console.debug('Interstitial AdSense push notice:', e);
        }
      });
    }

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          triggerActualDownload();
          return 0;
        }
        // Allow skipping after 2 seconds
        if (prev <= APP_CONFIG.ADS.interstitialDurationSeconds - 2) {
          setCanSkip(true);
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [downloadRequest]);

  if (!downloadRequest) return null;

  const handleManualSkipOrDone = () => {
    if (!downloadStarted) {
      triggerActualDownload();
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
        {/* Top Header Bar */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span className="uppercase tracking-wider text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
              Advertisement
            </span>
            <span aria-hidden="true">·</span>
            <span>Google AdSense</span>
          </div>

          <div className="flex items-center gap-2">
            {!downloadStarted ? (
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold font-mono">
                <Clock className="w-3.5 h-3.5 animate-spin" />
                <span>Download in {countdown}s</span>
              </div>
            ) : (
              <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Downloading</span>
              </div>
            )}

            {canSkip || downloadStarted ? (
              <button
                onClick={handleManualSkipOrDone}
                className="min-h-[40px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>{downloadStarted ? 'Close' : 'Skip & Download'}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 text-xs font-mono">
                {countdown}s
              </div>
            )}
          </div>
        </div>

        {/* Ad Body Content */}
        <div className="p-4 sm:p-6 space-y-4">
          {APP_CONFIG.ADS.testMode ? (
            /* High-Fidelity Responsive Interstitial Ad Creative */
            <div className="rounded-2xl border border-indigo-100 dark:border-indigo-950 bg-gradient-to-br from-indigo-50/60 via-white to-indigo-50/30 dark:from-slate-800 dark:via-slate-900 dark:to-indigo-950/40 p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      Sponsored
                    </span>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span className="text-xs text-slate-500 font-mono">
                      {APP_CONFIG.ADS.publisherId.slice(0, 14)}...
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5 leading-snug">
                    Accelerate Your Document Workflow
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    Store, sync, and organize thousands of PDFs in ultra-secure encrypted cloud vaults. Built for high-volume teams and mobile productivity.
                  </p>
                </div>
              </div>

              {/* Sponsor Key Features */}
              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200 block">End-to-End Encryption</span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Zero-knowledge secure storage</span>
                </div>
                <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200 block">High-Speed Sync</span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Instant cross-device backup</span>
                </div>
              </div>

              {/* Sponsor Call to Action */}
              <div className="pt-2 flex items-center justify-between">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  4.9 ★★★★★ (120k+ Reviews)
                </span>
                <span className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors">
                  <span>Visit Sponsor</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ) : (
            /* Live Production Google AdSense Interstitial Tag */
            <div className="block w-full min-h-[250px] p-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
              <ins
                ref={interstitialAdRef}
                className="adsbygoogle"
                style={{ display: 'block', width: '100%', minHeight: '250px' }}
                data-ad-client={APP_CONFIG.ADS.publisherId}
                data-ad-slot={APP_CONFIG.ADS.interstitialSlotId}
                data-ad-format="auto"
                data-full-width-responsive="true"
              />
            </div>
          )}

          {/* Pending File Information & Download Status */}
          <div className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700">
                <FileCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate max-w-[200px] sm:max-w-xs">
                  {downloadRequest.filename}
                </p>
                <p className="text-[11px] text-slate-500 font-mono">
                  {formatBytes(downloadRequest.blob.size)} · Ready to save
                </p>
              </div>
            </div>

            {/* Direct Download / Status Button */}
            <button
              onClick={handleManualSkipOrDone}
              className={`min-h-[44px] px-4 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer ${
                downloadStarted
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
              }`}
            >
              <Download className="w-4 h-4" />
              <span>{downloadStarted ? 'Downloaded' : 'Download Now'}</span>
            </button>
          </div>
        </div>

        {/* Footer Guarantee */}
        <div className="px-6 py-2.5 bg-slate-50 dark:bg-slate-900/90 border-t border-slate-100 dark:border-slate-800 text-center">
          <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Ads support free unlimited document compression for everyone</span>
          </p>
        </div>
      </div>
    </div>
  );
};
