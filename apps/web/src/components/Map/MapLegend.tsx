import React, { useState } from 'react';
import { MARKER_STATES } from '../../lib/markerState';
import { PIXEL } from '../../lib/pixelArt';
import { PixelMarker } from '../pixel';

/**
 * Marker colours carry meaning, so the map always offers a way to read them.
 * Collapsed by default to keep the map dominant.
 */
export const MapLegend: React.FC = () => {
  const [open, setOpen] = useState(false);

  return (
    <div className="absolute bottom-2 left-2 z-20 max-w-[15rem]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="px-btn px-btn-ghost font-pixel text-[7px] px-2 py-1.5"
      >
        {open ? 'HIDE KEY' : 'MARKER KEY'}
      </button>

      {open && (
        <div
          className="mt-1 p-2 space-y-1.5"
          style={{ background: PIXEL.void, boxShadow: `0 0 0 3px ${PIXEL.ink}` }}
        >
          {MARKER_STATES.map((state) => (
            <div key={state.id} className="flex items-start gap-2">
              <PixelMarker
                categoryId="OTHER"
                body={state.body}
                highlight={state.highlight}
                size={18}
                className="flex-shrink-0 mt-0.5"
              />
              <div className="min-w-0">
                <div className="font-pixel text-[7px] uppercase" style={{ color: state.body }}>
                  {state.label}
                </div>
                <div className="font-mono text-[9px] leading-snug" style={{ color: PIXEL.ice }}>
                  {state.meaning}
                </div>
              </div>
            </div>
          ))}

          <p
            className="font-mono text-[9px] leading-snug pt-1.5"
            style={{ color: PIXEL.cream, borderTop: `2px solid ${PIXEL.navy}` }}
          >
            The symbol inside each marker shows what kind of report it is. Nothing here is
            officially verified.
          </p>
        </div>
      )}
    </div>
  );
};
