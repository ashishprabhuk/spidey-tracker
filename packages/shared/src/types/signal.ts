export type ReportCategory =
  | 'POLICE_CHECKPOINT'
  | 'TRAFFIC_CONGESTION'
  | 'ROAD_ACCIDENT'
  | 'ROAD_CLOSURE'
  | 'ROAD_HAZARD'
  | 'WATERLOGGING'
  | 'PUBLIC_EVENT'
  | 'OTHER';

export type ReportSeverity = 'LOW' | 'MEDIUM' | 'HIGH';

export type ReportStatus = 'ACTIVE' | 'ENDED' | 'EXPIRED';

export interface ReportCategoryConfig {
  id: ReportCategory;
  /** Full display name, used as the report heading. */
  label: string;
  /** Compact name for filter pills and map markers. */
  shortLabel: string;
  icon: string;
  /** Hex colour for markers, chips and borders. Applied inline to survive CSS purging. */
  color: string;
  /** One line explaining what this category means to other users. */
  summary: string;
  /** Helper text shown while composing. */
  hint: string;
  defaultDurationMinutes: number;
  allowedDurations: number[];
  defaultSeverity: ReportSeverity;
  /**
   * Whether free-text detail may be attached. Disabled for categories where
   * open description invites reporting on individual people.
   */
  allowsDescription: boolean;
  /** Safety or scope notice surfaced in the composer and on the report. */
  notice?: string;
}

export const REPORT_CATEGORIES: ReportCategoryConfig[] = [
  {
    id: 'TRAFFIC_CONGESTION',
    label: 'Traffic congestion',
    shortLabel: 'Traffic',
    icon: '🚗',
    color: '#FF9F43',
    summary: 'Slow or stopped traffic on this stretch',
    hint: 'Use this for jams and crawling traffic.',
    defaultDurationMinutes: 60,
    allowedDurations: [15, 30, 60, 120],
    defaultSeverity: 'MEDIUM',
    allowsDescription: true,
  },
  {
    id: 'POLICE_CHECKPOINT',
    label: 'Police checkpoint',
    shortLabel: 'Checkpoint',
    icon: '🛑',
    color: '#6EA8FF',
    summary: 'Checkpoint ahead — expect delays',
    hint: 'Shared so others can expect a delay. Keep it to the location only.',
    defaultDurationMinutes: 30,
    allowedDurations: [15, 30],
    defaultSeverity: 'LOW',
    allowsDescription: false,
    notice:
      'Shared only as a delay signal. Do not describe officers, vehicles or individuals, and never use this to avoid a lawful check.',
  },
  {
    id: 'ROAD_ACCIDENT',
    label: 'Road accident',
    shortLabel: 'Accident',
    icon: '⚠️',
    color: '#EF4B45',
    summary: 'A collision is blocking or slowing this road',
    hint: 'Report the location only. Call 112 for emergencies.',
    defaultDurationMinutes: 60,
    allowedDurations: [30, 60, 120, 180],
    defaultSeverity: 'HIGH',
    allowsDescription: true,
    notice:
      'If anyone is hurt, call 112 first. Do not post photos, names, or vehicle numbers.',
  },
  {
    id: 'ROAD_CLOSURE',
    label: 'Road closure or diversion',
    shortLabel: 'Closure',
    icon: '🚧',
    color: '#C77DFF',
    summary: 'This road is closed or traffic is being diverted',
    hint: 'Use this for barricades, diversions and one-way changes.',
    defaultDurationMinutes: 120,
    allowedDurations: [60, 120, 360],
    defaultSeverity: 'MEDIUM',
    allowsDescription: true,
  },
  {
    id: 'ROAD_HAZARD',
    label: 'Road hazard',
    shortLabel: 'Hazard',
    icon: '🕳️',
    color: '#FFD166',
    summary: 'Something on the road that drivers should watch for',
    hint: 'Potholes, debris, open manholes, fallen branches, stray cattle.',
    defaultDurationMinutes: 120,
    allowedDurations: [60, 120, 360],
    defaultSeverity: 'MEDIUM',
    allowsDescription: true,
  },
  {
    id: 'WATERLOGGING',
    label: 'Waterlogging or flooding',
    shortLabel: 'Water',
    icon: '🌊',
    color: '#35C4F0',
    summary: 'Standing water making this stretch hard to pass',
    hint: 'Mention the depth if you can judge it safely.',
    defaultDurationMinutes: 120,
    allowedDurations: [60, 120, 360],
    defaultSeverity: 'MEDIUM',
    allowsDescription: true,
  },
  {
    id: 'PUBLIC_EVENT',
    label: 'Public event or crowd',
    shortLabel: 'Crowd',
    icon: '👥',
    color: '#63D47A',
    summary: 'A gathering affecting movement nearby',
    hint: 'Processions, markets, rallies, construction crowds.',
    defaultDurationMinutes: 120,
    allowedDurations: [60, 120, 360],
    defaultSeverity: 'LOW',
    allowsDescription: true,
  },
  {
    id: 'OTHER',
    label: 'Other local observation',
    shortLabel: 'Other',
    icon: '📍',
    color: '#8BA9B8',
    summary: 'Something else worth knowing about right now',
    hint: 'Anything time-sensitive that does not fit the categories above.',
    defaultDurationMinutes: 60,
    allowedDurations: [15, 30, 60, 120],
    defaultSeverity: 'LOW',
    allowsDescription: true,
  },
];

export const REPORT_SEVERITIES: { id: ReportSeverity; label: string; hint: string }[] = [
  { id: 'LOW', label: 'Minor', hint: 'Worth knowing, not disruptive' },
  { id: 'MEDIUM', label: 'Moderate', hint: 'Expect a real delay' },
  { id: 'HIGH', label: 'Severe', hint: 'Avoid if you can' },
];

const CATEGORY_BY_ID = new Map<string, ReportCategoryConfig>(
  REPORT_CATEGORIES.map((c) => [c.id, c])
);

const FALLBACK_CATEGORY: ReportCategoryConfig =
  REPORT_CATEGORIES.find((c) => c.id === 'OTHER')!;

/**
 * Resolves a category config by id. Rows written before the current category
 * set still exist in the database, so unknown ids fall back rather than throw.
 */
export function getReportCategory(id: string | null | undefined): ReportCategoryConfig {
  if (!id) return FALLBACK_CATEGORY;
  return CATEGORY_BY_ID.get(id) ?? FALLBACK_CATEGORY;
}

export function isKnownReportCategory(id: string | null | undefined): boolean {
  return !!id && CATEGORY_BY_ID.has(id);
}

export const DURATION_LABELS: Record<number, string> = {
  15: '15 min',
  30: '30 min',
  60: '1 hour',
  120: '2 hours',
  180: '3 hours',
  360: '6 hours',
};

export function formatDuration(minutes: number): string {
  if (DURATION_LABELS[minutes]) return DURATION_LABELS[minutes];
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} hr ${rest} min` : `${hours} hour${hours > 1 ? 's' : ''}`;
}

export interface Report {
  id: string;
  ownerId: string;
  category: ReportCategory;
  /** Derived from the category at write time; the database column is NOT NULL. */
  title: string;
  description?: string | null;
  severity: ReportSeverity;
  latitude: number;
  longitude: number;
  createdAt: string;
  expiresAt: string;
  endedAt?: string | null;
  status: ReportStatus;
  distanceMeters?: number;
  isOwner?: boolean;
  confirmCount?: number;
  flagCount?: number;
  myVote?: 'CONFIRM' | 'FLAG' | null;
}

export interface ReportCreateInput {
  category: ReportCategory;
  description?: string;
  severity: ReportSeverity;
  latitude: number;
  longitude: number;
  durationMinutes: number;
}

export interface ReportQueryFilters {
  latitude?: number;
  longitude?: number;
  radiusMeters?: number;
  category?: ReportCategory | 'ALL';
  searchQuery?: string;
}

/** Reports at or above this many flags are withheld from discovery. */
export const FLAG_HIDE_THRESHOLD = 3;

export function formatReportedAgo(createdAt: string, now: number = Date.now()): string {
  const diffMs = now - new Date(createdAt).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins === 1) return '1 min ago';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours === 1) return '1 hr ago';
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? '1 day ago' : `${days} days ago`;
}

export function formatRemaining(expiresAt: string, now: number = Date.now()): string {
  const diffMs = new Date(expiresAt).getTime() - now;
  if (diffMs <= 0) return 'Expired';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 5) return 'Expires soon';
  if (mins < 60) return `Active for another ${mins} min`;
  const hours = Math.floor(mins / 60);
  const rest = mins % 60;
  if (rest === 0) return `Active for another ${hours} hr`;
  return `Active for another ${hours} hr ${rest} min`;
}

export function isExpiringSoon(expiresAt: string, now: number = Date.now()): boolean {
  const diffMs = new Date(expiresAt).getTime() - now;
  return diffMs > 0 && diffMs < 5 * 60 * 1000;
}

/** Remaining lifetime as a 0-100 percentage, for progress indicators. */
export function remainingPercent(
  createdAt: string,
  expiresAt: string,
  now: number = Date.now()
): number {
  const start = new Date(createdAt).getTime();
  const end = new Date(expiresAt).getTime();
  const total = Math.max(end - start, 1);
  const left = end - now;
  return Math.max(0, Math.min(100, Math.round((left / total) * 100)));
}
