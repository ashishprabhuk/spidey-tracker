import React from 'react';
import { useTrackerStore } from '../../stores/useTrackerStore';
import { MARKER_STATES } from '../../lib/markerState';
import { PIXEL } from '../../lib/pixelArt';
import { PixelDialog, PixelGlyph, PixelMarker } from '../pixel';
import { REPORT_CATEGORIES } from '@tn-spider-tracker/shared';

/**
 * Marker colours carry meaning, so the key is always reachable. It lives in a
 * dialog rather than a floating map corner, which keeps it readable on phones
 * and removes a whole class of overlap with the map rails.
 */
export const LegendDialog: React.FC = () => {
  const { legendOpen, setLegendOpen } = useTrackerStore();

  return (
    <PixelDialog
      open={legendOpen}
      onClose={() => setLegendOpen(false)}
      title="Marker key"
    >
      <div className="space-y-3">
        <section className="px-well p-2.5">
          <h3 className="font-pixel text-[9px] uppercase mb-2" style={{ color: PIXEL.cyan }}>
            Colour = status
          </h3>
          <ul className="space-y-2">
            {MARKER_STATES.map((state) => (
              <li key={state.id} className="flex items-start gap-2.5">
                <PixelMarker
                  categoryId="OTHER"
                  body={state.body}
                  highlight={state.highlight}
                  size={24}
                  className="mt-0.5"
                />
                <span
                  className="font-mono text-[11px] leading-relaxed"
                  style={{ color: PIXEL.cream }}
                >
                  <strong style={{ color: state.body }}>{state.label}</strong> — {state.meaning}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="px-well p-2.5">
          <h3 className="font-pixel text-[9px] uppercase mb-2" style={{ color: PIXEL.cyan }}>
            Symbol = kind of report
          </h3>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-2">
            {REPORT_CATEGORIES.map((category) => (
              <li key={category.id} className="flex items-center gap-2 min-w-0">
                <PixelGlyph categoryId={category.id} color={category.color} size={18} />
                <span
                  className="font-mono text-[10px] leading-snug break-words"
                  style={{ color: PIXEL.cream }}
                >
                  {category.label}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="px-well p-2.5">
          <h3 className="font-pixel text-[9px] uppercase mb-2" style={{ color: PIXEL.cyan }}>
            The radar
          </h3>
          <p className="font-mono text-[11px] leading-relaxed" style={{ color: PIXEL.cream }}>
            Bottom-left of the map. You are the pale square at the centre, north is up, and
            each blip is a live report coloured by the same status scale above. The range
            shown in its corner adjusts to whatever is nearby, so it keeps showing reports
            even after you pan the map somewhere else.
          </p>
        </section>

        <p className="font-mono text-[10px] leading-relaxed" style={{ color: '#8BA9C4' }}>
          Nothing on this map is officially verified. "Backed by others" only means another
          person said the report was still accurate.
        </p>
      </div>
    </PixelDialog>
  );
};
