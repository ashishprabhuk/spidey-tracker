import { describe, it, expect } from 'vitest';
import {
  ReportCategorySchema,
  ReportSeveritySchema,
  ReportCreateSchema,
  ReportQuerySchema,
  BoundingBoxSchema,
} from './signal.js';
import {
  REPORT_CATEGORIES,
  getReportCategory,
  isKnownReportCategory,
  formatDuration,
  formatReportedAgo,
  formatRemaining,
  isExpiringSoon,
  remainingPercent,
} from '../types/signal.js';

const baseInput = {
  category: 'TRAFFIC_CONGESTION' as const,
  severity: 'MEDIUM' as const,
  latitude: 13.0827,
  longitude: 80.2707,
  durationMinutes: 60,
};

describe('ReportCategorySchema', () => {
  it('accepts every configured category', () => {
    for (const category of REPORT_CATEGORIES) {
      expect(ReportCategorySchema.parse(category.id)).toBe(category.id);
    }
  });

  it('rejects categories from the retired superhero set', () => {
    expect(() => ReportCategorySchema.parse('WALL_CRAWLING')).toThrow();
    expect(() => ReportCategorySchema.parse('SPIDEY_SENSE')).toThrow();
  });

  it('rejects unknown values', () => {
    expect(() => ReportCategorySchema.parse('')).toThrow();
    expect(() => ReportCategorySchema.parse('NOT_A_CATEGORY')).toThrow();
  });
});

describe('ReportSeveritySchema', () => {
  it('accepts the three severity levels', () => {
    expect(ReportSeveritySchema.parse('LOW')).toBe('LOW');
    expect(ReportSeveritySchema.parse('MEDIUM')).toBe('MEDIUM');
    expect(ReportSeveritySchema.parse('HIGH')).toBe('HIGH');
  });

  it('rejects anything else', () => {
    expect(() => ReportSeveritySchema.parse('CRITICAL')).toThrow();
  });
});

describe('ReportCreateSchema', () => {
  it('accepts a valid report', () => {
    expect(ReportCreateSchema.safeParse(baseInput).success).toBe(true);
  });

  it('accepts an optional description', () => {
    const result = ReportCreateSchema.safeParse({
      ...baseInput,
      description: 'Backed up from the signal to the flyover.',
    });
    expect(result.success).toBe(true);
  });

  it('rejects a description over 280 characters', () => {
    const result = ReportCreateSchema.safeParse({
      ...baseInput,
      description: 'x'.repeat(281),
    });
    expect(result.success).toBe(false);
  });

  it('rejects out-of-range coordinates', () => {
    expect(ReportCreateSchema.safeParse({ ...baseInput, latitude: 91 }).success).toBe(false);
    expect(ReportCreateSchema.safeParse({ ...baseInput, latitude: -91 }).success).toBe(false);
    expect(ReportCreateSchema.safeParse({ ...baseInput, longitude: 181 }).success).toBe(false);
    expect(ReportCreateSchema.safeParse({ ...baseInput, longitude: -181 }).success).toBe(false);
  });

  it('enforces the per-category duration list', () => {
    // 360 minutes is allowed for closures but not for congestion.
    expect(
      ReportCreateSchema.safeParse({ ...baseInput, durationMinutes: 360 }).success
    ).toBe(false);

    expect(
      ReportCreateSchema.safeParse({
        ...baseInput,
        category: 'ROAD_CLOSURE',
        durationMinutes: 360,
      }).success
    ).toBe(true);
  });

  it('caps police checkpoint reports at 30 minutes', () => {
    const checkpoint = { ...baseInput, category: 'POLICE_CHECKPOINT' as const, severity: 'LOW' as const };

    expect(ReportCreateSchema.safeParse({ ...checkpoint, durationMinutes: 30 }).success).toBe(true);
    expect(ReportCreateSchema.safeParse({ ...checkpoint, durationMinutes: 60 }).success).toBe(false);
    expect(ReportCreateSchema.safeParse({ ...checkpoint, durationMinutes: 360 }).success).toBe(false);
  });

  it('refuses free-text details on police checkpoint reports', () => {
    const result = ReportCreateSchema.safeParse({
      ...baseInput,
      category: 'POLICE_CHECKPOINT',
      durationMinutes: 30,
      description: 'Two officers near the junction',
    });
    expect(result.success).toBe(false);
  });

  it('still accepts a police checkpoint report with no details', () => {
    const result = ReportCreateSchema.safeParse({
      ...baseInput,
      category: 'POLICE_CHECKPOINT',
      durationMinutes: 30,
    });
    expect(result.success).toBe(true);
  });

  it('rejects non-integer or negative durations', () => {
    expect(ReportCreateSchema.safeParse({ ...baseInput, durationMinutes: 0 }).success).toBe(false);
    expect(ReportCreateSchema.safeParse({ ...baseInput, durationMinutes: -30 }).success).toBe(false);
    expect(ReportCreateSchema.safeParse({ ...baseInput, durationMinutes: 42.5 }).success).toBe(false);
  });
});

describe('category configuration', () => {
  it('gives every category a complete, self-contained config', () => {
    for (const category of REPORT_CATEGORIES) {
      expect(category.label.length).toBeGreaterThan(0);
      expect(category.shortLabel.length).toBeGreaterThan(0);
      expect(category.icon.length).toBeGreaterThan(0);
      expect(category.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(category.allowedDurations.length).toBeGreaterThan(0);
      expect(category.allowedDurations).toContain(category.defaultDurationMinutes);
    }
  });

  it('keeps category ids unique', () => {
    const ids = REPORT_CATEGORIES.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('disables free text only where a notice explains why', () => {
    for (const category of REPORT_CATEGORIES) {
      if (!category.allowsDescription) {
        expect(category.notice).toBeTruthy();
      }
    }
  });

  it('falls back to OTHER for retired or unknown category ids', () => {
    expect(getReportCategory('SPIDEY_SENSE').id).toBe('OTHER');
    expect(getReportCategory(null).id).toBe('OTHER');
    expect(getReportCategory(undefined).id).toBe('OTHER');
    expect(getReportCategory('WATERLOGGING').id).toBe('WATERLOGGING');
  });

  it('reports whether a category id is known', () => {
    expect(isKnownReportCategory('ROAD_HAZARD')).toBe(true);
    expect(isKnownReportCategory('SWINGING')).toBe(false);
    expect(isKnownReportCategory(null)).toBe(false);
  });
});

describe('formatDuration', () => {
  it('formats the preset durations', () => {
    expect(formatDuration(15)).toBe('15 min');
    expect(formatDuration(60)).toBe('1 hour');
    expect(formatDuration(120)).toBe('2 hours');
    expect(formatDuration(360)).toBe('6 hours');
  });

  it('formats arbitrary durations', () => {
    expect(formatDuration(45)).toBe('45 min');
    expect(formatDuration(90)).toBe('1 hr 30 min');
  });
});

describe('relative time helpers', () => {
  const now = new Date('2026-06-01T12:00:00Z').getTime();
  const minutesAgo = (m: number) => new Date(now - m * 60000).toISOString();
  const minutesAhead = (m: number) => new Date(now + m * 60000).toISOString();

  it('formats how long ago a report was made', () => {
    expect(formatReportedAgo(minutesAgo(0), now)).toBe('Just now');
    expect(formatReportedAgo(minutesAgo(1), now)).toBe('1 min ago');
    expect(formatReportedAgo(minutesAgo(18), now)).toBe('18 min ago');
    expect(formatReportedAgo(minutesAgo(60), now)).toBe('1 hr ago');
    expect(formatReportedAgo(minutesAgo(200), now)).toBe('3 hr ago');
    expect(formatReportedAgo(minutesAgo(60 * 24), now)).toBe('1 day ago');
  });

  it('formats remaining lifetime in plain language', () => {
    expect(formatRemaining(minutesAhead(18), now)).toBe('Active for another 18 min');
    expect(formatRemaining(minutesAhead(90), now)).toBe('Active for another 1 hr 30 min');
    expect(formatRemaining(minutesAhead(120), now)).toBe('Active for another 2 hr');
    expect(formatRemaining(minutesAhead(2), now)).toBe('Expires soon');
    expect(formatRemaining(minutesAgo(5), now)).toBe('Expired');
  });

  it('flags reports that are about to expire', () => {
    expect(isExpiringSoon(minutesAhead(2), now)).toBe(true);
    expect(isExpiringSoon(minutesAhead(30), now)).toBe(false);
    expect(isExpiringSoon(minutesAgo(1), now)).toBe(false);
  });

  it('computes remaining lifetime as a percentage', () => {
    expect(remainingPercent(minutesAgo(0), minutesAhead(60), now)).toBe(100);
    expect(remainingPercent(minutesAgo(30), minutesAhead(30), now)).toBe(50);
    expect(remainingPercent(minutesAgo(60), minutesAhead(0), now)).toBe(0);
    // Already past expiry clamps to zero rather than going negative.
    expect(remainingPercent(minutesAgo(90), minutesAgo(30), now)).toBe(0);
  });
});

describe('ReportQuerySchema', () => {
  it('applies a default radius', () => {
    expect(ReportQuerySchema.parse({}).radiusMeters).toBe(10000);
  });

  it('coerces string query parameters', () => {
    const result = ReportQuerySchema.parse({
      latitude: '19.076',
      longitude: '72.877',
      radiusMeters: '5000',
    });
    expect(result.latitude).toBe(19.076);
    expect(result.radiusMeters).toBe(5000);
  });
});

describe('BoundingBoxSchema', () => {
  it('accepts a well-formed box', () => {
    const result = BoundingBoxSchema.safeParse({
      minLat: 18.9,
      minLng: 72.7,
      maxLat: 19.2,
      maxLng: 73.0,
    });
    expect(result.success).toBe(true);
  });

  it('rejects an inverted box', () => {
    expect(
      BoundingBoxSchema.safeParse({ minLat: 19.2, minLng: 72.7, maxLat: 18.9, maxLng: 73.0 })
        .success
    ).toBe(false);
    expect(
      BoundingBoxSchema.safeParse({ minLat: 18.9, minLng: 73.0, maxLat: 19.2, maxLng: 72.7 })
        .success
    ).toBe(false);
  });
});
