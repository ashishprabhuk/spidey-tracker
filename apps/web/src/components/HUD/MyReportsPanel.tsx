import React from 'react';
import { useTrackerStore } from '../../stores/useTrackerStore';
import {
  formatRemaining,
  formatReportedAgo,
  getReportCategory,
} from '@tn-spider-tracker/shared';
import { PIXEL } from '../../lib/pixelArt';
import { markerStyleFor } from '../../lib/markerState';
import { PixelBadge, PixelBottomSheet, PixelButton, PixelMarker } from '../pixel';

export const MyReportsPanel: React.FC = () => {
  const {
    reports,
    myReportsOpen,
    setMyReportsOpen,
    selectReport,
    endReport,
    setViewMode,
    beginReportPlacement,
  } = useTrackerStore();

  const mine = reports
    .filter((r) => r.isOwner)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <PixelBottomSheet
      open={myReportsOpen}
      onClose={() => setMyReportsOpen(false)}
      title="My reports"
    >
      {mine.length === 0 ? (
        <div className="flex flex-col items-center text-center gap-3 py-6">
          <p className="font-mono text-[11px] leading-relaxed max-w-xs" style={{ color: '#8BA9C4' }}>
            You have not reported anything yet. Mark something happening near you and it will
            show up here until it expires.
          </p>
          <PixelButton
            tone="red"
            size="sm"
            onClick={() => {
              setMyReportsOpen(false);
              beginReportPlacement();
            }}
          >
            REPORT SOMETHING
          </PixelButton>
        </div>
      ) : (
        <ul className="space-y-2">
          {mine.map((report) => {
            const category = getReportCategory(report.category);
            const state = markerStyleFor(report);
            const isActive = report.status === 'ACTIVE';

            return (
              <li key={report.id} className="px-well p-2.5 space-y-2">
                <div className="flex items-start gap-2.5">
                  <PixelMarker
                    categoryId={category.id}
                    body={state.body}
                    highlight={state.highlight}
                    size={30}
                    className="flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div
                      className="font-pixel text-[8px] uppercase truncate"
                      style={{ color: state.body }}
                    >
                      {category.label}
                    </div>
                    <div className="font-mono text-[9px] mt-1" style={{ color: '#8BA9C4' }}>
                      {formatReportedAgo(report.createdAt)}
                      {isActive && ` · ${formatRemaining(report.expiresAt)}`}
                    </div>
                  </div>
                  <PixelBadge
                    color={
                      isActive ? PIXEL.green : report.status === 'ENDED' ? PIXEL.orange : PIXEL.red
                    }
                  >
                    {report.status}
                  </PixelBadge>
                </div>

                {report.description && (
                  <p className="font-mono text-[10px] leading-snug" style={{ color: PIXEL.cream }}>
                    {report.description}
                  </p>
                )}

                <div className="flex gap-1.5">
                  <PixelButton
                    tone="ghost"
                    size="sm"
                    block
                    onClick={() => {
                      selectReport(report);
                      setViewMode('MAP');
                      setMyReportsOpen(false);
                    }}
                  >
                    SHOW ON MAP
                  </PixelButton>
                  {isActive && (
                    <PixelButton tone="red" size="sm" block onClick={() => endReport(report.id)}>
                      REMOVE
                    </PixelButton>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </PixelBottomSheet>
  );
};
