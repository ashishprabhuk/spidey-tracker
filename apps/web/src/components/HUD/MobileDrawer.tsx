import React, { useState } from 'react';
import { useTrackerStore } from '../../stores/useTrackerStore';
import { CommandPanel } from './CommandPanel';
import { ReportDetailPanel } from './ReportDetailPanel';
import { EventLog } from './EventLog';
import {
  SlidersHorizontal,
  Info,
  Terminal,
  ChevronUp,
  ChevronDown,
  FileText,
} from 'lucide-react';
import { sound } from '../../lib/sound';

type Tab = 'AREA' | 'DETAIL' | 'MINE' | 'LOG';

export const MobileDrawer: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('AREA');
  const [isOpen, setIsOpen] = useState(false);

  const { selectedReport, reports, setMyReportsOpen } = useTrackerStore();

  const myCount = reports.filter((r) => r.isOwner && r.status === 'ACTIVE').length;

  const handleTab = (tab: Tab) => {
    sound.playClick();
    if (tab === 'MINE') {
      setMyReportsOpen(true);
      return;
    }
    if (activeTab === tab) {
      setIsOpen(!isOpen);
    } else {
      setActiveTab(tab);
      setIsOpen(true);
    }
  };

  const tabClass = (tab: Tab, accent: string) =>
    `flex-1 py-1.5 px-1 border text-[9px] font-arcade font-bold uppercase flex items-center justify-center space-x-1 transition-all ${
      activeTab === tab && isOpen
        ? `bg-[#1C55A0] ${accent} border-[#8DEBFF]`
        : 'bg-[#07111F] text-[#8BA9B8] border-[#1C55A0]/60'
    }`;

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex flex-col pointer-events-auto">
      <div className="bg-[#0D2235] border-t-2 border-[#28A9D6] px-2 py-1.5 flex items-center justify-between shadow-[0_-4px_20px_rgba(0,0,0,0.8)]">
        <div className="flex items-center space-x-1 w-full justify-around">
          <button onClick={() => handleTab('AREA')} className={tabClass('AREA', 'text-[#8DEBFF]')}>
            <SlidersHorizontal className="w-3 h-3" />
            <span>AREA</span>
          </button>

          <button
            onClick={() => handleTab('DETAIL')}
            className={`${tabClass('DETAIL', 'text-[#FF625A]')} relative`}
          >
            <Info className="w-3 h-3" />
            <span>DETAIL</span>
            {selectedReport && (
              <span className="w-2 h-2 rounded-full bg-[#EF4B45] absolute top-1 right-1 animate-ping" />
            )}
          </button>

          <button
            onClick={() => handleTab('MINE')}
            className="flex-1 py-1.5 px-1 border text-[9px] font-arcade font-bold uppercase flex items-center justify-center space-x-1 bg-[#07111F] text-[#8BA9B8] border-[#1C55A0]/60"
          >
            <FileText className="w-3 h-3 text-[#63D47A]" />
            <span>MINE ({myCount})</span>
          </button>

          <button onClick={() => handleTab('LOG')} className={tabClass('LOG', 'text-[#63D47A]')}>
            <Terminal className="w-3 h-3" />
            <span>LOG</span>
          </button>
        </div>

        <button
          onClick={() => setIsOpen(!isOpen)}
          className="ml-1.5 p-1 bg-[#07111F] border border-[#1C55A0] text-[#8DEBFF]"
          title="Toggle panel"
        >
          {isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </button>
      </div>

      {isOpen && (
        <div className="bg-[#07111F] border-t border-[#1C55A0] max-h-[60vh] overflow-y-auto p-2">
          {activeTab === 'AREA' && <CommandPanel />}
          {activeTab === 'DETAIL' && (
            <div className="flex justify-center">
              {selectedReport ? (
                <ReportDetailPanel />
              ) : (
                <div className="p-4 text-center text-xs font-mono text-[#8BA9B8] bg-[#0B1728] border border-[#1C55A0] leading-relaxed">
                  No report selected. Tap a marker on the map to see its details.
                </div>
              )}
            </div>
          )}
          {activeTab === 'LOG' && <EventLog />}
        </div>
      )}
    </div>
  );
};
