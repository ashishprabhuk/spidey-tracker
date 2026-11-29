import React from 'react';
import { useTrackerStore, filterReports } from '../../stores/useTrackerStore';
import { REPORT_CATEGORIES } from '@tn-spider-tracker/shared';
import { PIXEL } from '../../lib/pixelArt';
import { PixelButton, PixelDialog, PixelGlyph } from '../pixel';

/**
 * The filter sheet behind the console's FILTER key.
 *
 * Report filtering lives here, separate from the search box in the header:
 * that box navigates to a place, and when the two shared one piece of state,
 * searching for a city filtered every report off the map.
 */
export const FilterPanel: React.FC = () => {
  const {
    filterOpen,
    setFilterOpen,
    categoryFilter,
    setCategoryFilter,
    textFilter,
    setTextFilter,
    clearFilters,
    reports,
  } = useTrackerStore();

  // Live count, so the effect of a choice is visible before closing.
  const matching = filterReports(reports, { categoryFilter, textFilter }).length;
  const anyActive = categoryFilter !== 'ALL' || textFilter.trim().length > 0;

  return (
    <PixelDialog
      open={filterOpen}
      onClose={() => setFilterOpen(false)}
      title="Filter reports"
      footer={
        <div className="grid grid-cols-2 gap-2">
          <PixelButton
            tone="cream"
            size="sm"
            disabled={!anyActive}
            onClick={clearFilters}
          >
            CLEAR ALL
          </PixelButton>
          <PixelButton tone="green" size="sm" onClick={() => setFilterOpen(false)}>
            SHOW {matching}
          </PixelButton>
        </div>
      }
    >
      <div className="space-y-3">
        <section className="px-well p-2.5">
          <h3 className="font-pixel text-[9px] uppercase mb-2" style={{ color: PIXEL.cyan }}>
            Kind of report
          </h3>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryFilter('ALL')}
              aria-pressed={categoryFilter === 'ALL'}
              className={`px-btn px-tap font-pixel text-[9px] col-span-2 ${
                categoryFilter === 'ALL' ? 'px-btn-cream' : 'px-btn-ghost'
              }`}
            >
              EVERYTHING
            </button>

            {REPORT_CATEGORIES.map((cat) => {
              const selected = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  aria-pressed={selected}
                  className="px-btn px-tap font-pixel text-[9px] gap-1.5 justify-start px-2"
                  style={{
                    background: selected ? cat.color : '#143067',
                    color: selected ? PIXEL.ink : PIXEL.ice,
                  }}
                >
                  <PixelGlyph
                    categoryId={cat.id}
                    color={selected ? PIXEL.ink : cat.color}
                    size={12}
                  />
                  <span className="truncate">{cat.shortLabel.toUpperCase()}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="px-well p-2.5">
          <label
            htmlFor="report-text-filter"
            className="block font-pixel text-[9px] uppercase mb-2"
            style={{ color: PIXEL.cyan }}
          >
            Words in the report
          </label>
          <input
            id="report-text-filter"
            type="text"
            value={textFilter}
            onChange={(e) => setTextFilter(e.target.value)}
            placeholder="e.g. junction, flyover, signal"
            className="w-full p-2 font-mono text-[11px] outline-none"
            style={{
              background: PIXEL.void,
              color: PIXEL.cream,
              boxShadow: `inset 0 0 0 2px ${PIXEL.ink}, 0 0 0 2px ${PIXEL.navy}`,
            }}
          />
          <p className="font-mono text-[9px] mt-1.5" style={{ color: '#8BA9C4' }}>
            Matches the report's type and details. To move the map to another
            place, use the search box at the top instead.
          </p>
        </section>

        {matching === 0 && (
          <p
            className="font-mono text-[10px] leading-relaxed text-center"
            style={{ color: PIXEL.orange }}
          >
            Nothing matches these filters right now.
          </p>
        )}
      </div>
    </PixelDialog>
  );
};
