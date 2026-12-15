import React, { useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { EBLITE_LOGO_URL } from '../data/societyData';

export const PWABanner: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isOnline = useOnlineStatus();
  const [dismissed, setDismissed] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuideModal(true);
    }
  };

  return (
    <>
      {!isOnline && (
        <div
          role="status"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-xl bg-[#050B18]/95 border border-[#E5C67E]/45 px-3.5 py-2 text-xs font-semibold text-[#E5C67E] shadow-lg backdrop-blur-md"
        >
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>Offline Mode — Digital ID &amp; cached notes remain available</span>
        </div>
      )}

      {!isInstalled && !dismissed && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-3">
          <div className="glass-executive rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={EBLITE_LOGO_URL}
                alt="EBLITE Society Emblem"
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-xl object-cover shrink-0 bg-[#050B18] ring-1 ring-[#E5C67E]/45"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#050B18] dark:text-white truncate">
                  Install EBLITE Society App
                </p>
                <p className="text-xs text-slate-700 dark:text-[#CBD5E1] truncate">
                  Instant offline access to your 3D Digital ID, VIP QR passes &amp; study notes
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleInstallClick}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#050B18] dark:bg-white px-3.5 py-2 text-xs font-semibold text-white dark:text-[#050B18] hover:opacity-90 transition-opacity shadow-sm whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Install App
              </button>
              <button
                type="button"
                aria-label="Dismiss install banner"
                onClick={() => setDismissed(true)}
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-600 hover:text-[#050B18] dark:text-[#CBD5E1] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {showGuideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
          <div className="w-full max-w-md rounded-2xl bg-white/95 dark:bg-[#071022]/95 backdrop-blur-2xl border border-slate-200 dark:border-[#E5C67E]/30 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-[#9A7426] dark:text-[#E5C67E]" />
                <h3 className="font-display text-base font-bold text-[#050B18] dark:text-white">
                  Install EBLITE Society PWA
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-sm text-slate-700 dark:text-[#CBD5E1]">
                <li className="flex items-start gap-2">
                  <span className="font-mono font-bold text-[#9A7426] dark:text-[#E5C67E]">1.</span>
                  <span>
                    Tap the <strong className="text-[#050B18] dark:text-white inline-flex items-center gap-1">Share <Share className="w-3.5 h-3.5" /></strong> icon in Safari&apos;s bottom toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono font-bold text-[#9A7426] dark:text-[#E5C67E]">2.</span>
                  <span>
                    Scroll down and select <strong className="text-[#050B18] dark:text-white">Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono font-bold text-[#9A7426] dark:text-[#E5C67E]">3.</span>
                  <span>
                    Tap <strong className="text-[#050B18] dark:text-white">Add</strong> to launch EBLITE in full standalone app mode.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-sm text-slate-700 dark:text-[#CBD5E1]">
                <li className="flex items-start gap-2">
                  <span className="font-mono font-bold text-[#9A7426] dark:text-[#E5C67E]">1.</span>
                  <span>
                    Open your browser menu (three dots or address bar install icon).
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono font-bold text-[#9A7426] dark:text-[#E5C67E]">2.</span>
                  <span>
                    Select <strong className="text-[#050B18] dark:text-white">Install EBLITE Society</strong> or <strong className="text-[#050B18] dark:text-white">Add to Home screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono font-bold text-[#9A7426] dark:text-[#E5C67E]">3.</span>
                  <span>
                    Once installed, your 3D Digital ID and downloaded notes open natively even without campus Wi-Fi.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full min-h-[44px] rounded-xl bg-[#050B18] dark:bg-white text-white dark:text-[#050B18] text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
