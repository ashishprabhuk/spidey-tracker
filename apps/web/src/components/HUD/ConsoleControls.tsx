import React from 'react';
import { useTrackerStore } from '../../stores/useTrackerStore';
import { PIXEL } from '../../lib/pixelArt';
import { PixelButton, PixelKey } from '../pixel';
import { flyTo, togglePitch, zoomIn, zoomOut } from '../../lib/mapController';

/**
 * Map-specific keys at the right edge. Kept to three so the rail still fits
 * beside the search bar on a landscape phone; the tilt key drops out on very
 * short viewports where even three will not fit.
 */
export const PixelMapControls: React.FC = () => (
  <div className="flex flex-col gap-1.5">
    <PixelKey className="flex-shrink-0" onClick={zoomIn} aria-label="Zoom in" title="Zoom in">
      +
    </PixelKey>
    <PixelKey className="flex-shrink-0" onClick={zoomOut} aria-label="Zoom out" title="Zoom out">
      −
    </PixelKey>
    <PixelKey
      className="flex-shrink-0 [@media(max-height:560px)]:hidden"
      onClick={togglePitch}
      aria-label="Toggle 3D tilt"
      title="Toggle 3D tilt"
    >
      3D
    </PixelKey>
  </div>
);

/**
 * Bottom console panel — the single home for the app's primary actions.
 * Labels are adapted from the reference layout to the real feature set.
 */
export const ConsoleBar: React.FC = () => {
  const {
    viewMode,
    setViewMode,
    beginReportPlacement,
    placingReport,
    setPlacingReport,
    setFilterOpen,
    startScan,
    trackerState,
    setMyReportsOpen,
    requestUserLocation,
    userLocation,
    categoryFilter,
    textFilter,
  } = useTrackerStore();

  const isScanning = trackerState === 'SCANNING';
  const filtersActive = categoryFilter !== 'ALL' || textFilter.trim().length > 0;

  const centreOnMe = async () => {
    const pos = await requestUserLocation();
    flyTo(pos ?? userLocation, 14);
  };

  return (
    <div
      className="relative z-header px-2 pt-2 px-safe-b flex-shrink-0"
      style={{ background: PIXEL.navy, boxShadow: `inset 0 4px 0 0 ${PIXEL.ink}` }}
    >
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 max-w-3xl mx-auto">
        {placingReport ? (
          <PixelButton
            tone="cream"
            size="sm"
            onClick={() => setPlacingReport(false)}
            className="col-span-3 sm:col-span-1"
          >
            CANCEL
          </PixelButton>
        ) : (
          <PixelButton
            tone="red"
            size="sm"
            onClick={beginReportPlacement}
            className="col-span-3 sm:col-span-1"
          >
            REPORT
          </PixelButton>
        )}

        <PixelButton
          tone={viewMode === 'LIST' ? 'cream' : 'green'}
          size="sm"
          onClick={() => setViewMode(viewMode === 'LIST' ? 'MAP' : 'LIST')}
        >
          NEARBY
        </PixelButton>

        {/* Opens the filter sheet in both states. It used to clear filters
            instead, which meant the key did nothing at all until something
            was already filtered. */}
        <PixelButton
          tone={filtersActive ? 'cream' : 'green'}
          size="sm"
          onClick={() => setFilterOpen(true)}
          title={filtersActive ? 'Filters are on — tap to change' : 'Filter the reports'}
        >
          {filtersActive ? 'FILTERED' : 'FILTER'}
        </PixelButton>

        <PixelButton tone="green" size="sm" onClick={() => setMyReportsOpen(true)}>
          ARCHIVE
        </PixelButton>

        <PixelButton tone="orange" size="sm" onClick={centreOnMe}>
          CENTER
        </PixelButton>

        <PixelButton tone="orange" size="sm" disabled={isScanning} onClick={startScan}>
          {isScanning ? 'SCAN…' : 'RESCAN'}
        </PixelButton>
      </div>

      {/*
        Plain text rather than a control: the safety note must stay visible at
        every size, and a full-width tappable strip here would either be below
        the touch minimum or eat into the map. "About" lives in the HUD.
      */}
      <p
        className="mx-auto mt-2 max-w-3xl text-center font-mono text-[10px] leading-snug"
        style={{ color: '#8BA9C4' }}
      >
        Community reports, not verified. Call 112 in an emergency.
      </p>
    </div>
  );
};
