import React, { useCallback, useEffect, useState } from 'react';
import { sound } from '../../lib/sound';
import { PIXEL } from '../../lib/pixelArt';
import { PixelButton, PixelCloseButton, PixelEmblem } from '../pixel';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'spidey.install.dismissed';

/** Already running from the home screen, so there is nothing to install. */
function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // iOS Safari predates display-mode and exposes its own flag.
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

/** iOS has no beforeinstallprompt, so it needs the Share-sheet instructions. */
function isIos(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    // iPadOS reports as a Mac, distinguishable by touch support.
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

/**
 * Offers the home-screen install. Chrome and Edge hand us a deferred prompt we
 * can replay; iOS gets written instructions instead, because Safari only
 * installs through its own Share sheet.
 */
export const PwaInstallBanner: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [iosHint, setIosHint] = useState(false);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    if (isStandalone()) return;

    let wasDismissed = false;
    try {
      wasDismissed = localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      // Private browsing can throw on storage access; treat it as not dismissed.
    }
    if (wasDismissed) return;

    setDismissed(false);
    // Safari never fires beforeinstallprompt, so surface the hint directly.
    if (isIos()) setIosHint(true);

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDismissed(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const close = useCallback(() => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Dismissal simply will not persist; the banner is still gone for now.
    }
  }, []);

  const install = useCallback(async () => {
    sound.playClick();
    if (!deferredPrompt) return;

    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === 'accepted') close();
  }, [deferredPrompt, close]);

  // Nothing to say unless the browser offered a prompt or this is iOS.
  if (dismissed || (!deferredPrompt && !iosHint)) return null;

  return (
    <div
      className="relative z-header flex items-center gap-2 px-2 py-1.5 flex-shrink-0"
      style={{ background: PIXEL.navy, boxShadow: `inset 0 -4px 0 0 ${PIXEL.ink}` }}
      role="region"
      aria-label="Install SpideyTracker"
    >
      <PixelEmblem size={24} className="hidden min-[380px]:inline-block" />

      <p
        className="font-mono text-[10px] leading-snug min-w-0 flex-1"
        style={{ color: PIXEL.cream }}
      >
        {deferredPrompt ? (
          <>
            <span className="font-pixel text-[9px] uppercase" style={{ color: PIXEL.ice }}>
              Install
            </span>{' '}
            for a full-screen map and faster starts.
          </>
        ) : (
          <>
            <span className="font-pixel text-[9px] uppercase" style={{ color: PIXEL.ice }}>
              Add to home screen
            </span>{' '}
            — tap Share, then “Add to Home Screen”.
          </>
        )}
      </p>

      {deferredPrompt && (
        <PixelButton tone="orange" size="sm" onClick={install} className="flex-shrink-0">
          INSTALL
        </PixelButton>
      )}

      <PixelCloseButton onClick={close} label="Dismiss install prompt" className="flex-shrink-0" />
    </div>
  );
};
