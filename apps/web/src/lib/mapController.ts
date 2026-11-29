import type maplibregl from 'maplibre-gl';

/**
 * Lets console controls that live outside the map component drive the map,
 * without threading a ref through the whole layout.
 */
let instance: maplibregl.Map | null = null;

export function registerMap(map: maplibregl.Map | null): void {
  instance = map;
}

export function getMap(): maplibregl.Map | null {
  return instance;
}

export function zoomIn(): void {
  instance?.zoomIn();
}

export function zoomOut(): void {
  instance?.zoomOut();
}

export function flyTo(coords: { lat: number; lng: number }, zoom = 14): void {
  instance?.flyTo({ center: [coords.lng, coords.lat], zoom, speed: 1.4, essential: true });
}

/**
 * Repositions with no animation. Used for the very first placement, which
 * happens behind the boot screen — animating a move the user cannot see only
 * costs tiles.
 */
export function jumpTo(coords: { lat: number; lng: number }, zoom = 14): void {
  instance?.jumpTo({ center: [coords.lng, coords.lat], zoom });
}

export function togglePitch(): void {
  if (!instance) return;
  const next = instance.getPitch() > 10 ? 0 : 50;
  instance.easeTo({ pitch: next, duration: 400 });
}

export function isPitched(): boolean {
  return (instance?.getPitch() ?? 0) > 10;
}
