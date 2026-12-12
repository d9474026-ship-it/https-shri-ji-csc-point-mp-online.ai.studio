import React, { useState } from 'react';
import { Download, Smartphone, X, Share } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Lang } from '../types';

interface PWAInstallButtonProps {
  lang: Lang;
  onInstalled?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  lang,
  onInstalled,
}) => {
  const { isInstallable, isInstalled, isIOS, install } =
    usePWAInstall(onInstalled);
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-white/30 bg-white/15 px-4 text-sm font-bold text-white hover:bg-white/25 transition-colors cursor-pointer"
      >
        <Download className="h-4 w-4" />
        {lang === 'hi' ? '"Shri Ji" ऐप सेव करें' : 'Install "Shri Ji" App'}
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white text-slate-900 shadow-2xl">
            <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-[#0a2463] to-[#1649b8] px-5 py-4 text-white">
              <div className="flex items-center gap-2">
                <Smartphone className="h-5 w-5 text-amber-300" />
                <h3 className="text-base font-bold">
                  {lang === 'hi'
                    ? '"Shri Ji" ऐप फोन में इंस्टॉल करें'
                    : 'Install "Shri Ji" App on Phone'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {isIOS ? (
                <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-sm text-slate-800 space-y-2">
                  <div className="font-bold text-[#0a2463]">
                    iPhone / iPad (Safari) में इंस्टॉल करने की विधि:
                  </div>
                  <ol className="list-decimal space-y-1.5 pl-5 text-sm">
                    <li>
                      Safari में नीचे या ऊपर{' '}
                      <span className="inline-flex items-center gap-1 font-bold">
                        <Share className="h-3.5 w-3.5" /> Share
                      </span>{' '}
                      बटन दबाएं।
                    </li>
                    <li>
                      नीचे स्क्रॉल करके{' '}
                      <strong>&quot;Add to Home Screen&quot;</strong> चुनें।
                    </li>
                    <li>
                      नाम <strong>Shri Ji</strong> देखकर <strong>Add</strong>{' '}
                      दबाएं।
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-sm text-slate-800 space-y-2">
                  <div className="font-bold text-[#0a2463]">
                    {lang === 'hi'
                      ? 'Android / Chrome में ऐप सेव करने की विधि:'
                      : 'How to Save App on Android / Desktop:'}
                  </div>
                  <ol className="list-decimal space-y-1.5 pl-5 text-sm">
                    <li>
                      {lang === 'hi'
                        ? 'Chrome के ऊपर दाईं ओर 3 डॉट (⋮) या एड्रेस बार में इंस्टॉल आइकन दबाएं।'
                        : 'Tap the 3-dot menu (⋮) in Chrome or the install icon in the address bar.'}
                    </li>
                    <li>
                      <strong>&quot;Install app&quot;</strong> या{' '}
                      <strong>&quot;Add to Home screen&quot;</strong> चुनें।
                    </li>
                    <li>
                      नाम <strong>Shri Ji</strong> पक्का करके{' '}
                      <strong>Install / Add</strong> दबाएं — ऐप आइकन होम
                      स्क्रीन पर आ जाएगा!
                    </li>
                  </ol>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[44px] w-full rounded-xl bg-[#0a2463] text-sm font-bold text-white hover:bg-blue-900 cursor-pointer"
              >
                {lang === 'hi' ? 'ठीक है (OK)' : 'Got It'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
