import React from 'react';
import { useTrackerStore, filterReports } from '../../stores/useTrackerStore';
import { getReportCategory } from '@tn-spider-tracker/shared';
import { PIXEL } from '../../lib/pixelArt';
import { PixelGlyph, PixelLcd, PixelPanelHeader, PixelStatusIndicator } from '../pixel';

/** Desktop-only readout summarising what is active in the current viewport. */
export const CommandPanel: React.FC = () => {
  const {
    reports,
    categoryFilter,
    searchQuery,
    isLoading,
    loadError,
    setCategoryFilter,
  } = useTrackerStore();

  const visible = filterReports(reports, { categoryFilter, searchQuery });
  const mine = reports.filter((r) => r.isOwner && r.status === 'ACTIVE').length;

  const breakdown = Object.entries(
    visible.reduce<Record<string, number>>((acc, report) => {
      acc[report.category] = (acc[report.category] || 0) + 1;
      return acc;
    }, {})
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return (
    <div className="px-panel-solid">
      <PixelPanelHeader
        title="This area"
        right={<PixelStatusIndicator label={loadError ? 'ERR' : isLoading ? 'SYNC' : 'OK'} online={!loadError} />}
      />

      <div className="p-3 space-y-2.5">
        {loadError && (
          <p
            className="font-mono text-[10px] p-2"
            style={{ background: '#3A1512', color: PIXEL.coral }}
          >
            {loadError}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2">
          <div className="px-well p-2 text-center">
            <div className="font-pixel text-[7px] uppercase mb-1.5" style={{ color: '#8BA9C4' }}>
              Active
            </div>
            <PixelLcd>{String(visible.length).padStart(2, '0')}</PixelLcd>
          </div>
          <div className="px-well p-2 text-center">
            <div className="font-pixel text-[7px] uppercase mb-1.5" style={{ color: '#8BA9C4' }}>
              Yours
            </div>
            <PixelLcd>{String(mine).padStart(2, '0')}</PixelLcd>
          </div>
        </div>

        {breakdown.length > 0 ? (
          <ul className="space-y-1">
            {breakdown.map(([id, count]) => {
              const category = getReportCategory(id);
              const active = categoryFilter === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => setCategoryFilter(active ? 'ALL' : category.id)}
                    aria-pressed={active}
                    className="w-full flex items-center justify-between gap-2 px-2 py-1.5"
                    style={{
                      background: active ? '#143067' : PIXEL.void,
                      boxShadow: `inset 0 0 0 2px ${active ? category.color : PIXEL.ink}`,
                    }}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <PixelGlyph categoryId={category.id} color={category.color} size={14} />
                      <span
                        className="font-mono text-[10px] truncate"
                        style={{ color: PIXEL.cream }}
                      >
                        {category.label}
                      </span>
                    </span>
                    <span className="font-pixel text-[8px]" style={{ color: category.color }}>
                      {count}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          !isLoading && (
            <p className="px-well font-mono text-[10px] leading-relaxed p-2" style={{ color: '#8BA9C4' }}>
              Nothing active here right now. Move the map to look elsewhere, or report
              something you can see.
            </p>
          )
        )}
      </div>
    </div>
  );
};
