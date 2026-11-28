import React, { useEffect, useState } from 'react';
import { useTrackerStore } from '../../stores/useTrackerStore';
import {
  REPORT_SEVERITIES,
  formatRemaining,
  formatReportedAgo,
  getReportCategory,
  isExpiringSoon,
  remainingPercent,
} from '@tn-spider-tracker/shared';
import { areVotesAvailable } from '../../services/reports.api';
import { PIXEL } from '../../lib/pixelArt';
import { markerStyleFor } from '../../lib/markerState';
import { PixelBadge, PixelButton, PixelMarker, PixelPanelHeader } from '../pixel';

export const ReportDetailPanel: React.FC<{ embedded?: boolean }> = ({ embedded }) => {
  const { selectedReport, selectReport, endReport, voteOnReport, userLocation } =
    useTrackerStore();

  // Keeps relative timestamps honest without a full re-render loop.
  const [, setTick] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 15000);
    return () => clearInterval(interval);
  }, []);

  if (!selectedReport) return null;

  const report = selectedReport;
  const category = getReportCategory(report.category);
  const state = markerStyleFor(report);
  const severity = REPORT_SEVERITIES.find((s) => s.id === report.severity);

  const isInactive = report.status !== 'ACTIVE';
  const soon = isExpiringSoon(report.expiresAt);
  const percent = remainingPercent(report.createdAt, report.expiresAt);

  const dLat = (report.latitude - userLocation.lat) * 111;
  const dLng =
    (report.longitude - userLocation.lng) * 111 * Math.cos(userLocation.lat * (Math.PI / 180));
  const distKm = Math.sqrt(dLat * dLat + dLng * dLng);
  const distance = distKm < 1 ? `${Math.round(distKm * 1000)} M AWAY` : `${distKm.toFixed(1)} KM AWAY`;

  const confirmCount = report.confirmCount ?? 0;
  const flagCount = report.flagCount ?? 0;
  const canVote = areVotesAvailable() && !report.isOwner && !isInactive;

  const remove = () => {
    if (confirm('Remove this report?\n\nIt disappears from the map for everyone right away.')) {
      endReport(report.id);
    }
  };

  const body = (
    <div className="space-y-2.5">
      {/* Identity */}
      <div className="flex items-start gap-2.5">
        <PixelMarker
          categoryId={category.id}
          body={state.body}
          highlight={state.highlight}
          size={40}
          className="flex-shrink-0"
        />
        <div className="min-w-0">
          <h3 className="font-pixel text-[10px] leading-snug" style={{ color: state.body }}>
            {category.label}
          </h3>
          <p className="font-mono text-[10px] mt-1" style={{ color: '#8BA9C4' }}>
            {category.summary}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <PixelBadge color={state.body}>{state.label}</PixelBadge>
        {severity && <PixelBadge color={PIXEL.navy} textColor={PIXEL.ice}>{severity.label}</PixelBadge>}
        <PixelBadge color={PIXEL.navy} textColor={PIXEL.mint}>{distance}</PixelBadge>
      </div>

      {report.description && (
        <p
          className="px-well font-mono text-[11px] leading-relaxed p-2"
          style={{ color: PIXEL.cream }}
        >
          {report.description}
        </p>
      )}

      {/* Lifetime */}
      <div className="px-well p-2 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-pixel text-[7px] uppercase" style={{ color: '#8BA9C4' }}>
            {formatReportedAgo(report.createdAt)}
          </span>
          <span
            className="font-pixel text-[7px] uppercase text-right"
            style={{
              color: isInactive ? PIXEL.coral : soon ? PIXEL.orange : PIXEL.mint,
            }}
          >
            {report.status === 'ENDED'
              ? 'Removed'
              : report.status === 'EXPIRED'
              ? 'Expired'
              : formatRemaining(report.expiresAt)}
          </span>
        </div>

        {!isInactive && (
          <div
            className="h-2 w-full"
            style={{ background: '#0A1A3F', boxShadow: `inset 0 0 0 2px ${PIXEL.ink}` }}
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Remaining lifetime"
          >
            <div className="h-full" style={{ width: `${percent}%`, background: state.body }} />
          </div>
        )}
      </div>

      {/* Community */}
      {(canVote || confirmCount > 0 || flagCount > 0) && (
        <div className="px-well p-2 space-y-2">
          <div className="flex items-center justify-between font-pixel text-[7px] uppercase">
            <span style={{ color: '#8BA9C4' }}>Community</span>
            <span style={{ color: PIXEL.ice }}>
              {confirmCount} yes / {flagCount} no
            </span>
          </div>

          {canVote && (
            <div className="grid grid-cols-2 gap-1.5">
              <PixelButton
                tone={report.myVote === 'CONFIRM' ? 'green' : 'ghost'}
                size="sm"
                onClick={() => voteOnReport(report.id, 'CONFIRM')}
              >
                STILL THERE
              </PixelButton>
              <PixelButton
                tone={report.myVote === 'FLAG' ? 'orange' : 'ghost'}
                size="sm"
                onClick={() => voteOnReport(report.id, 'FLAG')}
              >
                NOT THERE
              </PixelButton>
            </div>
          )}
        </div>
      )}

      {/* Disclaimers */}
      <p
        className="font-mono text-[9px] leading-snug p-2"
        style={{ background: '#3A1512', color: PIXEL.coral, boxShadow: `0 0 0 2px ${PIXEL.ink}` }}
      >
        Submitted by a community member and not verified. It may be inaccurate or out of date —
        do not rely on it for safety decisions.
      </p>

      {category.notice && (
        <p className="font-mono text-[9px] leading-snug px-well p-2" style={{ color: '#8BA9C4' }}>
          {category.notice}
        </p>
      )}

      {report.isOwner && (
        <div className="space-y-2 pt-1">
          <PixelBadge color={PIXEL.green}>Your report</PixelBadge>
          {!isInactive && (
            <PixelButton tone="red" size="sm" block onClick={remove}>
              REMOVE REPORT
            </PixelButton>
          )}
        </div>
      )}
    </div>
  );

  if (embedded) return body;

  return (
    <div className="px-panel-solid">
      <PixelPanelHeader
        title="Report"
        accent={state.body}
        right={
          <button
            type="button"
            onClick={() => selectReport(null)}
            aria-label="Close report"
            className="font-pixel text-[10px] leading-none px-1"
            style={{ color: PIXEL.ink }}
          >
            X
          </button>
        }
      />
      <div className="p-3">{body}</div>
    </div>
  );
};
