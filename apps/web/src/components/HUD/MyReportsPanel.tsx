import React from 'react';
import { useTrackerStore } from '../../stores/useTrackerStore';
import { X, Trash2, ExternalLink, FileText } from 'lucide-react';
import {
  formatRemaining,
  formatReportedAgo,
  getReportCategory,
} from '@tn-spider-tracker/shared';
import { sound } from '../../lib/sound';

export const MyReportsPanel: React.FC = () => {
  const {
    reports,
    myReportsOpen,
    setMyReportsOpen,
    selectReport,
    endReport,
    setViewMode,
  } = useTrackerStore();

  if (!myReportsOpen) return null;

  const mine = reports
    .filter((r) => r.isOwner)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const close = () => {
    sound.playClick();
    setMyReportsOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#040A14]/80 backdrop-blur-sm flex items-center justify-center p-3 select-none">
      <div className="max-w-md w-full bg-[#0B1728] border-2 border-[#28A9D6] p-4 shadow-[0_0_30px_rgba(40,169,214,0.4)] font-mono">
        <div className="flex items-center justify-between border-b-2 border-[#1C55A0] pb-2 mb-3">
          <div className="flex items-center space-x-2">
            <FileText className="w-4 h-4 text-[#8DEBFF]" />
            <h2 className="text-sm font-bold font-arcade text-[#8DEBFF] tracking-wider">
              MY REPORTS
            </h2>
          </div>
          <button
            onClick={close}
            className="p-1 border border-[#1C55A0] text-[#8BA9B8] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
          {mine.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#8BA9B8] bg-[#07111F] border border-[#1C55A0] leading-relaxed">
              You have not reported anything yet. Tap REPORT to mark something happening near
              you.
            </div>
          ) : (
            mine.map((report) => {
              const category = getReportCategory(report.category);
              const isActive = report.status === 'ACTIVE';

              return (
                <div
                  key={report.id}
                  className="bg-[#07111F] border border-[#1C55A0] p-3 space-y-2 hover:border-[#8DEBFF] transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-2 min-w-0">
                      <span className="text-lg leading-none">{category.icon}</span>
                      <div className="min-w-0">
                        <h4
                          className="text-xs font-arcade font-bold truncate"
                          style={{ color: category.color }}
                        >
                          {category.label}
                        </h4>
                        <div className="text-[9px] text-[#8BA9B8]">
                          {formatReportedAgo(report.createdAt)}
                          {isActive && ` · ${formatRemaining(report.expiresAt)}`}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`text-[8px] font-arcade px-1.5 py-0.5 border flex-shrink-0 ml-2 ${
                        isActive
                          ? 'bg-[#63D47A]/20 text-[#63D47A] border-[#63D47A]'
                          : report.status === 'ENDED'
                          ? 'bg-amber-900/40 text-amber-400 border-amber-500'
                          : 'bg-red-900/40 text-red-400 border-red-500'
                      }`}
                    >
                      {report.status}
                    </span>
                  </div>

                  {report.description && (
                    <p className="text-[11px] text-[#8BA9B8] line-clamp-2">
                      {report.description}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-1 border-t border-[#1C55A0]/40">
                    <button
                      onClick={() => {
                        selectReport(report);
                        setViewMode('MAP');
                        setMyReportsOpen(false);
                      }}
                      className="text-[10px] text-[#8DEBFF] hover:underline flex items-center space-x-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>SHOW ON MAP</span>
                    </button>

                    {isActive && (
                      <button
                        onClick={() => endReport(report.id)}
                        className="text-[10px] text-[#FF625A] hover:bg-[#EF4B45] hover:text-white px-2 py-0.5 border border-[#EF4B45] transition-all flex items-center space-x-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>REMOVE</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
