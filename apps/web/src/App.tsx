import React from 'react';
import { useTrackerStore } from './stores/useTrackerStore';
import { PixelHUD } from './components/HUD/PixelHUD';
import { ConsoleBar, SideStrip, PixelMapControls } from './components/HUD/ConsoleControls';
import { SearchBar } from './components/HUD/SearchBar';
import { ReportComposer } from './components/HUD/ReportComposer';
import { ReportDetailPanel } from './components/HUD/ReportDetailPanel';
import { ReportListPanel } from './components/HUD/ReportListPanel';
import { MyReportsPanel } from './components/HUD/MyReportsPanel';
import { PwaInstallBanner } from './components/HUD/PwaInstallBanner';
import { CommandPanel } from './components/HUD/CommandPanel';
import { BootScreen } from './components/HUD/BootScreen';
import { AboutPanel } from './components/HUD/AboutPanel';
import { TrackerMap } from './components/Map/TrackerMap';
import { PixelNotification, PixelBottomSheet } from './components/pixel';
import { PIXEL } from './lib/pixelArt';
import { getReportCategory } from '@tn-spider-tracker/shared';

export const App: React.FC = () => {
  const {
    crtOverlay,
    selectedReport,
    selectReport,
    viewMode,
    banner,
    dismissBanner,
  } = useTrackerStore();

  return (
    <div
      className="w-screen h-screen flex flex-col overflow-hidden relative select-none"
      style={{ background: PIXEL.void, color: PIXEL.ice }}
    >
      {crtOverlay && <div className="crt-overlay" />}

      <BootScreen />
      <PixelHUD />
      <PwaInstallBanner />

      <main className="flex-1 relative w-full overflow-hidden">
        {viewMode === 'LIST' ? (
          <div className="absolute inset-0 z-10">
            <ReportListPanel />
          </div>
        ) : (
          <>
            <div className="absolute inset-0 z-0">
              <TrackerMap />
            </div>

            {/* Search and category filters */}
            <div className="absolute top-2 inset-x-2 z-30 pointer-events-none flex justify-center">
              <SearchBar />
            </div>

            {/* Console notification strip */}
            {banner && (
              <div className="absolute top-[4.75rem] left-1/2 -translate-x-1/2 z-30 w-[min(24rem,92vw)] pointer-events-auto">
                <PixelNotification tone={banner.tone} onDismiss={dismissBanner}>
                  {banner.text}
                </PixelNotification>
              </div>
            )}

            {/* Left key strip */}
            <div className="absolute left-2 top-1/2 -translate-y-1/2 z-30 pointer-events-auto">
              <SideStrip />
            </div>

            {/* Right map keys */}
            <div className="absolute right-2 top-1/2 -translate-y-1/2 z-30 pointer-events-auto">
              <PixelMapControls />
            </div>

            {/* Desktop side panels */}
            <div className="hidden lg:block absolute left-14 top-28 z-20 w-72 pointer-events-auto">
              <CommandPanel />
            </div>

            <div className="hidden md:block absolute right-14 top-28 z-20 w-80 pointer-events-auto">
              {selectedReport && <ReportDetailPanel />}
            </div>
          </>
        )}
      </main>

      <ConsoleBar />

      {/* Mobile report details */}
      <div className="md:hidden">
        <PixelBottomSheet
          open={!!selectedReport && viewMode === 'MAP'}
          onClose={() => selectReport(null)}
          title={
            selectedReport ? getReportCategory(selectedReport.category).label : 'Report'
          }
        >
          <ReportDetailPanel embedded />
        </PixelBottomSheet>
      </div>

      <ReportComposer />
      <MyReportsPanel />
      <AboutPanel />
    </div>
  );
};

export default App;
