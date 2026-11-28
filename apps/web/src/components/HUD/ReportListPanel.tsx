import React from 'react';
import { useTrackerStore, filterReports } from '../../stores/useTrackerStore';
import { Loader2, Inbox, ChevronRight } from 'lucide-react';
import {
  formatRemaining,
  formatReportedAgo,
  getReportCategory,
  isExpiringSoon,
} from '@tn-spider-tracker/shared';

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
  } = useTrackerStore();

  const visible = filterReports(reports, { categoryFilter, searchQuery });

  const withDistance = visible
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
    <div className="w-full h-full bg-[#07111F] overflow-y-auto font-mono">
      <div className="sticky top-0 bg-[#0D2235] border-b-2 border-[#28A9D6] px-3 py-2 flex items-center justify-between z-10">
        <span className="font-arcade text-[11px] font-bold text-[#8DEBFF] uppercase tracking-wider">
          NEARBY REPORTS ({withDistance.length})
        </span>
        <button
          onClick={() => setViewMode('MAP')}
          className="text-[10px] font-arcade bg-[#164B8C] hover:bg-[#1C55A0] text-[#8DEBFF] border border-[#28A9D6] px-2 py-0.5 uppercase"
        >
          Back to map
        </button>
      </div>

      {loadError && (
        <div className="m-3 p-2 bg-[#9F2929]/30 border border-[#EF4B45] text-[11px] text-[#FF625A]">
          {loadError}
        </div>
      )}

      {isLoading && withDistance.length === 0 ? (
        <div className="p-8 flex flex-col items-center text-[#8BA9B8] text-xs space-y-2">
          <Loader2 className="w-5 h-5 animate-spin text-[#8DEBFF]" />
          <span>Loading reports…</span>
        </div>
      ) : withDistance.length === 0 ? (
        <div className="p-8 flex flex-col items-center text-center text-[#8BA9B8] text-xs space-y-2">
          <Inbox className="w-6 h-6 text-[#1C55A0]" />
          <span className="font-arcade text-[11px] text-[#8DEBFF]">NOTHING ACTIVE HERE</span>
          <span className="max-w-[16rem]">
            No one has reported anything in this area recently. Pan the map or be the first to
            report something.
          </span>
        </div>
      ) : (
        <ul className="divide-y divide-[#1C55A0]/40">
          {withDistance.map(({ report, distKm }) => {
            const category = getReportCategory(report.category);
            const selected = selectedReport?.id === report.id;
            const soon = isExpiringSoon(report.expiresAt);

            return (
              <li key={report.id}>
                <button
                  onClick={() => {
                    selectReport(report);
                    setViewMode('MAP');
                  }}
                  className={`w-full text-left px-3 py-2.5 flex items-center space-x-3 transition-all ${
                    selected ? 'bg-[#102B40]' : 'hover:bg-[#0B1728]'
                  }`}
                >
                  <span
                    className="w-9 h-9 flex items-center justify-center border flex-shrink-0 text-base"
                    style={{
                      borderColor: category.color,
                      backgroundColor: `${category.color}1A`,
                    }}
                  >
                    {category.icon}
                  </span>

                  <span className="flex-1 min-w-0">
                    <span
                      className="block font-arcade text-[11px] font-bold truncate"
                      style={{ color: category.color }}
                    >
                      {category.label}
                    </span>
                    {report.description && (
                      <span className="block text-[10px] text-[#8BA9B8] truncate">
                        {report.description}
                      </span>
                    )}
                    <span className="block text-[9px] text-[#536B78] mt-0.5">
                      {formatReportedAgo(report.createdAt)} ·{' '}
                      {distKm < 1
                        ? `${Math.round(distKm * 1000)} m`
                        : `${distKm.toFixed(1)} km`}
                      {report.isOwner && ' · yours'}
                    </span>
                  </span>

                  <span className="flex flex-col items-end flex-shrink-0 space-y-0.5">
                    <span
                      className={`text-[9px] font-bold ${
                        soon ? 'text-[#FF9F43]' : 'text-[#63D47A]'
                      }`}
                    >
                      {formatRemaining(report.expiresAt).replace('Active for another ', '')}
                    </span>
                    {(report.confirmCount ?? 0) > 0 && (
                      <span className="text-[9px] text-[#8BA9B8]">
                        {report.confirmCount} confirmed
                      </span>
                    )}
                    <ChevronRight className="w-3.5 h-3.5 text-[#1C55A0]" />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <p className="px-3 py-3 text-[9px] text-[#536B78] leading-relaxed border-t border-[#1C55A0]/40">
        All reports are submitted by community members, are not verified, and disappear
        automatically when they expire.
      </p>
    </div>
  );
};
