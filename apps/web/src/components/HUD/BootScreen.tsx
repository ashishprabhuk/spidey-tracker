import React, { useEffect, useState } from 'react';
import { useTrackerStore } from '../../stores/useTrackerStore';
import { sound } from '../../lib/sound';
import { PIXEL } from '../../lib/pixelArt';
import { PixelButton, PixelEmblem, PixelStatusIndicator } from '../pixel';

const STEPS = [
  { at: 0, label: 'CONNECTING…' },
  { at: 25, label: 'LOADING MAP…' },
  { at: 55, label: 'FETCHING REPORTS…' },
  { at: 85, label: 'PREPARING AREA…' },
  { at: 100, label: 'READY.' },
];

export const BootScreen: React.FC = () => {
  const { booted, setBooted, addLog, requestUserLocation, locationState, locationAccuracy } =
    useTrackerStore();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (booted) return;
    const interval = setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 100 : prev + 5));
    }, 70);
    return () => clearInterval(interval);
  }, [booted]);

  if (booted) return null;

  const asking = locationState === 'requesting';
  const located = locationState === 'granted';
  const refused = locationState === 'denied' || locationState === 'unavailable';

  const step = [...STEPS].reverse().find((s) => progress >= s.at)?.label ?? STEPS[0].label;
  const segments = 20;
  const filled = Math.round((progress / 100) * segments);

  /**
   * Ask for location here rather than after the map appears, so the map's
   * first painted view is already the user's own area. The permission prompt
   * is raised from this tap, never on page load.
   */
  const locateAndLaunch = async () => {
    sound.playClick();
    const position = await requestUserLocation();
    if (!position) return; // Denied — leave the choice on screen.
    sound.playTargetLock();
    setBooted(true);
    addLog('READY — SHOWING REPORTS NEAR YOU', 'success');
  };

  const launchWithoutLocation = () => {
    sound.playTargetLock();
    setBooted(true);
    addLog('OPENED WITHOUT LOCATION — PAN THE MAP TO YOUR AREA', 'warn');
  };

  return (
    <div
      className="fixed inset-0 z-critical flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto px-safe-b"
      style={{ background: PIXEL.void }}
      role="dialog"
      aria-modal="true"
      aria-label="SpideyTracker start"
    >
      <div className="absolute inset-0 px-map-grid opacity-40 pointer-events-none" />

      {/* my-auto keeps it centred when it fits and lets it scroll when it
          does not, instead of clipping the buttons off a short screen. */}
      <div className="relative w-full max-w-sm px-panel-solid my-auto">
        <div
          className="flex items-center gap-3.5 px-3 py-3"
          style={{ background: PIXEL.navy, boxShadow: `inset 0 -4px 0 0 ${PIXEL.ink}` }}
        >
          <PixelEmblem size={52} />
          <div>
            <h1 className="font-pixel text-sm leading-none" style={{ color: PIXEL.ice }}>
              SPIDEY<span style={{ color: PIXEL.orange }}>TRACKER</span>
            </h1>
            <p className="font-mono text-[11px] mt-1.5" style={{ color: '#8BA9C4' }}>
              Live community reports · India
            </p>
          </div>
        </div>

        <div className="p-4 space-y-4">
          <p className="font-mono text-[11px] leading-relaxed" style={{ color: PIXEL.cream }}>
            See what is happening around you right now — traffic, closures, waterlogging and
            other temporary conditions reported by people nearby. Everything expires on its own.
          </p>

          <div className="grid grid-cols-2 gap-2">
            <div className="px-well p-2">
              <PixelStatusIndicator label="NETWORK" />
            </div>
            <div className="px-well p-2">
              <PixelStatusIndicator label="NO SIGN-IN" />
            </div>
          </div>

          {/* Segmented pixel progress bar */}
          <div>
            <div className="flex items-center justify-between font-pixel text-[9px] uppercase mb-2">
              <span style={{ color: '#8BA9C4' }}>{step}</span>
              <span style={{ color: PIXEL.mint }}>{progress}%</span>
            </div>
            <div
              className="flex gap-[2px] p-1"
              style={{ background: '#0A1A3F', boxShadow: `0 0 0 3px ${PIXEL.ink}` }}
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Loading"
            >
              {Array.from({ length: segments }).map((_, i) => (
                <span
                  key={i}
                  className="flex-1 h-3"
                  style={{ background: i < filled ? PIXEL.cyan : '#17336B' }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <PixelButton
              tone="orange"
              block
              disabled={asking}
              onClick={locateAndLaunch}
            >
              {asking ? 'LOCATING…' : located ? 'OPEN THE MAP' : 'USE MY LOCATION'}
            </PixelButton>

            <PixelButton tone="cream" block size="sm" onClick={launchWithoutLocation}>
              {refused ? 'OPEN THE MAP ANYWAY' : 'Browse without location'}
            </PixelButton>
          </div>

          <p
            className="font-mono text-[10px] text-center leading-relaxed"
            style={{ color: refused ? PIXEL.orange : '#8BA9C4' }}
            role="status"
          >
            {refused
              ? 'No location — the map will open on a default area. You can still pan to where you are, and pick spots by hand.'
              : located
                ? `Located to within about ${locationAccuracy ?? '—'}m. Opening there.`
                : 'Used once, to centre the map. Your position is never shared or stored — only a spot you choose for a report is published.'}
          </p>

          <p className="font-mono text-[9px] text-center leading-relaxed" style={{ color: '#6E8FC4' }}>
            Reports are submitted by the community and are not verified. Not an emergency
            service — call 112 in an emergency.
          </p>
        </div>
      </div>
    </div>
  );
};
