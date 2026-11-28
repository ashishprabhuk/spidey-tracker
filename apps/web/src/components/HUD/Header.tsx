import React from 'react';
import { useTrackerStore, filterReports } from '../../stores/useTrackerStore';
import { Volume2, VolumeX, Monitor, Info, Map as MapIcon, List } from 'lucide-react';

export const Header: React.FC = () => {
  const {
    reports,
    categoryFilter,
    searchQuery,
    soundEnabled,
    crtOverlay,
    viewMode,
    toggleSound,
    toggleCrt,
    setViewMode,
    setAboutOpen,
  } = useTrackerStore();

  const activeCount = filterReports(reports, { categoryFilter, searchQuery }).length;

  return (
    <header className="w-full bg-[#0D2235] border-b-2 border-[#28A9D6] px-4 py-2 flex flex-wrap items-center justify-between z-40 relative shadow-[0_4px_15px_rgba(7,17,31,0.8)]">
      {/* Brand */}
      <div className="flex items-center space-x-3">
        <div className="w-8 h-8 bg-[#164B8C] border-2 border-[#28A9D6] flex items-center justify-center">
          <span className="font-arcade text-sm font-bold text-[#8DEBFF]">ST</span>
        </div>
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="font-arcade text-lg font-bold text-[#8DEBFF] tracking-wider">
              SPIDEYTRACKER
            </h1>
            <span className="text-[10px] bg-[#164B8C] text-[#8DEBFF] px-1.5 py-0.5 border border-[#28A9D6]">
              INDIA
            </span>
          </div>
          <p className="text-[10px] text-[#8BA9B8] hidden sm:block uppercase">
            Live community reports near you
          </p>
        </div>
      </div>

      {/* Count */}
      <div className="flex items-center space-x-2 my-1 sm:my-0">
        <div className="bg-[#07111F] px-2.5 py-1 border border-[#28A9D6] text-xs font-mono flex items-center space-x-1.5">
          <span className="w-2 h-2 rounded-full bg-[#63D47A] animate-pulse" />
          <span className="text-[#8BA9B8]">ACTIVE:</span>
          <strong className="text-[#63D47A] font-bold">{activeCount}</strong>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center space-x-2 text-xs">
        {/* Map / list toggle */}
        <div className="flex border border-[#1C55A0]">
          <button
            onClick={() => setViewMode('MAP')}
            className={`p-1.5 transition-all ${
              viewMode === 'MAP'
                ? 'bg-[#1C55A0] text-[#8DEBFF]'
                : 'bg-[#07111F] text-[#8BA9B8] hover:text-[#8DEBFF]'
            }`}
            title="Map view"
          >
            <MapIcon className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('LIST')}
            className={`p-1.5 transition-all ${
              viewMode === 'LIST'
                ? 'bg-[#1C55A0] text-[#8DEBFF]'
                : 'bg-[#07111F] text-[#8BA9B8] hover:text-[#8DEBFF]'
            }`}
            title="List view"
          >
            <List className="w-4 h-4" />
          </button>
        </div>

        <button
          onClick={() => setAboutOpen(true)}
          className="p-1.5 bg-[#07111F] border border-[#1C55A0] hover:border-[#8DEBFF] text-[#8DEBFF] transition-all"
          title="About and privacy"
        >
          <Info className="w-4 h-4" />
        </button>

        <button
          onClick={toggleSound}
          className="p-1.5 bg-[#07111F] border border-[#1C55A0] hover:border-[#8DEBFF] text-[#8DEBFF] transition-all"
          title="Toggle sound"
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4" />
          ) : (
            <VolumeX className="w-4 h-4 text-red-400" />
          )}
        </button>

        <button
          onClick={toggleCrt}
          className={`p-1.5 border transition-all ${
            crtOverlay
              ? 'bg-[#1C55A0] text-[#8DEBFF] border-[#28A9D6]'
              : 'bg-[#07111F] text-[#8BA9B8] border-[#1C55A0]'
          }`}
          title="Toggle scanline overlay"
        >
          <Monitor className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
