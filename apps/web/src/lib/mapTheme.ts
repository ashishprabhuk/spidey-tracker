import type maplibregl from 'maplibre-gl';
import { PIXEL } from './pixelArt';

export const MAP_STYLE_URL =
  'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

/** Palette applied over the base style to produce the blue pixel-city look. */
const THEME = {
  land: '#10265A',
  landAlt: '#132C66',
  water: '#081536',
  building: '#1A3871',
  roadMinor: '#1F63AE',
  roadMajor: PIXEL.blue,
  roadHighway: PIXEL.cyan,
  boundary: 'rgba(73, 199, 242, 0.45)',
  label: PIXEL.ice,
  labelHalo: '#040A18',
};

function idMatches(id: string, ...needles: string[]): boolean {
  const lower = id.toLowerCase();
  return needles.some((n) => lower.includes(n));
}

function trySet(
  map: maplibregl.Map,
  layerId: string,
  property: string,
  value: unknown
): void {
  try {
    map.setPaintProperty(layerId, property as never, value as never);
  } catch {
    // Layers vary between style versions; skipping one is harmless.
  }
}

/**
 * Recolours the loaded basemap into the SpideyTracker palette.
 *
 * Works off whatever layers the style actually contains rather than a
 * hand-written style document, so an upstream style change degrades to a
 * partially themed map instead of a blank one.
 */
export function applyPixelMapTheme(map: maplibregl.Map): void {
  let layers: maplibregl.LayerSpecification[];

  try {
    layers = map.getStyle()?.layers ?? [];
  } catch {
    return;
  }

  for (const layer of layers) {
    const { id, type } = layer;

    if (type === 'background') {
      trySet(map, id, 'background-color', THEME.land);
      continue;
    }

    if (idMatches(id, 'water', 'ocean', 'sea', 'river', 'lake')) {
      if (type === 'fill') {
        trySet(map, id, 'fill-color', THEME.water);
        trySet(map, id, 'fill-opacity', 1);
      } else if (type === 'line') {
        trySet(map, id, 'line-color', THEME.water);
      }
      continue;
    }

    if (idMatches(id, 'building')) {
      trySet(map, id, 'fill-color', THEME.building);
      trySet(map, id, 'fill-opacity', 0.85);
      continue;
    }

    if (idMatches(id, 'landcover', 'landuse', 'park', 'wood', 'grass', 'sand')) {
      if (type === 'fill') {
        trySet(map, id, 'fill-color', THEME.landAlt);
        trySet(map, id, 'fill-opacity', 0.6);
      }
      continue;
    }

    if (idMatches(id, 'boundary', 'admin')) {
      trySet(map, id, 'line-color', THEME.boundary);
      continue;
    }

    if (type === 'line' && idMatches(id, 'road', 'street', 'tunnel', 'bridge', 'transport')) {
      const color = idMatches(id, 'motorway', 'highway', 'trunk')
        ? THEME.roadHighway
        : idMatches(id, 'primary', 'secondary', 'main')
        ? THEME.roadMajor
        : THEME.roadMinor;

      trySet(map, id, 'line-color', color);
      trySet(map, id, 'line-opacity', 0.95);
      continue;
    }

    if (type === 'symbol') {
      trySet(map, id, 'text-color', THEME.label);
      trySet(map, id, 'text-halo-color', THEME.labelHalo);
      trySet(map, id, 'text-halo-width', 1.6);
      continue;
    }

    // Anything left that still paints a fill gets nudged toward the land tone
    // so no default grey survives.
    if (type === 'fill') {
      trySet(map, id, 'fill-color', THEME.landAlt);
    }
  }
}
