import React, { useEffect, useState } from 'react';
import { useTrackerStore } from '../../stores/useTrackerStore';
import { MapPin, X, AlertTriangle, Trash2, Flag, ThumbsUp, Clock } from 'lucide-react';
import {
  REPORT_SEVERITIES,
  formatRemaining,
  formatReportedAgo,
  getReportCategory,
  isExpiringSoon,
  remainingPercent,
} from '@tn-spider-tracker/shared';
import { areVotesAvailable } from '../../services/reports.api';

export const ReportDetailPanel: React.FC = () => {
  const { selectedReport, selectReport, endReport, voteOnReport, userLocation } =
    useTrackerStore();

  // Re-render on a timer so relative times stay accurate.
  const [, setTick] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 15000);
    return () => clearInterval(interval);
  }, []);

  if (!selectedReport) return null;

  const report = selectedReport;
  const category = getReportCategory(report.category);
  const severity = REPORT_SEVERITIES.find((s) => s.id === report.severity);

  const isInactive = report.status !== 'ACTIVE';
  const expiringSoon = isExpiringSoon(report.expiresAt);
  const percent = remainingPercent(report.createdAt, report.expiresAt);

  const dLat = (report.latitude - userLocation.lat) * 111;
  const dLng =
    (report.longitude - userLocation.lng) * 111 * Math.cos(userLocation.lat * (Math.PI / 180));
  const distKm = Math.sqrt(dLat * dLat + dLng * dLng);
  const distanceLabel =
    distKm < 1 ? `${Math.round(distKm * 1000)} m away` : `${distKm.toFixed(1)} km away`;

  const confirmCount = report.confirmCount ?? 0;
  const flagCount = report.flagCount ?? 0;
  const showVoting = areVotesAvailable() && !report.isOwner && !isInactive;

  const handleRemove = () => {
    if (
      confirm('Remove this report?\n\nIt will disappear from the map for everyone right away.')
    ) {
      endReport(report.id);
    }
  };

  return (
    <div className="w-80 bg-[#0B1728]/95 backdrop-blur-md border-2 border-[#28A9D6] p-4 text-[#E8F7FF] shadow-[0_0_30px_rgba(40,169,214,0.4)] font-mono select-none pointer-events-auto">
      {/* Header */}
      <div className="flex items-start justify-between border-b border-[#1C55A0] pb-2 mb-3">
        <div className="flex items-center space-x-2">
          <span className="text-2xl leading-none">{category.icon}</span>
          <div>
            <h3
              className="text-sm font-arcade font-bold leading-tight"
              style={{ color: category.color }}
            >
              {category.label}
            </h3>
            <span className="text-[10px] text-[#8BA9B8]">
              {formatReportedAgo(report.createdAt)}
            </span>
          </div>
        </div>
        <button
          onClick={() => selectReport(null)}
          className="p-1 text-[#8BA9B8] hover:text-white border border-transparent hover:border-[#1C55A0]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-[11px] text-[#8BA9B8] mb-3">{category.summary}</p>

      {/* Badges */}
      <div className="flex items-center flex-wrap gap-2 mb-3">
        {severity && (
          <span
            className="text-[9px] font-arcade font-bold px-2 py-0.5 border"
            style={{
              color: category.color,
              borderColor: category.color,
              backgroundColor: `${category.color}22`,
            }}
          >
            {severity.label.toUpperCase()}
          </span>
        )}
        <span className="text-[9px] font-mono text-[#63D47A] flex items-center space-x-1">
          <MapPin className="w-3 h-3 text-[#FF9F43]" />
          <span>{distanceLabel}</span>
        </span>
      </div>

      {report.description && (
        <p className="text-xs text-[#E8F7FF] bg-[#07111F] p-2 border border-[#1C55A0]/60 mb-3 leading-relaxed">
          {report.description}
        </p>
      )}

      {/* Lifetime */}
      <div className="bg-[#07111F] p-2 border border-[#1C55A0] mb-3 space-y-1.5">
        <div className="flex justify-between items-center text-xs">
          <span className="flex items-center space-x-1 text-[#8BA9B8]">
            <Clock className="w-3.5 h-3.5 text-[#8DEBFF]" />
            <span>STATUS</span>
          </span>
          <span
            className={`font-arcade font-bold text-[11px] ${
              isInactive ? 'text-red-400' : expiringSoon ? 'text-[#FF9F43]' : 'text-[#63D47A]'
            }`}
          >
            {report.status === 'ENDED'
              ? 'REMOVED'
              : report.status === 'EXPIRED'
              ? 'EXPIRED'
              : formatRemaining(report.expiresAt).toUpperCase()}
          </span>
        </div>

        {!isInactive && (
          <div className="w-full h-1.5 bg-[#0B1728] border border-[#28A9D6]/60">
            <div
              className="h-full transition-all duration-500"
              style={{ width: `${percent}%`, backgroundColor: category.color }}
            />
          </div>
        )}
      </div>

      {/* Community feedback */}
      {(confirmCount > 0 || flagCount > 0 || showVoting) && (
        <div className="bg-[#07111F] p-2 border border-[#1C55A0] mb-3">
          <div className="flex items-center justify-between text-[10px] text-[#8BA9B8] mb-2">
            <span className="uppercase">Community</span>
            <span>
              {confirmCount} confirmed · {flagCount} flagged
            </span>
          </div>

          {showVoting && (
            <div className="flex items-center space-x-1.5">
              <button
                onClick={() => voteOnReport(report.id, 'CONFIRM')}
                className={`flex-1 py-1.5 text-[10px] font-arcade font-bold uppercase border flex items-center justify-center space-x-1 transition-all ${
                  report.myVote === 'CONFIRM'
                    ? 'bg-[#63D47A] text-black border-white'
                    : 'bg-[#0B1728] text-[#63D47A] border-[#63D47A]/60 hover:border-[#63D47A]'
                }`}
              >
                <ThumbsUp className="w-3 h-3" />
                <span>{report.myVote === 'CONFIRM' ? 'CONFIRMED' : 'STILL THERE'}</span>
              </button>
              <button
                onClick={() => voteOnReport(report.id, 'FLAG')}
                className={`flex-1 py-1.5 text-[10px] font-arcade font-bold uppercase border flex items-center justify-center space-x-1 transition-all ${
                  report.myVote === 'FLAG'
                    ? 'bg-[#FF9F43] text-black border-white'
                    : 'bg-[#0B1728] text-[#FF9F43] border-[#FF9F43]/60 hover:border-[#FF9F43]'
                }`}
              >
                <Flag className="w-3 h-3" />
                <span>{report.myVote === 'FLAG' ? 'FLAGGED' : 'NOT THERE'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Disclaimers */}
      <div className="text-[9px] text-[#FF9F43] bg-[#07111F] p-2 border border-[#FF9F43]/40 flex items-start space-x-1.5 mb-2">
        <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
        <span>
          Submitted by a community member. It is not verified and may be inaccurate or out of
          date. Do not rely on it for safety decisions.
        </span>
      </div>

      {category.notice && (
        <p className="text-[9px] text-[#8BA9B8] bg-[#07111F] p-2 border border-[#1C55A0] mb-3">
          {category.notice}
        </p>
      )}

      {/* Owner actions */}
      {report.isOwner && (
        <div className="pt-2 border-t border-[#1C55A0] space-y-2">
          <span className="text-[9px] bg-[#63D47A]/20 text-[#63D47A] border border-[#63D47A] px-1.5 py-0.5 font-bold inline-block">
            YOUR REPORT
          </span>
          {!isInactive && (
            <button
              onClick={handleRemove}
              className="w-full py-2 bg-[#EF4B45]/20 hover:bg-[#EF4B45] text-[#FF625A] hover:text-white border border-[#EF4B45] font-arcade font-bold text-xs uppercase tracking-wider flex items-center justify-center space-x-1.5 transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>REMOVE REPORT</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
