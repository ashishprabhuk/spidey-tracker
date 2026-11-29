import React from 'react';
import { useTrackerStore, filterReports } from '../../stores/useTrackerStore';
import { PIXEL } from '../../lib/pixelArt';
import { PixelEmblem, PixelLcd, PixelMeter, PixelStatusIndicator, PixelKey } from '../pixel';

/** Top console bar: branding, live status and the active report readout. */
export const PixelHUD: React.FC = () => {
  const {
    reports,
    categoryFilter,
    textFilter,
    soundEnabled,
    toggleSound,
    setAboutOpen,
    legendOpen,
    setLegendOpen,
    isLoading,
    loadError,
  } = useTrackerStore();

  const activeCount = filterReports(reports, { categoryFilter, textFilter }).length;

  // Meter reflects how busy the current view is, 10+ reports reads as full.
  const density = Math.min(100, activeCount * 10);

  return (
    <header
      className="relative z-40 flex items-center justify-between gap-2 px-2 sm:px-3 py-2"
      style={{ background: PIXEL.navy, boxShadow: `inset 0 -4px 0 0 ${PIXEL.ink}` }}
    >
      {/* Brand */}
      <div className="flex items-center gap-2.5 min-w-0 flex-shrink">
        <PixelEmblem size={44} className="sm:w-[48px] sm:h-[48px]" title="SpideyTracker emblem" />
        <div className="min-w-0">
          <h1
            className="font-pixel text-[11px] sm:text-sm leading-none truncate"
            style={{ color: PIXEL.ice }}
          >
            SPIDEY<span style={{ color: PIXEL.orange }}>TRACKER</span>
          </h1>
          <p
            className="font-mono text-[9px] mt-1 hidden sm:block truncate"
            style={{ color: '#8BA9C4' }}
          >
            Live community reports · India
          </p>
        </div>
      </div>

      {/* Centre readout. The counter drops on the narrowest phones so the
          wordmark and the utility keys both stay intact. */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <PixelMeter value={density} className="hidden lg:inline-flex" />
        <PixelLcd className="hidden min-[420px]:inline-block">
          {String(activeCount).padStart(3, '0')}
          <span className="hidden sm:inline"> ACTIVE</span>
        </PixelLcd>
        <PixelStatusIndicator
          label={loadError ? 'OFFLINE' : isLoading ? 'SYNC' : 'LIVE'}
          online={!loadError}
          className="hidden md:flex"
        />
      </div>

      {/* Utility keys */}
      <div className="flex items-center gap-1.5 flex-shrink-0">
        <PixelKey
          tone="cyan"
          active={legendOpen}
          onClick={() => setLegendOpen(true)}
          aria-label="What the markers mean"
          title="What the markers mean"
        >
          KEY
        </PixelKey>
        <PixelKey
          onClick={toggleSound}
          aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
          title={soundEnabled ? 'Mute sound' : 'Unmute sound'}
        >
          {soundEnabled ? '♪' : 'x'}
        </PixelKey>
        <PixelKey
          tone="orange"
          onClick={() => setAboutOpen(true)}
          aria-label="About and privacy"
          title="About and privacy"
        >
          ?
        </PixelKey>
      </div>
    </header>
  );
};
