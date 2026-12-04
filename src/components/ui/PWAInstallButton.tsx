import React, {useState} from 'react';
import {Download, Share, Smartphone, WifiOff} from 'lucide-react';
import {usePWAInstall} from '../../hooks/usePWAInstall';
import {useOnlineStatus} from '../../hooks/useOnlineStatus';
import type {TranslationDict} from '../../i18n/translations';

export const PWAInstallButton: React.FC<{t: TranslationDict; compact?: boolean}> = ({t, compact = false}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="liquid-btn liquid-btn-tint inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 min-h-[40px]"
      >
        <Download className="h-4 w-4 shrink-0" />
        {!compact && <span>{t.installApp}</span>}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="liquid-btn liquid-btn-tint inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 min-h-[40px]"
        >
          <Smartphone className="h-4 w-4 shrink-0" />
          {!compact && <span>{t.installIOS}</span>}
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="liquid-glass-panel w-full max-w-sm rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-[#d1fe17]/20 flex items-center justify-center text-lime-700 dark:text-[#d1fe17]">
                  <Share className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{t.installIOS}</h3>
              </div>
              <ol className="space-y-2 text-sm text-slate-600 dark:text-zinc-300 list-decimal list-inside">
                <li>Tap the Share icon in the Safari toolbar.</li>
                <li>Scroll down and tap Add to Home Screen.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="liquid-btn liquid-btn-primary w-full min-h-[44px] rounded-xl font-semibold text-sm"
              >
                {t.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineBanner: React.FC<{t: TranslationDict}> = ({t}) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="alert"
      className="fixed top-2 start-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-xl bg-[#d1fe17] text-[#090a0d] px-4 py-2 text-xs font-bold shadow-lg whitespace-nowrap"
    >
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>{t.offlineBanner}</span>
    </div>
  );
};
