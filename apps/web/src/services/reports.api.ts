import { supabase } from '../lib/supabase';
import {
  Report,
  ReportCreateInput,
  ReportSeverity,
  getReportCategory,
} from '@tn-spider-tracker/shared';

export type ReportVote = 'CONFIRM' | 'FLAG';

export interface BoundingBox {
  minLat: number;
  minLng: number;
  maxLat: number;
  maxLng: number;
}

/** Strips markup so stored text can never be interpreted as HTML downstream. */
function sanitize(text: string): string {
  return text.replace(/<[^>]*>/g, '').trim();
}

function mapRpcRow(row: any): Report {
  const category = getReportCategory(row.category);
  return {
    id: row.id,
    ownerId: row.owner_id || '',
    category: category.id,
    title: row.title || category.label,
    description: row.description ?? null,
    severity: (row.priority as ReportSeverity) || category.defaultSeverity,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    createdAt: row.created_at || new Date().toISOString(),
    expiresAt: row.expires_at || new Date().toISOString(),
    endedAt: row.ended_at ?? null,
    status: row.status || 'ACTIVE',
    distanceMeters: row.distance_meters != null ? Number(row.distance_meters) : undefined,
  };
}

/** Parses the `location` geography column, which arrives as WKT or GeoJSON. */
function parseLocation(location: any): { lat: number; lng: number } | null {
  if (!location) return null;

  if (typeof location === 'string') {
    const match = location.match(/POINT\s*\(\s*(-?[\d.]+)\s+(-?[\d.]+)\s*\)/i);
    if (match) {
      return { lng: parseFloat(match[1]), lat: parseFloat(match[2]) };
    }
    return null;
  }

  if (typeof location === 'object' && Array.isArray(location.coordinates)) {
    return { lng: Number(location.coordinates[0]), lat: Number(location.coordinates[1]) };
  }

  return null;
}

function mapTableRow(row: any): Report | null {
  const coords = parseLocation(row.location);
  if (!coords) return null;

  const category = getReportCategory(row.category);
  return {
    id: row.id,
    ownerId: row.owner_id || '',
    category: category.id,
    title: row.title || category.label,
    description: row.description ?? null,
    severity: (row.priority as ReportSeverity) || category.defaultSeverity,
    latitude: coords.lat,
    longitude: coords.lng,
    createdAt: row.created_at || new Date().toISOString(),
    expiresAt: row.expires_at || new Date().toISOString(),
    endedAt: row.ended_at ?? null,
    status: row.status || 'ACTIVE',
  };
}

export async function createReport(input: ReportCreateInput): Promise<Report | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('Session not ready. Please refresh and try again.');
  }

  const category = getReportCategory(input.category);

  // The category config is the source of truth for lifetime; the database
  // trigger clamps this again so a tampered client cannot outlive the cap.
  const durationMinutes = category.allowedDurations.includes(input.durationMinutes)
    ? input.durationMinutes
    : category.defaultDurationMinutes;

  const description =
    category.allowsDescription && input.description?.trim()
      ? sanitize(input.description)
      : null;

  const { data, error } = await supabase
    .from('signals')
    .insert({
      owner_id: user.id,
      category: category.id,
      // `title` is NOT NULL in the schema and is not user-authored any more.
      title: category.label,
      description,
      icon: category.icon,
      priority: input.severity,
      location: `POINT(${input.longitude} ${input.latitude})`,
      expires_at: new Date(Date.now() + durationMinutes * 60 * 1000).toISOString(),
    })
    .select()
    .single();

  if (error) {
    if (error.message?.includes('RATE_LIMIT')) {
      throw new Error('You have reported a lot recently. Please wait a few minutes.');
    }
    throw error;
  }

  return data ? mapTableRow(data) : null;
}

export async function getReportsInBbox(bbox: BoundingBox): Promise<Report[]> {
  const { data, error } = await supabase.rpc('get_signals_in_bbox', {
    min_lat: bbox.minLat,
    min_long: bbox.minLng,
    max_lat: bbox.maxLat,
    max_long: bbox.maxLng,
  });

  if (error) throw error;
  return (data || []).map(mapRpcRow);
}

export async function getNearbyReports(
  latitude: number,
  longitude: number,
  radiusMeters = 5000
): Promise<Report[]> {
  const { data, error } = await supabase.rpc('get_nearby_signals', {
    lat: latitude,
    long: longitude,
    radius_meters: radiusMeters,
  });

  if (error) throw error;
  return (data || []).map(mapRpcRow);
}

export async function fetchActiveReports(): Promise<Report[]> {
  const { data, error } = await supabase
    .from('signals')
    .select('*')
    .eq('status', 'ACTIVE')
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) throw error;
  return (data || []).map(mapTableRow).filter((r): r is Report => r !== null);
}

export async function endReport(reportId: string): Promise<void> {
  const { error } = await supabase
    .from('signals')
    .update({ status: 'ENDED', ended_at: new Date().toISOString() })
    .eq('id', reportId);

  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Community trust. The backing table ships in a migration that may not be
// applied yet, so every path here degrades to "voting unavailable" instead of
// surfacing errors to the user.
// ---------------------------------------------------------------------------

let votesAvailable = true;

export function areVotesAvailable(): boolean {
  return votesAvailable;
}

function isMissingVotesTable(error: any): boolean {
  // 42P01 = undefined_table, PGRST205 = schema cache miss for unknown relation.
  return error?.code === '42P01' || error?.code === 'PGRST205';
}

export interface VoteSummary {
  confirmCount: number;
  flagCount: number;
  myVote: ReportVote | null;
}

export async function fetchVoteSummaries(
  reportIds: string[]
): Promise<Map<string, VoteSummary>> {
  const summaries = new Map<string, VoteSummary>();
  if (!votesAvailable || reportIds.length === 0) return summaries;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from('report_votes')
    .select('signal_id, voter_id, vote')
    .in('signal_id', reportIds);

  if (error) {
    if (isMissingVotesTable(error)) votesAvailable = false;
    return summaries;
  }

  for (const row of data || []) {
    const existing =
      summaries.get(row.signal_id) ?? { confirmCount: 0, flagCount: 0, myVote: null };

    if (row.vote === 'CONFIRM') existing.confirmCount += 1;
    if (row.vote === 'FLAG') existing.flagCount += 1;
    if (user && row.voter_id === user.id) existing.myVote = row.vote as ReportVote;

    summaries.set(row.signal_id, existing);
  }

  return summaries;
}

export async function castVote(reportId: string, vote: ReportVote): Promise<void> {
  if (!votesAvailable) {
    throw new Error('Community feedback is not enabled yet.');
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error('Session not ready. Please refresh and try again.');

  const { error } = await supabase
    .from('report_votes')
    .upsert(
      { signal_id: reportId, voter_id: user.id, vote },
      { onConflict: 'signal_id,voter_id' }
    );

  if (error) {
    if (isMissingVotesTable(error)) {
      votesAvailable = false;
      throw new Error('Community feedback is not enabled yet.');
    }
    throw error;
  }
}

export async function withdrawVote(reportId: string): Promise<void> {
  if (!votesAvailable) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return;

  const { error } = await supabase
    .from('report_votes')
    .delete()
    .eq('signal_id', reportId)
    .eq('voter_id', user.id);

  if (error && isMissingVotesTable(error)) votesAvailable = false;
}

// ---------------------------------------------------------------------------
// Realtime
// ---------------------------------------------------------------------------

let realtimeChannel: ReturnType<typeof supabase.channel> | null = null;

export function subscribeToReports(
  onInsert: (report: Report) => void,
  onUpdate: (report: Report) => void
) {
  if (realtimeChannel) {
    supabase.removeChannel(realtimeChannel);
  }

  realtimeChannel = supabase
    .channel('public:signals')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'signals' },
      (payload) => {
        const report = payload.new ? mapTableRow(payload.new) : null;
        if (report) onInsert(report);
      }
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'signals' },
      (payload) => {
        const report = payload.new ? mapTableRow(payload.new) : null;
        if (report) onUpdate(report);
      }
    )
    .subscribe();

  return () => {
    if (realtimeChannel) {
      supabase.removeChannel(realtimeChannel);
      realtimeChannel = null;
    }
  };
}
