import React, { useEffect, useRef, useState, useCallback } from 'react';
import maplibregl from 'maplibre-gl';
import { useTrackerStore, filterReports } from '../../stores/useTrackerStore';
import { getReportCategory } from '@tn-spider-tracker/shared';
import { markerSpriteSvg, userDotSvg, PIXEL } from '../../lib/pixelArt';
import { markerStyleFor } from '../../lib/markerState';
import { applyPixelMapTheme, MAP_STYLE_URL } from '../../lib/mapTheme';
import { registerMap } from '../../lib/mapController';
import { MapLegend } from './MapLegend';

export const TrackerMap: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());

  const [mapLoaded, setMapLoaded] = useState(false);
  const [center, setCenter] = useState({ lat: 19.076, lng: 72.8777 });

  const {
    reports,
    selectedReport,
    categoryFilter,
    searchQuery,
    selectReport,
    userLocation,
    placingReport,
    setPendingCoords,
    setPlacingReport,
    setComposerOpen,
    requestUserLocation,
    addLog,
    checkExpirations,
    navTargetCoords,
    loadReportsForBounds,
    setMapBounds,
  } = useTrackerStore();

  const placingRef = useRef(placingReport);
  placingRef.current = placingReport;

  const syncBounds = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    const bounds = map.getBounds();
    setMapBounds({
      minLat: bounds.getSouth(),
      minLng: bounds.getWest(),
      maxLat: bounds.getNorth(),
      maxLng: bounds.getEast(),
    });

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(loadReportsForBounds, 500);
  }, [setMapBounds, loadReportsForBounds]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: MAP_STYLE_URL,
        center: [userLocation.lng, userLocation.lat],
        zoom: 12,
        attributionControl: false,
      });
    } catch (e) {
      console.warn('MapLibre failed to initialise:', e);
      return;
    }

    mapRef.current = map;
    registerMap(map);

    map.on('load', () => {
      applyPixelMapTheme(map);
      setMapLoaded(true);
      addLog('MAP ONLINE', 'system');
      requestUserLocation();
      syncBounds();
    });

    // Re-apply after any style reload so the theme is never lost.
    map.on('styledata', () => applyPixelMapTheme(map));

    map.on('moveend', () => {
      const c = map.getCenter();
      setCenter({ lat: c.lat, lng: c.lng });
      syncBounds();
    });

    map.on('click', (e) => {
      if (!placingRef.current) return;
      setPendingCoords({ lat: e.lngLat.lat, lng: e.lngLat.lng });
      setPlacingReport(false);
      setComposerOpen(true);
    });

    map.on('error', (e) => console.warn('MapLibre:', e?.error?.message ?? e));

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      markersRef.current.clear();
      userMarkerRef.current = null;
      registerMap(null);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Crosshair cursor while choosing a spot.
  useEffect(() => {
    const canvas = mapRef.current?.getCanvas();
    if (canvas) canvas.style.cursor = placingReport ? 'crosshair' : '';
  }, [placingReport, mapLoaded]);

  useEffect(() => {
    const interval = setInterval(checkExpirations, 10000);
    return () => clearInterval(interval);
  }, [checkExpirations]);

  useEffect(() => {
    if (!mapRef.current || !navTargetCoords) return;
    mapRef.current.flyTo({
      center: [navTargetCoords.lng, navTargetCoords.lat],
      zoom: 13,
      speed: 1.4,
      essential: true,
    });
  }, [navTargetCoords]);

  useEffect(() => {
    if (!mapRef.current || !selectedReport) return;
    mapRef.current.flyTo({
      center: [selectedReport.longitude, selectedReport.latitude],
      zoom: 15,
      speed: 1.4,
      essential: true,
    });
  }, [selectedReport]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    if (!userMarkerRef.current) {
      const el = document.createElement('div');
      el.className = 'relative flex items-center justify-center';
      el.innerHTML = `
        <span class="absolute w-9 h-9 px-marker-ring" style="color:${PIXEL.ice}"></span>
        ${userDotSvg(20)}
      `;
      userMarkerRef.current = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([userLocation.lng, userLocation.lat])
        .addTo(map);
    } else {
      userMarkerRef.current.setLngLat([userLocation.lng, userLocation.lat]);
    }
  }, [userLocation, mapLoaded]);

  const visibleReports = filterReports(reports, { categoryFilter, searchQuery });

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    const visibleIds = new Set(visibleReports.map((r) => r.id));

    markersRef.current.forEach((marker, id) => {
      if (!visibleIds.has(id)) {
        marker.remove();
        markersRef.current.delete(id);
      }
    });

    for (const report of visibleReports) {
      const category = getReportCategory(report.category);
      const style = markerStyleFor(report);
      const isSelected = selectedReport?.id === report.id;
      const isNew = !seenIdsRef.current.has(report.id);
      seenIdsRef.current.add(report.id);

      markersRef.current.get(report.id)?.remove();

      const el = document.createElement('div');
      el.className = `px-marker ${isNew ? 'px-marker-new' : ''}`;
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute(
        'aria-label',
        `${category.label}, ${style.label}. Open report details.`
      );
      el.innerHTML = `
        <div class="relative flex flex-col items-center">
          ${
            style.id === 'SEVERE'
              ? `<span class="absolute top-0 w-[34px] h-[34px] px-marker-ring" style="color:${style.body}"></span>`
              : ''
          }
          ${markerSpriteSvg({
            categoryId: category.id,
            body: style.body,
            highlight: style.highlight,
            selected: isSelected,
            size: isSelected ? 40 : 34,
          })}
          ${
            isSelected
              ? `<span class="font-pixel text-[7px] uppercase mt-1 px-1 py-[3px] whitespace-nowrap"
                    style="background:${style.body};color:${PIXEL.ink};box-shadow:0 0 0 3px ${PIXEL.ink}">
                   ${category.shortLabel}
                 </span>`
              : ''
          }
        </div>
      `;

      const open = (e: Event) => {
        e.stopPropagation();
        selectReport(report);
      };
      el.addEventListener('click', open);
      el.addEventListener('keydown', (e) => {
        if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') open(e);
      });

      markersRef.current.set(
        report.id,
        new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat([report.longitude, report.latitude])
          .addTo(map)
      );
    }
  }, [visibleReports, selectedReport, mapLoaded, selectReport]);

  return (
    <div className="relative w-full h-full overflow-hidden px-map-surface" style={{ background: PIXEL.map }}>
      <div ref={containerRef} className="w-full h-full absolute inset-0 z-0" />

      {/* Pixel grain over the live map. */}
      <div className="absolute inset-0 z-[1] pointer-events-none px-map-grid opacity-70" />

      {/* Coordinate readouts, as on the reference console. */}
      <div className="absolute top-2 left-2 z-10 pointer-events-none">
        <span
          className="font-pixel text-[7px] px-1.5 py-1 inline-block"
          style={{ background: PIXEL.void, color: PIXEL.ice, boxShadow: `0 0 0 2px ${PIXEL.ink}` }}
        >
          {center.lat.toFixed(3)}N {center.lng.toFixed(3)}E
        </span>
      </div>

      <MapLegend />

      {placingReport && (
        <>
          <div className="absolute inset-0 z-20 pointer-events-none border-[6px]" style={{ borderColor: PIXEL.orange }} />
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-30 pointer-events-none w-[min(22rem,90vw)]">
            <div
              className="animate-pixel-drop px-3 py-2 font-pixel text-[8px] uppercase text-center leading-relaxed"
              style={{ background: PIXEL.orange, color: PIXEL.ink, boxShadow: `0 0 0 4px ${PIXEL.ink}` }}
            >
              Tap the map to drop your report
            </div>
          </div>
        </>
      )}
    </div>
  );
};
