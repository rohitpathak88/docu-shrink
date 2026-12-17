import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Info, ExternalLink } from 'lucide-react';
import { AdSettings } from '../../types';

interface GoogleAdUnitProps {
  type: 'top-banner' | 'in-feed' | 'bottom-sticky';
  adSettings: AdSettings;
  className?: string;
}

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

export const GoogleAdUnit: React.FC<GoogleAdUnitProps> = ({
  type,
  adSettings,
  className = '',
}) => {
  const adRef = useRef<HTMLModElement | null>(null);
  const [adLoaded, setAdLoaded] = useState(false);
  const [showConfigHint, setShowConfigHint] = useState(false);

  useEffect(() => {
    if (!adSettings.showAds || adSettings.testMode) return;
    if (!adRef.current || adRef.current.dataset.adsbygoogleStatus) return;

    try {
      if (typeof window !== 'undefined') {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
        setAdLoaded(true);
      }
    } catch (e) {
      // Ad blocker active or dev sandbox - handle gracefully
      console.debug('AdSense push notice:', e);
    }
  }, [adSettings.showAds, adSettings.testMode, type]);

  if (!adSettings.showAds) {
    return null;
  }

  // Determine slot ID
  const slotId = type === 'in-feed' ? adSettings.inFeedSlotId : adSettings.bannerSlotId;

  // In test mode or when ads are running locally, render a responsive ad slot with clear monetization visual
  return (
    <aside
      aria-label="Advertisement"
      className={`w-full overflow-hidden transition-all ${className}`}
    >
      <div className="mx-auto max-w-4xl px-2 sm:px-4">
        {/* Ad Attribution Label */}
        <div className="flex items-center justify-between pb-1 px-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <span className="tracking-wide uppercase text-[10px]">Advertisement · Google Ads</span>
          <button
            onClick={() => setShowConfigHint(!showConfigHint)}
            className="flex items-center gap-1 text-[10px] text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 cursor-pointer transition-colors"
            title="Configure Google AdSense"
          >
            <Info className="w-3 h-3" />
            <span>Ad Slot {slotId.slice(-4)}</span>
          </button>
        </div>

        {/* Real AdSense tag container */}
        <div className="relative rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-xs overflow-hidden">
          {adSettings.testMode ? (
            /* Authentic Responsive Demo Ad Container (shows during dev / testing) */
            <div
              className={`flex flex-col sm:flex-row items-center justify-between p-3 sm:p-4 gap-3 bg-gradient-to-r from-slate-50 via-indigo-50/30 to-slate-50 dark:from-slate-900 dark:via-indigo-950/20 dark:to-slate-900 ${
                type === 'top-banner'
                  ? 'min-h-[60px] sm:min-h-[76px]'
                  : type === 'in-feed'
                  ? 'min-h-[88px] sm:min-h-[100px]'
                  : 'min-h-[50px]'
              }`}
            >
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {type === 'in-feed'
                      ? 'Secure Cloud File Storage & High-Speed Sync'
                      : 'Compress & Optimize Documents Instantly'}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    Sponsored by Google AdSense Network · 100% Responsive
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                <span className="text-[10px] px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono">
                  {adSettings.publisherId.slice(0, 12)}...
                </span>
                <span className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1 shadow-xs cursor-pointer">
                  <span>Learn More</span>
                  <ExternalLink className="w-3 h-3" />
                </span>
              </div>
            </div>
          ) : (
            /* Live Production AdSense ins element */
            <div className="block w-full min-h-[90px] p-1">
              <ins
                ref={adRef}
                className="adsbygoogle"
                style={{ display: 'block', width: '100%' }}
                data-ad-client={adSettings.publisherId}
                data-ad-slot={slotId}
                data-ad-format="auto"
                data-full-width-responsive="true"
              />
              {!adLoaded && (
                <div className="p-3 text-xs text-slate-400 text-center">
                  Google AdSense Loading ({slotId})...
                </div>
              )}
            </div>
          )}
        </div>

        {/* Configuration Hint Dropdown */}
        {showConfigHint && (
          <div className="mt-1.5 p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-600 dark:text-slate-300 flex items-start justify-between gap-2 border border-slate-200 dark:border-slate-700">
            <div>
              <span className="font-semibold text-slate-800 dark:text-slate-200">Google AdSense Integration:</span>
              <p className="mt-0.5">
                Using client <code className="font-mono text-indigo-600 dark:text-indigo-400">{adSettings.publisherId}</code> with slot <code className="font-mono text-indigo-600 dark:text-indigo-400">{slotId}</code>. Configured via <code className="font-mono text-indigo-600 dark:text-indigo-400">src/config/appConfig.ts</code>.
              </p>
            </div>
            <button
              onClick={() => setShowConfigHint(false)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 shrink-0 font-medium px-1"
            >
              ✕
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
