import React from 'react';
import { useTrackerStore, filterReports } from '../../stores/useTrackerStore';
import { PIXEL } from '../../lib/pixelArt';
import { PixelEmblem, PixelLcd, PixelMeter, PixelStatusIndicator, PixelKey } from '../pixel';

/** Top console bar: branding, live status and the active report readout. */
export const PixelHUD: React.FC = () => {
  const {
    reports,
    categoryFilter,
    searchQuery,
    soundEnabled,
    toggleSound,
    setAboutOpen,
    isLoading,
    loadError,
  } = useTrackerStore();

  const activeCount = filterReports(reports, { categoryFilter, searchQuery }).length;

  // Meter reflects how busy the current view is, 10+ reports reads as full.
  const density = Math.min(100, activeCount * 10);

  return (
    <header
      className="relative z-40 flex items-center justify-between gap-2 px-2 sm:px-3 py-2"
      style={{ background: PIXEL.navy, boxShadow: `inset 0 -4px 0 0 ${PIXEL.ink}` }}
    >
      {/* Brand */}
      <div className="flex items-center gap-2 min-w-0">
        <PixelEmblem size={30} title="SpideyTracker emblem" />
        <div className="min-w-0">
          <h1
            className="font-pixel text-[10px] sm:text-xs leading-none whitespace-nowrap"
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

      {/* Centre readout */}
      <div className="flex items-center gap-2">
        <PixelMeter value={density} className="hidden sm:inline-flex" />
        <PixelLcd>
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
      <div className="flex items-center gap-1.5">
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
