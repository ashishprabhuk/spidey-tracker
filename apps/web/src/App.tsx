import React from 'react';
import { useTrackerStore } from './stores/useTrackerStore';
import { Header } from './components/HUD/Header';
import { SearchBar } from './components/HUD/SearchBar';
import { ReportButton } from './components/HUD/ReportButton';
import { ReportComposer } from './components/HUD/ReportComposer';
import { ReportDetailPanel } from './components/HUD/ReportDetailPanel';
import { ReportListPanel } from './components/HUD/ReportListPanel';
import { MyReportsPanel } from './components/HUD/MyReportsPanel';
import { PwaInstallBanner } from './components/HUD/PwaInstallBanner';
import { CommandPanel } from './components/HUD/CommandPanel';
import { EventLog } from './components/HUD/EventLog';
import { MobileDrawer } from './components/HUD/MobileDrawer';
import { BootScreen } from './components/HUD/BootScreen';
import { AboutPanel } from './components/HUD/AboutPanel';
import { TrackerMap } from './components/Map/TrackerMap';

export const App: React.FC = () => {
  const { crtOverlay, selectedReport, viewMode } = useTrackerStore();

  return (
    <div className="w-screen h-screen flex flex-col bg-[#07111F] text-[#E8F7FF] font-mono overflow-hidden relative select-none">
      {crtOverlay && <div className="crt-overlay" />}

      <BootScreen />
      <Header />
      <PwaInstallBanner />

      <main className="flex-1 relative w-full h-full overflow-hidden">
        {viewMode === 'LIST' ? (
          <div className="absolute inset-0 z-10">
            <ReportListPanel />
          </div>
        ) : (
          <>
            <div className="absolute inset-0 z-0">
              <TrackerMap />
            </div>

            <div className="absolute top-3 inset-x-3 z-20 pointer-events-none flex justify-center">
              <SearchBar />
            </div>

            <div className="absolute bottom-16 md:bottom-6 left-4 z-30 pointer-events-auto">
              <ReportButton />
            </div>

            <div className="hidden md:flex absolute inset-0 z-20 pointer-events-none p-3 top-16 justify-between items-start space-x-3">
              <div className="w-80 pointer-events-auto">
                <CommandPanel />
              </div>

              <div className="w-80 pointer-events-auto">
                {selectedReport && <ReportDetailPanel />}
              </div>
            </div>

            <MobileDrawer />
          </>
        )}
      </main>

      <ReportComposer />
      <MyReportsPanel />
      <AboutPanel />

      {viewMode === 'MAP' && (
        <div className="hidden md:block">
          <EventLog />
        </div>
      )}
    </div>
  );
};

export default App;
