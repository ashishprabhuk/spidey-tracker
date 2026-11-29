import { create } from 'zustand';
import {
  Report,
  ReportCategory,
  TrackerState,
  EventLogItem,
  FLAG_HIDE_THRESHOLD,
  getReportCategory,
} from '@tn-spider-tracker/shared';
import { sound } from '../lib/sound';
import {
  BoundingBox,
  ReportVote,
  castVote,
  endReport as endReportApi,
  fetchActiveReports,
  fetchVoteSummaries,
  getReportsInBbox,
  withdrawVote,
} from '../services/reports.api';

export type ViewMode = 'MAP' | 'LIST';

export interface ReportFilters {
  categoryFilter: ReportCategory | 'ALL';
  /**
   * Free text matched against a report's category and details. Deliberately
   * NOT the search box: that box navigates to a place, and feeding a place
   * name in here hid every report on the map.
   */
  textFilter: string;
}

/**
 * Single source of truth for which reports are discoverable. Map, list and
 * radar all read through this so they can never disagree.
 */
export function filterReports(reports: Report[], filters: ReportFilters): Report[] {
  const query = filters.textFilter.trim().toLowerCase();

  return reports.filter((report) => {
    if (report.status !== 'ACTIVE') return false;

    // Heavily flagged reports are withheld, but the author still sees their own.
    if (!report.isOwner && (report.flagCount ?? 0) >= FLAG_HIDE_THRESHOLD) return false;

    if (filters.categoryFilter !== 'ALL' && report.category !== filters.categoryFilter) {
      return false;
    }

    if (query) {
      const category = getReportCategory(report.category);
      const haystack = [category.label, category.shortLabel, report.description ?? '']
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

interface TrackerStore {
  userId: string;
  setUserId: (id: string) => void;

  trackerState: TrackerState;
  crtOverlay: boolean;
  soundEnabled: boolean;
  booted: boolean;
  viewMode: ViewMode;
  aboutOpen: boolean;
  composerOpen: boolean;
  myReportsOpen: boolean;
  legendOpen: boolean;

  /** True while the user is picking a spot on the map for a new report. */
  placingReport: boolean;
  /** Location chosen during placement mode, handed to the composer. */
  pendingCoords: { lat: number; lng: number } | null;
  /** Transient console banner, mirroring the reference notification strip. */
  banner: { text: string; tone: 'orange' | 'green' | 'red' | 'cyan' } | null;

  setViewMode: (mode: ViewMode) => void;
  setAboutOpen: (open: boolean) => void;
  setComposerOpen: (open: boolean) => void;
  setMyReportsOpen: (open: boolean) => void;
  setLegendOpen: (open: boolean) => void;
  setBooted: (booted: boolean) => void;
  setPlacingReport: (placing: boolean) => void;
  setPendingCoords: (coords: { lat: number; lng: number } | null) => void;
  showBanner: (text: string, tone?: 'orange' | 'green' | 'red' | 'cyan') => void;
  dismissBanner: () => void;
  beginReportPlacement: () => void;

  userLocation: { lat: number; lng: number };
  locationState: 'idle' | 'requesting' | 'granted' | 'denied' | 'unavailable';
  locationAccuracy: number | null;
  requestUserLocation: () => Promise<{ lat: number; lng: number } | null>;
  setUserLocation: (lat: number, lng: number) => void;

  reports: Report[];
  selectedReport: Report | null;
  isLoading: boolean;
  loadError: string | null;
  searchQuery: string;
  categoryFilter: ReportCategory | 'ALL';
  mapBounds: BoundingBox | null;
  navTargetCoords: { lat: number; lng: number } | null;

  setReports: (reports: Report[]) => void;
  loadReports: () => Promise<void>;
  loadReportsForBounds: () => Promise<void>;
  setMapBounds: (bounds: BoundingBox) => void;
  flyToLocation: (coords: { lat: number; lng: number }) => void;
  selectReport: (report: Report | null) => void;
  endReport: (reportId: string) => Promise<void>;
  checkExpirations: () => void;
  upsertReportFromRealtime: (report: Report) => void;
  voteOnReport: (reportId: string, vote: ReportVote) => Promise<void>;
  setSearchQuery: (query: string) => void;
  setCategoryFilter: (category: ReportCategory | 'ALL') => void;

  /** Report text filter, set from the filter panel (not the search box). */
  textFilter: string;
  setTextFilter: (text: string) => void;
  filterOpen: boolean;
  setFilterOpen: (open: boolean) => void;
  clearFilters: () => void;

  startScan: () => Promise<void>;
  resetTracker: () => void;
  toggleSound: () => void;
  toggleCrt: () => void;
  addLog: (message: string, type?: EventLogItem['type']) => void;
  eventLogs: EventLogItem[];
}

/** Attaches ownership and community counts to freshly fetched rows. */
async function decorate(reports: Report[], userId: string): Promise<Report[]> {
  const summaries = await fetchVoteSummaries(reports.map((r) => r.id));

  return reports.map((report) => {
    const summary = summaries.get(report.id);
    return {
      ...report,
      isOwner: !!userId && report.ownerId === userId,
      confirmCount: summary?.confirmCount ?? 0,
      flagCount: summary?.flagCount ?? 0,
      myVote: summary?.myVote ?? null,
    };
  });
}

export const useTrackerStore = create<TrackerStore>((set, get) => ({
  userId: '',
  setUserId: (userId) => {
    set({ userId });
    // Ownership depends on the session id, which arrives after the first load.
    set((state) => ({
      reports: state.reports.map((r) => ({ ...r, isOwner: r.ownerId === userId })),
    }));
  },

  trackerState: 'IDLE',
  crtOverlay: true,
  soundEnabled: true,
  booted: false,
  viewMode: 'MAP',
  aboutOpen: false,
  composerOpen: false,
  myReportsOpen: false,
  legendOpen: false,
  placingReport: false,
  pendingCoords: null,
  banner: null,

  setViewMode: (viewMode) => {
    sound.playClick();
    set({ viewMode, placingReport: false });
  },
  setAboutOpen: (aboutOpen) => set({ aboutOpen }),
  setComposerOpen: (composerOpen) => {
    sound.playClick();
    set({ composerOpen, placingReport: composerOpen ? false : get().placingReport });
  },
  setMyReportsOpen: (myReportsOpen) => {
    sound.playClick();
    set({ myReportsOpen });
  },
  setLegendOpen: (legendOpen) => set({ legendOpen }),
  setBooted: (booted) => set({ booted }),

  setPlacingReport: (placingReport) => set({ placingReport }),
  setPendingCoords: (pendingCoords) => set({ pendingCoords }),

  showBanner: (text, tone = 'orange') => set({ banner: { text, tone } }),
  dismissBanner: () => set({ banner: null }),

  beginReportPlacement: () => {
    sound.playClick();
    set({
      placingReport: true,
      viewMode: 'MAP',
      selectedReport: null,
      pendingCoords: null,
      banner: { text: 'Pick the spot on the map', tone: 'orange' },
    });
  },

  userLocation: { lat: 19.076, lng: 72.8777 },
  locationState: 'idle',
  locationAccuracy: null,

  requestUserLocation: async () => {
    const { addLog } = get();

    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      set({ locationState: 'unavailable' });
      addLog('LOCATION UNAVAILABLE ON THIS DEVICE', 'warn');
      return null;
    }

    set({ locationState: 'requesting' });
    addLog('REQUESTING LOCATION...', 'info');

    return new Promise<{ lat: number; lng: number } | null>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const accuracy = Math.round(pos.coords.accuracy);

          set({
            userLocation: { lat, lng },
            locationState: 'granted',
            locationAccuracy: accuracy,
          });

          sound.playClick();
          addLog(`LOCATION SET (±${accuracy}m)`, 'success');
          resolve({ lat, lng });
        },
        (err) => {
          console.warn('Geolocation error:', err.message);
          set({ locationState: 'denied' });
          addLog('LOCATION DENIED — BROWSE THE MAP MANUALLY', 'warn');
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    });
  },

  setUserLocation: (lat, lng) => set({ userLocation: { lat, lng } }),

  reports: [],
  selectedReport: null,
  isLoading: false,
  loadError: null,
  searchQuery: '',
  categoryFilter: 'ALL',
  mapBounds: null,
  navTargetCoords: null,

  setReports: (reports) => set({ reports }),

  loadReports: async () => {
    try {
      set({ isLoading: true, loadError: null });
      const fetched = await fetchActiveReports();
      const decorated = await decorate(fetched, get().userId);
      set({ reports: decorated, isLoading: false });
    } catch (err: any) {
      console.error('Failed to load reports:', err);
      set({
        isLoading: false,
        loadError: err?.message || 'Could not load reports. Check your connection.',
      });
    }
  },

  loadReportsForBounds: async () => {
    const bounds = get().mapBounds;
    if (!bounds) return;

    try {
      set({ loadError: null });
      const fetched = await getReportsInBbox(bounds);
      const decorated = await decorate(fetched, get().userId);
      set({ reports: decorated });
    } catch (err: any) {
      console.error('Failed to load reports for viewport:', err);
      set({ loadError: err?.message || 'Could not load reports for this area.' });
    }
  },

  setMapBounds: (mapBounds) => set({ mapBounds }),

  flyToLocation: (coords) => set({ navTargetCoords: coords }),

  selectReport: (report) => {
    if (report) sound.playClick();
    set({ selectedReport: report });
  },

  endReport: async (reportId) => {
    const { reports, selectedReport, addLog } = get();
    sound.playClick();

    try {
      await endReportApi(reportId);
    } catch (err) {
      console.error('Failed to remove report:', err);
      addLog('COULD NOT REMOVE REPORT — TRY AGAIN', 'warn');
      return;
    }

    const endedAt = new Date().toISOString();
    set({
      reports: reports.map((r) =>
        r.id === reportId ? { ...r, status: 'ENDED' as const, endedAt } : r
      ),
      selectedReport:
        selectedReport?.id === reportId
          ? { ...selectedReport, status: 'ENDED' as const, endedAt }
          : selectedReport,
    });

    addLog('YOUR REPORT WAS REMOVED', 'warn');
  },

  checkExpirations: () => {
    const { reports } = get();
    const now = Date.now();

    let changed = false;
    const updated = reports.map((report) => {
      if (report.status === 'ACTIVE' && new Date(report.expiresAt).getTime() <= now) {
        changed = true;
        return { ...report, status: 'EXPIRED' as const };
      }
      return report;
    });

    if (changed) set({ reports: updated });
  },

  upsertReportFromRealtime: (report) => {
    const { reports, userId, addLog } = get();
    const decorated = { ...report, isOwner: !!userId && report.ownerId === userId };
    const existingIndex = reports.findIndex((r) => r.id === report.id);

    if (existingIndex >= 0) {
      const existing = reports[existingIndex];
      const next = [...reports];
      next[existingIndex] = {
        ...decorated,
        confirmCount: existing.confirmCount,
        flagCount: existing.flagCount,
        myVote: existing.myVote,
      };
      set({ reports: next });
      return;
    }

    set({ reports: [{ ...decorated, confirmCount: 0, flagCount: 0, myVote: null }, ...reports] });

    if (!decorated.isOwner) {
      const label = getReportCategory(report.category).label;
      addLog(`NEW REPORT: ${label.toUpperCase()}`, 'alert');
      set({ banner: { text: `New report: ${label}`, tone: 'cyan' } });
      sound.playScanSweep();
    }
  },

  voteOnReport: async (reportId, vote) => {
    const { reports, selectedReport, addLog } = get();
    const target = reports.find((r) => r.id === reportId);
    if (!target) return;

    const isWithdrawing = target.myVote === vote;

    // Optimistic update, reverted if the write fails.
    const applyVote = (report: Report): Report => {
      let confirmCount = report.confirmCount ?? 0;
      let flagCount = report.flagCount ?? 0;

      if (report.myVote === 'CONFIRM') confirmCount -= 1;
      if (report.myVote === 'FLAG') flagCount -= 1;

      const nextVote = isWithdrawing ? null : vote;
      if (nextVote === 'CONFIRM') confirmCount += 1;
      if (nextVote === 'FLAG') flagCount += 1;

      return {
        ...report,
        myVote: nextVote,
        confirmCount: Math.max(0, confirmCount),
        flagCount: Math.max(0, flagCount),
      };
    };

    const previousReports = reports;
    const previousSelected = selectedReport;

    set({
      reports: reports.map((r) => (r.id === reportId ? applyVote(r) : r)),
      selectedReport:
        selectedReport?.id === reportId ? applyVote(selectedReport) : selectedReport,
    });

    try {
      if (isWithdrawing) {
        await withdrawVote(reportId);
      } else {
        await castVote(reportId, vote);
        sound.playClick();
        addLog(vote === 'CONFIRM' ? 'YOU CONFIRMED A REPORT' : 'YOU FLAGGED A REPORT', 'info');
      }
    } catch (err: any) {
      set({ reports: previousReports, selectedReport: previousSelected });
      addLog(err?.message || 'COULD NOT SAVE YOUR FEEDBACK', 'warn');
    }
  },

  setSearchQuery: (searchQuery) => set({ searchQuery }),

  setCategoryFilter: (categoryFilter) => {
    sound.playClick();
    set({ categoryFilter });
  },

  textFilter: '',
  setTextFilter: (textFilter) => set({ textFilter }),

  filterOpen: false,
  setFilterOpen: (filterOpen) => set({ filterOpen }),

  /** Clears report filters only. The place search is navigation, not a filter. */
  clearFilters: () => {
    sound.playClick();
    set({ categoryFilter: 'ALL', textFilter: '' });
    get().addLog('FILTERS CLEARED', 'system');
  },

  eventLogs: [
    {
      id: 'log-0',
      timestamp: new Date().toLocaleTimeString(),
      message: 'SPIDEYTRACKER ONLINE',
      type: 'system',
    },
    {
      id: 'log-1',
      timestamp: new Date().toLocaleTimeString(),
      message: 'COMMUNITY REPORT NETWORK — INDIA',
      type: 'info',
    },
  ],

  addLog: (message, type = 'info') => {
    const entry: EventLogItem = {
      id: `log-${Date.now()}-${Math.random()}`,
      timestamp: new Date().toLocaleTimeString(),
      message,
      type,
    };
    set((state) => ({ eventLogs: [entry, ...state.eventLogs].slice(0, 50) }));
  },

  startScan: async () => {
    const { addLog, loadReportsForBounds, mapBounds, loadReports } = get();
    sound.playScanSweep();

    set({ trackerState: 'SCANNING', selectedReport: null });
    addLog('SCANNING THIS AREA...', 'info');

    if (mapBounds) {
      await loadReportsForBounds();
    } else {
      await loadReports();
    }

    const active = filterReports(get().reports, {
      categoryFilter: get().categoryFilter,
      textFilter: get().textFilter,
    });

    sound.playScanSweep();
    set({ trackerState: active.length > 0 ? 'SIGNAL_DETECTED' : 'IDLE' });

    if (active.length > 0) {
      addLog(`${active.length} ACTIVE REPORT${active.length > 1 ? 'S' : ''} NEARBY`, 'success');
    } else {
      addLog('NO ACTIVE REPORTS IN THIS AREA', 'info');
    }
  },

  resetTracker: () => {
    sound.playClick();
    set({
      trackerState: 'IDLE',
      selectedReport: null,
      searchQuery: '',
      categoryFilter: 'ALL',
      textFilter: '',
    });
    get().addLog('FILTERS CLEARED', 'system');
  },

  toggleSound: () => {
    const next = !get().soundEnabled;
    sound.setMuted(!next);
    if (next) sound.playClick();
    set({ soundEnabled: next });
  },

  toggleCrt: () => {
    sound.playClick();
    set({ crtOverlay: !get().crtOverlay });
  },
}));
