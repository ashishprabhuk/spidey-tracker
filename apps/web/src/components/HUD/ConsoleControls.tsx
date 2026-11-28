import React from 'react';
import { useTrackerStore } from '../../stores/useTrackerStore';
import { PIXEL } from '../../lib/pixelArt';
import { PixelButton, PixelKey } from '../pixel';
import { flyTo, togglePitch, zoomIn, zoomOut } from '../../lib/mapController';

/**
 * Vertical key strip down the left edge of the console, mirroring the
 * lettered keys in the reference device. Every key is a real control.
 */
export const SideStrip: React.FC = () => {
  const {
    viewMode,
    setViewMode,
    requestUserLocation,
    locationState,
    myReportsOpen,
    setMyReportsOpen,
    placingReport,
    beginReportPlacement,
  } = useTrackerStore();

  const locate = async () => {
    const pos = await requestUserLocation();
    if (pos) flyTo(pos, 14);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <PixelKey
        tone="red"
        active={placingReport}
        onClick={beginReportPlacement}
        aria-label="Report something"
        title="Report something"
      >
        +
      </PixelKey>
      <PixelKey
        active={viewMode === 'LIST'}
        onClick={() => setViewMode(viewMode === 'LIST' ? 'MAP' : 'LIST')}
        aria-label="Toggle nearby list"
        title="Nearby reports"
      >
        L
      </PixelKey>
      <PixelKey
        active={myReportsOpen}
        onClick={() => setMyReportsOpen(true)}
        aria-label="My reports"
        title="My reports"
      >
        M
      </PixelKey>
      <PixelKey
        active={locationState === 'granted'}
        onClick={locate}
        aria-label="Centre on my location"
        title="Centre on my location"
      >
        ⌖
      </PixelKey>
    </div>
  );
};

/** Zoom and tilt keys, stacked at the map's right edge. */
export const PixelMapControls: React.FC = () => (
  <div className="flex flex-col gap-1.5">
    <PixelKey onClick={zoomIn} aria-label="Zoom in" title="Zoom in">
      +
    </PixelKey>
    <PixelKey onClick={zoomOut} aria-label="Zoom out" title="Zoom out">
      −
    </PixelKey>
    <PixelKey onClick={togglePitch} aria-label="Toggle 3D tilt" title="Toggle 3D tilt">
      3D
    </PixelKey>
  </div>
);

/**
 * Bottom console panel. Labels are adapted from the reference layout to the
 * controls this product actually has.
 */
export const ConsoleBar: React.FC = () => {
  const {
    viewMode,
    setViewMode,
    beginReportPlacement,
    placingReport,
    setPlacingReport,
    resetTracker,
    startScan,
    trackerState,
    setMyReportsOpen,
    setAboutOpen,
    userLocation,
    categoryFilter,
    searchQuery,
  } = useTrackerStore();

  const isScanning = trackerState === 'SCANNING';
  const filtersActive = categoryFilter !== 'ALL' || searchQuery.trim().length > 0;

  return (
    <div
      className="relative z-40 px-2 py-2"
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

        <PixelButton
          tone={filtersActive ? 'cream' : 'green'}
          size="sm"
          onClick={resetTracker}
          title={filtersActive ? 'Clear active filters' : 'No filters active'}
        >
          {filtersActive ? 'CLEAR' : 'FILTER'}
        </PixelButton>

        <PixelButton tone="green" size="sm" onClick={() => setMyReportsOpen(true)}>
          ARCHIVE
        </PixelButton>

        <PixelButton tone="orange" size="sm" onClick={() => flyTo(userLocation, 14)}>
          CENTER
        </PixelButton>

        <PixelButton tone="orange" size="sm" disabled={isScanning} onClick={startScan}>
          {isScanning ? 'SCAN…' : 'RESCAN'}
        </PixelButton>
      </div>

      <button
        type="button"
        onClick={() => setAboutOpen(true)}
        className="block mx-auto mt-2 font-mono text-[9px] underline"
        style={{ color: '#8BA9C4' }}
      >
        Community reports, not verified. Call 112 in an emergency.
      </button>
    </div>
  );
};
