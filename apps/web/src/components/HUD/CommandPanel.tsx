import React from 'react';
import { useTrackerStore, filterReports } from '../../stores/useTrackerStore';
import { RefreshCw, RotateCcw, SlidersHorizontal, List, Loader2 } from 'lucide-react';
import { getReportCategory } from '@tn-spider-tracker/shared';

export const CommandPanel: React.FC = () => {
  const {
    trackerState,
    startScan,
    resetTracker,
    reports,
    categoryFilter,
    searchQuery,
    isLoading,
    loadError,
    setViewMode,
    selectReport,
  } = useTrackerStore();

  const isScanning = trackerState === 'SCANNING';
  const visible = filterReports(reports, { categoryFilter, searchQuery });
  const mine = reports.filter((r) => r.isOwner && r.status === 'ACTIVE').length;

  // Top categories in view, so the panel says something useful about the area.
  const breakdown = Object.entries(
    visible.reduce<Record<string, number>>((acc, report) => {
      acc[report.category] = (acc[report.category] || 0) + 1;
      return acc;
    }, {})
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  return (
    <div className="bg-[#0D2235] border-2 border-[#28A9D6] p-3 text-[#E8F7FF] cyber-box shadow-[0_4px_20px_rgba(0,0,0,0.5)]">
      <div className="flex items-center justify-between border-b-2 border-[#1C55A0] pb-2 mb-3">
        <div className="flex items-center space-x-2">
          <SlidersHorizontal className="w-4 h-4 text-[#8DEBFF]" />
          <h2 className="font-arcade text-xs font-bold text-[#8DEBFF] tracking-wider uppercase">
            THIS AREA
          </h2>
        </div>
        {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#8DEBFF]" />}
      </div>

      {loadError && (
        <div className="mb-3 p-2 bg-[#9F2929]/30 border border-[#EF4B45] text-[10px] text-[#FF625A]">
          {loadError}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 mb-3">
        <div className="bg-[#07111F] p-2 border border-[#1C55A0] text-center">
          <div className="text-[9px] text-[#8BA9B8] uppercase">Active now</div>
          <div className="text-lg font-bold text-[#63D47A]">{visible.length}</div>
        </div>
        <div className="bg-[#07111F] p-2 border border-[#1C55A0] text-center">
          <div className="text-[9px] text-[#8BA9B8] uppercase">Yours</div>
          <div className="text-lg font-bold text-[#8DEBFF]">{mine}</div>
        </div>
      </div>

      {breakdown.length > 0 && (
        <ul className="space-y-1 mb-3">
          {breakdown.map(([id, count]) => {
            const category = getReportCategory(id);
            return (
              <li
                key={id}
                className="flex items-center justify-between bg-[#07111F] border border-[#1C55A0]/60 px-2 py-1 text-[10px]"
              >
                <span className="flex items-center space-x-1.5 min-w-0">
                  <span>{category.icon}</span>
                  <span className="truncate" style={{ color: category.color }}>
                    {category.label}
                  </span>
                </span>
                <strong className="text-[#E8F7FF] ml-2">{count}</strong>
              </li>
            );
          })}
        </ul>
      )}

      {visible.length === 0 && !isLoading && (
        <p className="text-[10px] text-[#8BA9B8] bg-[#07111F] border border-[#1C55A0] p-2 mb-3 leading-relaxed">
          Nothing active here right now. Pan the map to look elsewhere, or report something
          you can see.
        </p>
      )}

      <div className="space-y-2">
        <button
          onClick={startScan}
          disabled={isScanning}
          className={`w-full py-2.5 px-3 border-2 font-arcade font-bold text-xs uppercase tracking-wider flex items-center justify-center space-x-2 transition-all ${
            isScanning
              ? 'bg-[#FF9F43]/20 border-[#FF9F43] text-[#FF9F43] cursor-not-allowed animate-pulse'
              : 'bg-[#164B8C] hover:bg-[#1C55A0] text-[#8DEBFF] border-[#28A9D6] active:scale-[0.98]'
          }`}
        >
          <RefreshCw className={`w-4 h-4 ${isScanning ? 'animate-spin' : ''}`} />
          <span>{isScanning ? 'SCANNING…' : 'REFRESH THIS AREA'}</span>
        </button>

        <button
          onClick={() => {
            selectReport(null);
            setViewMode('LIST');
          }}
          className="w-full py-1.5 px-3 bg-[#0B1728] hover:bg-[#102B40] border border-[#1C55A0] hover:border-[#8DEBFF] text-[#8BA9B8] hover:text-[#8DEBFF] font-mono text-xs uppercase flex items-center justify-center space-x-1.5 transition-all"
        >
          <List className="w-3.5 h-3.5" />
          <span>VIEW AS LIST</span>
        </button>

        <button
          onClick={resetTracker}
          className="w-full py-1.5 px-3 bg-[#07111F] hover:bg-[#102B40] border border-[#1C55A0] hover:border-[#8DEBFF] text-[#8BA9B8] hover:text-[#8DEBFF] font-mono text-[11px] uppercase flex items-center justify-center space-x-1.5 transition-all"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>CLEAR FILTERS</span>
        </button>
      </div>
    </div>
  );
};
