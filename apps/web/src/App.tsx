import React from 'react';
import { useTrackerStore } from './stores/useTrackerStore';
import { PixelHUD } from './components/HUD/PixelHUD';
import { ConsoleBar, PixelMapControls } from './components/HUD/ConsoleControls';
import { SearchBar } from './components/HUD/SearchBar';
import { ReportComposer } from './components/HUD/ReportComposer';
import { ReportDetailPanel } from './components/HUD/ReportDetailPanel';
import { ReportListPanel } from './components/HUD/ReportListPanel';
import { MyReportsPanel } from './components/HUD/MyReportsPanel';
import { PwaInstallBanner } from './components/HUD/PwaInstallBanner';
import { CommandPanel } from './components/HUD/CommandPanel';
import { BootScreen } from './components/HUD/BootScreen';
import { AboutPanel } from './components/HUD/AboutPanel';
import { FilterPanel } from './components/HUD/FilterPanel';
import { LegendDialog } from './components/Map/MapLegend';
import { TrackerMap } from './components/Map/TrackerMap';
import { PixelRadar } from './components/Map/PixelRadar';
import { PixelDialog, PixelNotification } from './components/pixel';
import { PIXEL } from './lib/pixelArt';
import { getReportCategory } from '@tn-spider-tracker/shared';

export const App: React.FC = () => {
  const { crtOverlay, selectedReport, selectReport, viewMode, banner, dismissBanner } =
    useTrackerStore();

  const isMap = viewMode === 'MAP';

  return (
    <div
      className="w-full px-screen-h flex flex-col overflow-hidden relative select-none"
      style={{ background: PIXEL.void, color: PIXEL.ice }}
    >
      {crtOverlay && <div className="crt-overlay" />}

      <BootScreen />
      <PixelHUD />
      <PwaInstallBanner />

      <main className="flex-1 relative w-full overflow-hidden min-h-0">
        {/*
          The map stays mounted in both views. The list simply covers it, so the
          map container never changes size and never needs re-initialising.
        */}
        <div className="absolute inset-0 z-map">
          <TrackerMap />
        </div>

        {!isMap && (
          <div className="absolute inset-0 z-map-controls">
            <ReportListPanel />
          </div>
        )}

        {isMap && (
          <>
            {/* Search and filters, centred and clear of the side rails */}
            <div className="absolute top-2 inset-x-2 z-floating pointer-events-none flex justify-center">
              <div className="w-full max-w-xl pointer-events-auto">
                <SearchBar />
              </div>
            </div>

            {banner && (
              <div className="absolute top-2 inset-x-2 z-notification flex justify-center pointer-events-none">
                <div className="w-full max-w-sm mt-[7.5rem] pointer-events-none">
                  <PixelNotification tone={banner.tone} onDismiss={dismissBanner}>
                    {banner.text}
                  </PixelNotification>
                </div>
              </div>
            )}

            {/*
              Side rails are bounded rather than centred on the whole map, so
              they cannot ride up into the search bar on short viewports.
            */}
            {/*
              Only map-specific controls live on the map. Report, Nearby,
              Archive and Centre all live in the console bar, so a second rail
              duplicating them was removed.
            */}
            <div className="absolute right-2 top-28 bottom-3 z-map-controls flex flex-col justify-center pointer-events-none">
              <div className="pointer-events-auto">
                <PixelMapControls />
              </div>
            </div>

            {/*
              Radar, pinned to the bottom-left corner of the map. It sits
              above the console bar and clear of the centred coordinate
              readout, and hides itself on short viewports.
            */}
            <div className="absolute left-2 bottom-2 z-map-controls pointer-events-none">
              <PixelRadar />
            </div>

            {/* Desktop-only context panel */}
            <div className="hidden xl:block absolute left-3 top-32 z-map-overlay w-[clamp(15rem,19vw,19rem)] pointer-events-auto">
              <CommandPanel />
            </div>

            {/* Tablet and up: report details beside the map, clear of the rail */}
            {selectedReport && (
              <div className="hidden md:block absolute right-16 top-32 z-map-overlay w-[clamp(17rem,26vw,21rem)] pointer-events-auto">
                <ReportDetailPanel />
              </div>
            )}
          </>
        )}
      </main>

      <ConsoleBar />

      {/* Phones get report details as a sheet instead of a floating panel */}
      <div className="md:hidden">
        <PixelDialog
          open={!!selectedReport && isMap}
          onClose={() => selectReport(null)}
          title={selectedReport ? getReportCategory(selectedReport.category).label : 'Report'}
        >
          <ReportDetailPanel embedded />
        </PixelDialog>
      </div>

      <ReportComposer />
      <MyReportsPanel />
      <AboutPanel />
      <FilterPanel />
      <LegendDialog />
    </div>
  );
};

export default App;
