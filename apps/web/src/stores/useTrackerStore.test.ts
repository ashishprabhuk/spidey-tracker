import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useTrackerStore, filterReports } from './useTrackerStore';
import { Report, FLAG_HIDE_THRESHOLD } from '@tn-spider-tracker/shared';

vi.mock('../lib/sound', () => ({
  sound: {
    playClick: vi.fn(),
    playScanSweep: vi.fn(),
    playTargetLock: vi.fn(),
    setMuted: vi.fn(),
  },
}));

const mockEndReport = vi.fn().mockResolvedValue(undefined);
const mockCastVote = vi.fn().mockResolvedValue(undefined);
const mockWithdrawVote = vi.fn().mockResolvedValue(undefined);

vi.mock('../services/reports.api', () => ({
  fetchActiveReports: vi.fn().mockResolvedValue([]),
  getReportsInBbox: vi.fn().mockResolvedValue([]),
  fetchVoteSummaries: vi.fn().mockResolvedValue(new Map()),
  endReport: (...args: unknown[]) => mockEndReport(...args),
  castVote: (...args: unknown[]) => mockCastVote(...args),
  withdrawVote: (...args: unknown[]) => mockWithdrawVote(...args),
  areVotesAvailable: () => true,
}));

const now = Date.now();

function makeReport(overrides: Partial<Report> = {}): Report {
  return {
    id: `report-${Math.random().toString(36).slice(2)}`,
    ownerId: 'someone-else',
    category: 'TRAFFIC_CONGESTION',
    title: 'Traffic congestion',
    description: null,
    severity: 'MEDIUM',
    latitude: 19.076,
    longitude: 72.8777,
    createdAt: new Date(now - 5 * 60000).toISOString(),
    expiresAt: new Date(now + 55 * 60000).toISOString(),
    status: 'ACTIVE',
    isOwner: false,
    confirmCount: 0,
    flagCount: 0,
    myVote: null,
    ...overrides,
  };
}

describe('filterReports', () => {
  const allFilters = { categoryFilter: 'ALL' as const, searchQuery: '' };

  it('keeps only active reports', () => {
    const reports = [
      makeReport({ id: 'a', status: 'ACTIVE' }),
      makeReport({ id: 'b', status: 'EXPIRED' }),
      makeReport({ id: 'c', status: 'ENDED' }),
    ];
    expect(filterReports(reports, allFilters).map((r) => r.id)).toEqual(['a']);
  });

  it('filters by category', () => {
    const reports = [
      makeReport({ id: 'traffic', category: 'TRAFFIC_CONGESTION' }),
      makeReport({ id: 'water', category: 'WATERLOGGING' }),
    ];
    const result = filterReports(reports, {
      categoryFilter: 'WATERLOGGING',
      searchQuery: '',
    });
    expect(result.map((r) => r.id)).toEqual(['water']);
  });

  it('matches the search query against category label and description', () => {
    const reports = [
      makeReport({ id: 'water', category: 'WATERLOGGING' }),
      makeReport({ id: 'hazard', category: 'ROAD_HAZARD', description: 'Deep pothole' }),
    ];

    expect(
      filterReports(reports, { categoryFilter: 'ALL', searchQuery: 'flooding' }).map((r) => r.id)
    ).toEqual(['water']);

    expect(
      filterReports(reports, { categoryFilter: 'ALL', searchQuery: 'pothole' }).map((r) => r.id)
    ).toEqual(['hazard']);

    expect(
      filterReports(reports, { categoryFilter: 'ALL', searchQuery: 'nothing here' })
    ).toHaveLength(0);
  });

  it('is case-insensitive and ignores surrounding whitespace', () => {
    const reports = [makeReport({ id: 'water', category: 'WATERLOGGING' })];
    const result = filterReports(reports, {
      categoryFilter: 'ALL',
      searchQuery: '  WATERLOGGING  ',
    });
    expect(result.map((r) => r.id)).toEqual(['water']);
  });

  it('withholds heavily flagged reports from other people', () => {
    const reports = [
      makeReport({ id: 'flagged', flagCount: FLAG_HIDE_THRESHOLD }),
      makeReport({ id: 'ok', flagCount: FLAG_HIDE_THRESHOLD - 1 }),
    ];
    expect(filterReports(reports, allFilters).map((r) => r.id)).toEqual(['ok']);
  });

  it('still shows the author their own flagged report', () => {
    const reports = [
      makeReport({ id: 'mine', flagCount: FLAG_HIDE_THRESHOLD + 2, isOwner: true }),
    ];
    expect(filterReports(reports, allFilters).map((r) => r.id)).toEqual(['mine']);
  });
});

describe('useTrackerStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const store = useTrackerStore.getState();
    store.setReports([]);
    store.selectReport(null);
    store.setSearchQuery('');
    store.setCategoryFilter('ALL');
    store.setViewMode('MAP');
    useTrackerStore.setState({ userId: '' });
  });

  it('defaults to the map view, no filters, and a Mumbai centre', () => {
    const state = useTrackerStore.getState();
    expect(state.viewMode).toBe('MAP');
    expect(state.categoryFilter).toBe('ALL');
    expect(state.trackerState).toBe('IDLE');
    expect(state.userLocation.lat).toBeCloseTo(19.076, 2);
    expect(state.userLocation.lng).toBeCloseTo(72.8777, 2);
  });

  it('recomputes ownership when the session id arrives after loading', () => {
    const store = useTrackerStore.getState();
    store.setReports([
      makeReport({ id: 'mine', ownerId: 'user-1' }),
      makeReport({ id: 'theirs', ownerId: 'user-2' }),
    ]);

    store.setUserId('user-1');

    const reports = useTrackerStore.getState().reports;
    expect(reports.find((r) => r.id === 'mine')?.isOwner).toBe(true);
    expect(reports.find((r) => r.id === 'theirs')?.isOwner).toBe(false);
  });

  it('marks reports expired once their lifetime is up', () => {
    const store = useTrackerStore.getState();
    store.setReports([
      makeReport({ id: 'stale', expiresAt: new Date(now - 60000).toISOString() }),
      makeReport({ id: 'fresh', expiresAt: new Date(now + 60 * 60000).toISOString() }),
    ]);

    store.checkExpirations();

    const reports = useTrackerStore.getState().reports;
    expect(reports.find((r) => r.id === 'stale')?.status).toBe('EXPIRED');
    expect(reports.find((r) => r.id === 'fresh')?.status).toBe('ACTIVE');
  });

  it('removes a report through the API and updates local state', async () => {
    const store = useTrackerStore.getState();
    const report = makeReport({ id: 'to-remove', isOwner: true });
    store.setReports([report]);
    store.selectReport(report);

    await useTrackerStore.getState().endReport('to-remove');

    expect(mockEndReport).toHaveBeenCalledWith('to-remove');
    const updated = useTrackerStore.getState().reports[0];
    expect(updated.status).toBe('ENDED');
    expect(updated.endedAt).toBeTruthy();
    expect(useTrackerStore.getState().selectedReport?.status).toBe('ENDED');
  });

  it('leaves the report untouched when removal fails', async () => {
    mockEndReport.mockRejectedValueOnce(new Error('network down'));
    const store = useTrackerStore.getState();
    store.setReports([makeReport({ id: 'keep', isOwner: true })]);

    await useTrackerStore.getState().endReport('keep');

    expect(useTrackerStore.getState().reports[0].status).toBe('ACTIVE');
  });

  it('adds new realtime reports without duplicating them', () => {
    const store = useTrackerStore.getState();
    const incoming = makeReport({ id: 'live-1' });

    store.upsertReportFromRealtime(incoming);
    expect(useTrackerStore.getState().reports).toHaveLength(1);

    store.upsertReportFromRealtime(incoming);
    expect(useTrackerStore.getState().reports).toHaveLength(1);
  });

  it('applies realtime updates in place and keeps local vote counts', () => {
    const store = useTrackerStore.getState();
    store.setReports([makeReport({ id: 'live-1', confirmCount: 4, myVote: 'CONFIRM' })]);

    store.upsertReportFromRealtime(makeReport({ id: 'live-1', status: 'ENDED' }));

    const reports = useTrackerStore.getState().reports;
    expect(reports).toHaveLength(1);
    expect(reports[0].status).toBe('ENDED');
    expect(reports[0].confirmCount).toBe(4);
    expect(reports[0].myVote).toBe('CONFIRM');
  });

  it('records a confirm vote optimistically', async () => {
    const store = useTrackerStore.getState();
    store.setReports([makeReport({ id: 'r1', confirmCount: 2 })]);

    await useTrackerStore.getState().voteOnReport('r1', 'CONFIRM');

    expect(mockCastVote).toHaveBeenCalledWith('r1', 'CONFIRM');
    const report = useTrackerStore.getState().reports[0];
    expect(report.myVote).toBe('CONFIRM');
    expect(report.confirmCount).toBe(3);
  });

  it('withdraws a vote when the same choice is tapped again', async () => {
    const store = useTrackerStore.getState();
    store.setReports([makeReport({ id: 'r1', confirmCount: 3, myVote: 'CONFIRM' })]);

    await useTrackerStore.getState().voteOnReport('r1', 'CONFIRM');

    expect(mockWithdrawVote).toHaveBeenCalledWith('r1');
    const report = useTrackerStore.getState().reports[0];
    expect(report.myVote).toBeNull();
    expect(report.confirmCount).toBe(2);
  });

  it('moves the tally when switching from confirm to flag', async () => {
    const store = useTrackerStore.getState();
    store.setReports([
      makeReport({ id: 'r1', confirmCount: 3, flagCount: 1, myVote: 'CONFIRM' }),
    ]);

    await useTrackerStore.getState().voteOnReport('r1', 'FLAG');

    const report = useTrackerStore.getState().reports[0];
    expect(report.myVote).toBe('FLAG');
    expect(report.confirmCount).toBe(2);
    expect(report.flagCount).toBe(2);
  });

  it('rolls back an optimistic vote if the write fails', async () => {
    mockCastVote.mockRejectedValueOnce(new Error('offline'));
    const store = useTrackerStore.getState();
    store.setReports([makeReport({ id: 'r1', confirmCount: 1, myVote: null })]);

    await useTrackerStore.getState().voteOnReport('r1', 'CONFIRM');

    const report = useTrackerStore.getState().reports[0];
    expect(report.myVote).toBeNull();
    expect(report.confirmCount).toBe(1);
  });

  it('never lets vote counts go negative', async () => {
    const store = useTrackerStore.getState();
    store.setReports([makeReport({ id: 'r1', confirmCount: 0, myVote: 'CONFIRM' })]);

    await useTrackerStore.getState().voteOnReport('r1', 'CONFIRM');

    expect(useTrackerStore.getState().reports[0].confirmCount).toBe(0);
  });

  it('caps the event log at 50 entries', () => {
    const store = useTrackerStore.getState();
    for (let i = 0; i < 60; i++) store.addLog(`entry ${i}`, 'info');
    expect(useTrackerStore.getState().eventLogs.length).toBeLessThanOrEqual(50);
  });

  it('clears filters and selection on reset', () => {
    const store = useTrackerStore.getState();
    store.setSearchQuery('waterlogging');
    store.setCategoryFilter('WATERLOGGING');
    store.selectReport(makeReport());

    store.resetTracker();

    const state = useTrackerStore.getState();
    expect(state.searchQuery).toBe('');
    expect(state.categoryFilter).toBe('ALL');
    expect(state.selectedReport).toBeNull();
    expect(state.trackerState).toBe('IDLE');
  });

  it('tracks viewport bounds for spatial loading', () => {
    const bounds = { minLat: 18.5, minLng: 72.5, maxLat: 19.5, maxLng: 73.5 };
    useTrackerStore.getState().setMapBounds(bounds);
    expect(useTrackerStore.getState().mapBounds).toEqual(bounds);
  });

  it('toggles the about panel and view mode', () => {
    const store = useTrackerStore.getState();

    store.setAboutOpen(true);
    expect(useTrackerStore.getState().aboutOpen).toBe(true);
    store.setAboutOpen(false);
    expect(useTrackerStore.getState().aboutOpen).toBe(false);

    store.setViewMode('LIST');
    expect(useTrackerStore.getState().viewMode).toBe('LIST');
  });
});
