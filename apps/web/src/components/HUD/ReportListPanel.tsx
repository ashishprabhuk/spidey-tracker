import React from 'react';
import { useTrackerStore, filterReports } from '../../stores/useTrackerStore';
import {
  formatRemaining,
  formatReportedAgo,
  getReportCategory,
  isExpiringSoon,
} from '@tn-spider-tracker/shared';
import { PIXEL } from '../../lib/pixelArt';
import { markerStyleFor } from '../../lib/markerState';
import { PixelButton, PixelLoader, PixelMarker, PixelPanelHeader, PixelEmblem } from '../pixel';

export const ReportListPanel: React.FC = () => {
  const {
    reports,
    categoryFilter,
    searchQuery,
    selectReport,
    selectedReport,
    userLocation,
    isLoading,
    loadError,
    setViewMode,
    beginReportPlacement,
  } = useTrackerStore();

  const visible = filterReports(reports, { categoryFilter, searchQuery });

  const sorted = visible
    .map((report) => {
      const dLat = (report.latitude - userLocation.lat) * 111;
      const dLng =
        (report.longitude - userLocation.lng) *
        111 *
        Math.cos(userLocation.lat * (Math.PI / 180));
      return { report, distKm: Math.sqrt(dLat * dLat + dLng * dLng) };
    })
    .sort((a, b) => a.distKm - b.distKm);

  return (
    <div className="w-full h-full overflow-y-auto" style={{ background: PIXEL.void }}>
      <div className="sticky top-0 z-10">
        <PixelPanelHeader
          title={`Nearby · ${sorted.length}`}
          right={
            <button
              type="button"
              onClick={() => setViewMode('MAP')}
              className="font-pixel text-[7px] uppercase underline"
              style={{ color: PIXEL.ink }}
            >
              Back to map
            </button>
          }
        />
      </div>

      {loadError && (
        <p
          className="m-2 p-2 font-mono text-[10px]"
          style={{ background: '#3A1512', color: PIXEL.coral, boxShadow: `0 0 0 2px ${PIXEL.ink}` }}
        >
          {loadError}
        </p>
      )}

      {isLoading && sorted.length === 0 ? (
        <PixelLoader label="Loading reports" />
      ) : sorted.length === 0 ? (
        <div className="flex flex-col items-center text-center gap-3 px-6 py-10">
          <PixelEmblem size={44} />
          <p className="font-pixel text-[9px] uppercase" style={{ color: PIXEL.ice }}>
            Nothing active here
          </p>
          <p className="font-mono text-[11px] leading-relaxed max-w-xs" style={{ color: '#8BA9C4' }}>
            No one has reported anything in this area recently. Move the map, or be the first
            to mark something.
          </p>
          <PixelButton tone="red" size="sm" onClick={beginReportPlacement}>
            REPORT SOMETHING
          </PixelButton>
        </div>
      ) : (
        <ul>
          {sorted.map(({ report, distKm }) => {
            const category = getReportCategory(report.category);
            const state = markerStyleFor(report);
            const selected = selectedReport?.id === report.id;
            const soon = isExpiringSoon(report.expiresAt);

            return (
              <li key={report.id}>
                <button
                  type="button"
                  onClick={() => {
                    selectReport(report);
                    setViewMode('MAP');
                  }}
                  className="w-full text-left px-3 py-2.5 flex items-center gap-3"
                  style={{
                    background: selected ? '#143067' : 'transparent',
                    boxShadow: `inset 0 -2px 0 0 ${PIXEL.navy}`,
                  }}
                >
                  <PixelMarker
                    categoryId={category.id}
                    body={state.body}
                    highlight={state.highlight}
                    size={32}
                    className="flex-shrink-0"
                  />

                  <span className="flex-1 min-w-0">
                    <span
                      className="block font-pixel text-[8px] uppercase truncate"
                      style={{ color: state.body }}
                    >
                      {category.label}
                    </span>
                    {report.description && (
                      <span
                        className="block font-mono text-[10px] truncate mt-0.5"
                        style={{ color: PIXEL.cream }}
                      >
                        {report.description}
                      </span>
                    )}
                    <span className="block font-mono text-[9px] mt-0.5" style={{ color: '#8BA9C4' }}>
                      {formatReportedAgo(report.createdAt)} ·{' '}
                      {distKm < 1 ? `${Math.round(distKm * 1000)} m` : `${distKm.toFixed(1)} km`}
                      {report.isOwner && ' · yours'}
                      {(report.confirmCount ?? 0) > 0 && ` · ${report.confirmCount} confirmed`}
                    </span>
                  </span>

                  <span
                    className="font-pixel text-[7px] uppercase flex-shrink-0 text-right max-w-[5.5rem]"
                    style={{ color: soon ? PIXEL.orange : PIXEL.mint }}
                  >
                    {formatRemaining(report.expiresAt).replace('Active for another ', '')}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <p className="px-3 py-4 font-mono text-[9px] leading-relaxed" style={{ color: '#6E8FC4' }}>
        All reports are submitted by community members, are not verified, and disappear
        automatically when they expire.
      </p>
    </div>
  );
};
