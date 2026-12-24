import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        className={`inline-flex items-center justify-center gap-1.5 rounded-full bg-[#45343A] hover:bg-[#C98294] dark:bg-[#C98294] dark:hover:bg-[#A95F73] text-white font-medium whitespace-nowrap transition-colors cursor-pointer ${
          compact ? 'px-3.5 py-2 text-xs' : 'px-5 py-2.5 text-sm'
        }`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Install Admin App</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`inline-flex items-center justify-center gap-1.5 rounded-full border border-[#45343A]/20 dark:border-[#F7ECEE]/20 bg-white/80 dark:bg-[#2A1F24] hover:border-[#C98294] hover:text-[#A95F73] text-[#45343A] dark:text-[#F7ECEE] font-medium whitespace-nowrap transition-colors cursor-pointer ${
          compact ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-sm'
        }`}
      >
        <Smartphone className="w-3.5 h-3.5 shrink-0" />
        <span>{isIOS ? 'Install on iPhone' : 'Install App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B1317]/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowGuide(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-[#FFF8F3] dark:bg-[#261C21] p-6 shadow-2xl space-y-4 text-[#45343A] dark:text-[#F7ECEE]"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-semibold">Install BB Admin App</h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-full hover:bg-[#F8DDE3]/60 dark:hover:bg-[#3A2730] cursor-pointer"
                aria-label="Close install guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {isIOS ? (
              <ol className="space-y-2 text-sm text-[#45343A]/80 dark:text-[#F7ECEE]/80 list-decimal list-inside leading-relaxed">
                <li>Open this Admin page in <strong>Safari</strong>.</li>
                <li>Tap the <strong>Share</strong> icon at the bottom of Safari.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Tap <strong>Add</strong> to install <strong>BB Admin</strong>.</li>
              </ol>
            ) : (
              <ol className="space-y-2 text-sm text-[#45343A]/80 dark:text-[#F7ECEE]/80 list-decimal list-inside leading-relaxed">
                <li>Open this Admin page in <strong>Chrome</strong> or <strong>Edge</strong>.</li>
                <li>Tap the browser menu (<strong>⋮</strong>) or the install icon in the address bar.</li>
                <li>Select <strong>Install app</strong> / <strong>Add to Home screen</strong>.</li>
                <li>The installed <strong>BB Admin</strong> app opens directly to your orders and keeps you signed in.</li>
              </ol>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-sm font-medium cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}
