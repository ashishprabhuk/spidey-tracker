import React, { useMemo } from 'react';
import { useTrackerStore, filterReports } from '../../stores/useTrackerStore';
import { markerStyleFor } from '../../lib/markerState';
import { PIXEL } from '../../lib/pixelArt';

/** Range rings to choose from, in kilometres. */
const RANGES = [0.5, 1, 2, 5, 10, 25, 50, 100] as const;

const EARTH_KM = 111.32;

interface Blip {
  id: string;
  /** Position within the scope, in viewBox units. */
  x: number;
  y: number;
  color: string;
}

/**
 * Equirectangular offsets. Over a radar range of tens of kilometres the error
 * is far below one pixel on screen, and it avoids a trig-heavy haversine for
 * every report on every render.
 */
function offsetKm(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number }
): { east: number; north: number } {
  const north = (to.lat - from.lat) * EARTH_KM;
  const east = (to.lng - from.lng) * EARTH_KM * Math.cos((from.lat * Math.PI) / 180);
  return { east, north };
}

/**
 * A fixed-scope readout of what is around the user, independent of where the
 * map happens to be panned. It is deliberately non-interactive — at this size
 * a blip could never be a 44px target, so the map markers stay the only way
 * to open a report.
 */
export const PixelRadar: React.FC = () => {
  const { reports, categoryFilter, searchQuery, userLocation, locationState, placingReport } =
    useTrackerStore();

  const visible = filterReports(reports, { categoryFilter, searchQuery });

  const { blips, range, offscreen } = useMemo(() => {
    const measured = visible.map((report) => {
      const { east, north } = offsetKm(userLocation, {
        lat: report.latitude,
        lng: report.longitude,
      });
      return { report, east, north, distance: Math.hypot(east, north) };
    });

    // Smallest ring that still holds everything nearby, so a single far-off
    // report cannot collapse the rest into the centre dot.
    const sorted = [...measured].sort((a, b) => a.distance - b.distance);
    const cutoff = sorted.length
      ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.9))].distance
      : 0;
    const chosen = RANGES.find((r) => r >= cutoff) ?? RANGES[RANGES.length - 1];

    const within = measured.filter((m) => m.distance <= chosen);

    return {
      range: chosen,
      offscreen: measured.length - within.length,
      blips: within.map<Blip>(({ report, east, north }) => ({
        id: report.id,
        // North is up, so the screen y axis is inverted.
        x: 50 + (east / chosen) * 42,
        y: 50 - (north / chosen) * 42,
        color: markerStyleFor(report).body,
      })),
    };
  }, [visible, userLocation]);

  // Hidden while picking a spot (the map must be unobstructed) and on short
  // viewports, where the console bar and search bar already claim the space.
  if (placingReport) return null;

  const rangeLabel = range < 1 ? `${range * 1000} m` : `${range} km`;
  const located = locationState === 'granted';

  return (
    <div
      className="w-[108px] sm:w-[128px] select-none pointer-events-none [@media(max-height:620px)]:hidden"
      role="img"
      aria-label={
        located
          ? `Radar: ${blips.length} reports within ${rangeLabel} of you.`
          : 'Radar inactive — location not shared.'
      }
    >
      <div className="px-panel-solid">
        <div
          className="flex items-center justify-between px-1.5 py-1 gap-1"
          style={{ background: PIXEL.navy }}
        >
          <span className="font-pixel text-[8px] uppercase" style={{ color: PIXEL.ice }}>
            Radar
          </span>
          <span className="font-pixel text-[8px]" style={{ color: PIXEL.mint }}>
            {located ? rangeLabel : '—'}
          </span>
        </div>

        <div className="p-1">
          <svg
            viewBox="0 0 100 100"
            className="w-full h-auto block"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <rect width="100" height="100" fill={PIXEL.void} />

            {/* Range rings */}
            {[14, 28, 42].map((r) => (
              <circle
                key={r}
                cx="50"
                cy="50"
                r={r}
                fill="none"
                stroke={PIXEL.cyan}
                strokeOpacity={r === 42 ? 0.55 : 0.25}
                strokeWidth="1"
              />
            ))}

            {/* Crosshairs */}
            <line x1="50" y1="8" x2="50" y2="92" stroke={PIXEL.cyan} strokeOpacity="0.2" />
            <line x1="8" y1="50" x2="92" y2="50" stroke={PIXEL.cyan} strokeOpacity="0.2" />

            {located && (
              <>
                {/* Sweep. The gradient fades the trailing edge so the leading
                    edge reads as the current bearing. */}
                <defs>
                  <linearGradient id="px-radar-sweep-fill" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor={PIXEL.mint} stopOpacity="0" />
                    <stop offset="100%" stopColor={PIXEL.mint} stopOpacity="0.45" />
                  </linearGradient>
                </defs>
                <g className="px-radar-sweep" style={{ transformOrigin: '50px 50px' }}>
                  <path
                    d="M50 50 L50 8 A42 42 0 0 1 79.7 20.3 Z"
                    fill="url(#px-radar-sweep-fill)"
                  />
                  <line x1="50" y1="50" x2="50" y2="8" stroke={PIXEL.mint} strokeWidth="1" />
                </g>

                {/* Blips, 4x4 so they stay visible at 108px wide */}
                {blips.map((blip) => (
                  <rect
                    key={blip.id}
                    x={blip.x - 2}
                    y={blip.y - 2}
                    width="4"
                    height="4"
                    fill={blip.color}
                    stroke={PIXEL.ink}
                    strokeWidth="1"
                  />
                ))}

                {/* The user, always dead centre */}
                <rect
                  x="47"
                  y="47"
                  width="6"
                  height="6"
                  fill={PIXEL.ice}
                  stroke={PIXEL.ink}
                  strokeWidth="1"
                />
              </>
            )}
          </svg>
        </div>

        <div
          className="px-1.5 py-1 font-pixel text-[8px] uppercase text-center"
          style={{ background: PIXEL.navy, color: located ? PIXEL.cream : '#8BA9C4' }}
        >
          {located ? (
            <>
              {blips.length} near{offscreen > 0 && <span style={{ color: PIXEL.orange }}> +{offscreen}</span>}
            </>
          ) : (
            'No fix'
          )}
        </div>
      </div>
    </div>
  );
};
