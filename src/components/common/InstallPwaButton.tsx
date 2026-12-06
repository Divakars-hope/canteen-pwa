import React from 'react';
import { CheckCircle2, Download, Share, Smartphone, X } from 'lucide-react';
import { usePwaInstall } from '../../hooks/usePwaInstall';

interface Props {
  compact?: boolean;
}

export const InstallPwaButton: React.FC<Props> = ({ compact = false }) => {
  const {
    canNativeInstall,
    isInstalled,
    isIos,
    showInstructions,
    setShowInstructions,
    triggerInstall,
  } = usePwaInstall();

  if (isInstalled) {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200"
        title="CampusBite is running as an installed app"
      >
        <CheckCircle2 className="w-3.5 h-3.5" />
        {!compact && <span>App Installed</span>}
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={triggerInstall}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-stone-900 text-white hover:bg-stone-800 active:scale-[0.99] transition"
      >
        <Download className="w-3.5 h-3.5" />
        <span>{compact ? 'Install' : canNativeInstall ? 'Install App' : 'Install App'}</span>
      </button>

      {showInstructions && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
        >
          <div className="bg-white rounded-xl border border-stone-200 shadow-xl max-w-md w-full p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-700">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="pwa-install-title" className="text-base font-semibold text-stone-900">
                    Install CampusBite App
                  </h3>
                  <p className="text-xs text-stone-500">
                    Works offline with fast home-screen launch
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowInstructions(false)}
                className="p-1 text-stone-400 hover:text-stone-700 rounded-md"
                aria-label="Close installation guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-5 space-y-3 text-sm text-stone-700">
              {isIos ? (
                <ol className="list-decimal list-inside space-y-2">
                  <li>
                    Tap the <span className="inline-flex items-center gap-1 font-medium text-stone-900"><Share className="w-3.5 h-3.5" /> Share</span> icon in Safari&apos;s toolbar.
                  </li>
                  <li>
                    Scroll down and select <span className="font-medium text-stone-900">Add to Home Screen</span>.
                  </li>
                  <li>
                    Tap <span className="font-medium text-stone-900">Add</span> in the top-right corner.
                  </li>
                </ol>
              ) : (
                <ol className="list-decimal list-inside space-y-2">
                  <li>
                    Open this app in <span className="font-medium text-stone-900">Chrome, Edge, or Brave</span> over HTTPS or localhost.
                  </li>
                  <li>
                    Click the <span className="font-medium text-stone-900">Install icon</span> in the browser address bar (or open the browser menu and select <span className="font-medium text-stone-900">Install CampusBite</span>).
                  </li>
                  <li>
                    Confirm installation to launch CampusBite in standalone app mode.
                  </li>
                </ol>
              )}
              <p className="text-xs text-stone-500 bg-stone-50 border border-stone-200 rounded-lg p-3">
                Note: When running on a supported browser with HTTPS/localhost, clicking &ldquo;Install App&rdquo; directly triggers the native browser installation prompt.
              </p>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowInstructions(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-stone-900 text-white hover:bg-stone-800"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
