import { Report } from '@tn-spider-tracker/shared';
import { PIXEL } from './pixelArt';

export type MarkerState = 'CONFIRMED' | 'SEVERE' | 'MODERATE' | 'MINOR';

export interface MarkerStateStyle {
  id: MarkerState;
  label: string;
  /** Plain-language meaning, surfaced in the on-screen legend. */
  meaning: string;
  body: string;
  highlight: string;
}

/**
 * Marker colour encodes the report's state, never its category — the glyph
 * inside the marker carries the category. Every value here is explained to the
 * user by the map legend.
 */
export const MARKER_STATES: MarkerStateStyle[] = [
  {
    id: 'CONFIRMED',
    label: 'Backed by others',
    meaning: 'At least one other person says this is still there. Not officially verified.',
    body: PIXEL.green,
    highlight: PIXEL.mint,
  },
  {
    id: 'SEVERE',
    label: 'Severe',
    meaning: 'Reported as a major disruption. Avoid if you can.',
    body: PIXEL.red,
    highlight: PIXEL.coral,
  },
  {
    id: 'MODERATE',
    label: 'Moderate',
    meaning: 'Reported as a real but passable delay.',
    body: PIXEL.orange,
    highlight: PIXEL.cream,
  },
  {
    id: 'MINOR',
    label: 'Minor',
    meaning: 'Worth knowing about, but not disruptive.',
    body: PIXEL.cyan,
    highlight: PIXEL.ice,
  },
];

const BY_ID = new Map(MARKER_STATES.map((s) => [s.id, s]));

export function markerStateFor(report: Report): MarkerState {
  const confirms = report.confirmCount ?? 0;
  const flags = report.flagCount ?? 0;

  // Community backing outranks severity, but only while it is uncontested.
  if (confirms > 0 && confirms > flags) return 'CONFIRMED';
  if (report.severity === 'HIGH') return 'SEVERE';
  if (report.severity === 'MEDIUM') return 'MODERATE';
  return 'MINOR';
}

export function markerStyleFor(report: Report): MarkerStateStyle {
  return BY_ID.get(markerStateFor(report)) ?? MARKER_STATES[3];
}

/** Severity-only lookup, for previewing a report that has no votes yet. */
export function markerStyleForSeverity(severity: Report['severity']): MarkerStateStyle {
  const id: MarkerState =
    severity === 'HIGH' ? 'SEVERE' : severity === 'MEDIUM' ? 'MODERATE' : 'MINOR';
  return BY_ID.get(id) ?? MARKER_STATES[3];
}
