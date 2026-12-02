import React, { useState } from 'react';
import { Download, Smartphone, CheckCircle2, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showAndroidGuide, setShowAndroidGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className="flex items-center gap-3 rounded-xl border border-[#64FFDA]/25 bg-[#0A192F]/70 p-4 text-sm text-[#64FFDA]">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">App Installed on Device</p>
            <p className="text-xs text-[#8892B0]">Running in standalone PWA mode for offline terminal use.</p>
          </div>
        </div>
      );
    }
    return null;
  }

  if (variant === 'compact') {
    if (isInstallable) {
      return (
        <button
          type="button"
          onClick={() => void install()}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#64FFDA] px-3 py-1.5 text-xs font-bold text-[#0A192F] shadow-sm transition active:scale-[0.98] whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          Install App
        </button>
      );
    }
    if (isIOS) {
      return (
        <>
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#64FFDA]/40 px-3 py-1.5 text-xs font-semibold text-[#64FFDA] transition hover:bg-[#64FFDA]/10 whitespace-nowrap shrink-0"
          >
            <Smartphone className="h-3.5 w-3.5" />
            Install
          </button>
          {showIOSGuide && <IOSGuideModal onClose={() => setShowIOSGuide(false)} />}
        </>
      );
    }
    return null;
  }

  // Card variant for Sync & Setup tab
  return (
    <>
      <div className="rounded-xl border border-[#1E3A5F] bg-[#0A192F]/60 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-[#E6F1FF]">Install on Android / Phone</h4>
            <p className="mt-1 text-xs text-[#8892B0]">
              Add A&amp;B Dispatch to your home screen for full-screen launch and offline terminal access.
            </p>
          </div>
          <Smartphone className="h-5 w-5 shrink-0 text-[#64FFDA]" />
        </div>
        <div className="mt-3">
          {isInstallable ? (
            <button
              type="button"
              onClick={() => void install()}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#64FFDA] px-4 py-3 text-sm font-bold text-[#0A192F] transition active:scale-[0.98]"
            >
              <Download className="h-4 w-4" />
              Install A&amp;B Dispatch App
            </button>
          ) : isIOS ? (
            <button
              type="button"
              onClick={() => setShowIOSGuide(true)}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#64FFDA]/50 bg-[#64FFDA]/10 px-4 py-3 text-sm font-bold text-[#64FFDA] transition active:scale-[0.98]"
            >
              <Smartphone className="h-4 w-4" />
              How to Install on iPhone / iPad
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowAndroidGuide(true)}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#1E3A5F] bg-[#112240] px-4 py-3 text-sm font-semibold text-[#CCD6F6] transition hover:border-[#64FFDA]/40 active:scale-[0.98]"
            >
              <Download className="h-4 w-4 text-[#64FFDA]" />
              Add to Home Screen Instructions
            </button>
          )}
        </div>
      </div>

      {showIOSGuide && <IOSGuideModal onClose={() => setShowIOSGuide(false)} />}
      {showAndroidGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-[#1E3A5F] bg-[#112240] p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#E6F1FF]">Install on Android Chrome</h3>
              <button
                type="button"
                onClick={() => setShowAndroidGuide(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-[#8892B0] hover:bg-[#0A192F] hover:text-white"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ol className="mt-3 space-y-2 text-sm text-[#CCD6F6]">
              <li>1. Open this app in <strong>Google Chrome</strong> on Android.</li>
              <li>2. Tap the <strong>three-dot menu (⋮)</strong> in the top right corner.</li>
              <li>3. Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowAndroidGuide(false)}
              className="mt-5 min-h-[48px] w-full rounded-xl bg-[#64FFDA] text-sm font-bold text-[#0A192F]"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};

const IOSGuideModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
    <div className="w-full max-w-sm rounded-2xl border border-[#1E3A5F] bg-[#112240] p-5 shadow-2xl">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-[#E6F1FF]">Install on iPhone / iPad</h3>
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-[#8892B0] hover:bg-[#0A192F] hover:text-white"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <ol className="mt-3 space-y-2 text-sm text-[#CCD6F6]">
        <li>1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.</li>
        <li>2. Scroll down and tap <strong>Add to Home Screen</strong>.</li>
        <li>3. Tap <strong>Add</strong> in the top-right corner.</li>
      </ol>
      <button
        type="button"
        onClick={onClose}
        className="mt-5 min-h-[48px] w-full rounded-xl bg-[#64FFDA] text-sm font-bold text-[#0A192F]"
      >
        Close
      </button>
    </div>
  </div>
);
