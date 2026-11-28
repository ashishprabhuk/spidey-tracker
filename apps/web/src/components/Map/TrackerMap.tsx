import React, { useEffect, useRef, useState, useCallback } from 'react';
import maplibregl from 'maplibre-gl';
import { useTrackerStore, filterReports } from '../../stores/useTrackerStore';
import { ZoomIn, ZoomOut, Navigation } from 'lucide-react';
import { getReportCategory, isExpiringSoon } from '@tn-spider-tracker/shared';
import { TacticalRadar } from './TacticalRadar';

export const TrackerMap: React.FC = () => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [center, setCenter] = useState({ lat: 19.076, lng: 72.8777 });

  const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    trackerState,
    reports,
    selectedReport,
    categoryFilter,
    searchQuery,
    selectReport,
    userLocation,
    locationState,
    requestUserLocation,
    addLog,
    checkExpirations,
    navTargetCoords,
    loadReportsForBounds,
    setMapBounds,
  } = useTrackerStore();

  const syncBounds = useCallback(() => {
    if (!map.current) return;
    const bounds = map.current.getBounds();
    setMapBounds({
      minLat: bounds.getSouth(),
      minLng: bounds.getWest(),
      maxLat: bounds.getNorth(),
      maxLng: bounds.getEast(),
    });

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      loadReportsForBounds();
    }, 500);
  }, [setMapBounds, loadReportsForBounds]);

  useEffect(() => {
    if (!map.current || !navTargetCoords) return;
    map.current.flyTo({
      center: [navTargetCoords.lng, navTargetCoords.lat],
      zoom: 13,
      speed: 1.4,
      essential: true,
    });
  }, [navTargetCoords]);

  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    try {
      map.current = new maplibregl.Map({
        container: mapContainer.current,
        style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
        center: [userLocation.lng, userLocation.lat],
        zoom: 12,
        attributionControl: false,
      });

      map.current.on('load', () => {
        setMapLoaded(true);
        addLog('MAP READY', 'system');
        requestUserLocation();
        syncBounds();
      });

      map.current.on('moveend', () => {
        if (!map.current) return;
        const c = map.current.getCenter();
        setCenter({ lat: c.lat, lng: c.lng });
        syncBounds();
      });

      map.current.on('error', () => {
        console.warn('MapLibre style failed to load');
      });
    } catch (e) {
      console.warn('MapLibre init error:', e);
      setMapLoaded(false);
    }

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      markersRef.current.clear();
      userMarkerRef.current = null;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(checkExpirations, 10000);
    return () => clearInterval(interval);
  }, [checkExpirations]);

  useEffect(() => {
    if (!map.current || !selectedReport) return;
    map.current.flyTo({
      center: [selectedReport.longitude, selectedReport.latitude],
      zoom: 15,
      speed: 1.4,
      essential: true,
    });
  }, [selectedReport]);

  // Keep the user's position marker in sync.
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    if (!userMarkerRef.current) {
      const el = document.createElement('div');
      el.innerHTML = `
        <div class="relative flex items-center justify-center">
          <div class="w-8 h-8 rounded-full bg-[#28A9D6]/30 border border-[#8DEBFF] animate-ping absolute"></div>
          <div class="w-5 h-5 rounded-full bg-[#164B8C] border-2 border-[#8DEBFF] shadow-[0_0_10px_#8DEBFF]"></div>
        </div>
      `;
      userMarkerRef.current = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([userLocation.lng, userLocation.lat])
        .addTo(map.current);
    } else {
      userMarkerRef.current.setLngLat([userLocation.lng, userLocation.lat]);
    }
  }, [userLocation, mapLoaded]);

  const visibleReports = filterReports(reports, { categoryFilter, searchQuery });

  // Reconcile report markers against the visible set.
  useEffect(() => {
    if (!map.current || !mapLoaded) return;
    const currentMap = map.current;

    const visibleIds = new Set(visibleReports.map((r) => r.id));
    markersRef.current.forEach((marker, id) => {
      if (!visibleIds.has(id)) {
        marker.remove();
        markersRef.current.delete(id);
      }
    });

    visibleReports.forEach((report) => {
      const category = getReportCategory(report.category);
      const isSelected = selectedReport?.id === report.id;
      const soon = isExpiringSoon(report.expiresAt);

      const existing = markersRef.current.get(report.id);
      if (existing) {
        existing.remove();
        markersRef.current.delete(report.id);
      }

      const el = document.createElement('div');
      el.className = 'cursor-pointer';
      el.innerHTML = `
        <div class="relative flex flex-col items-center group">
          ${
            report.severity === 'HIGH'
              ? `<div class="w-11 h-11 rounded-full absolute animate-ping" style="border:2px solid ${category.color}"></div>`
              : ''
          }
          <div
            class="w-9 h-9 border-2 flex items-center justify-center shadow-lg transition-transform group-hover:scale-110"
            style="
              background-color:${isSelected ? category.color : '#0B1728'};
              border-color:${isSelected ? '#FFFFFF' : category.color};
              box-shadow:0 0 12px ${category.color}99;
              ${soon ? 'opacity:0.7;' : ''}
            "
          >
            <span class="text-base leading-none">${category.icon}</span>
          </div>
          <div
            class="mt-1 text-[9px] font-mono font-bold px-1.5 py-0.5 border whitespace-nowrap shadow-md"
            style="
              background-color:${isSelected ? category.color : 'rgba(7,17,31,0.92)'};
              color:${isSelected ? '#07111F' : category.color};
              border-color:${isSelected ? '#FFFFFF' : '#1C55A0'};
            "
          >${category.shortLabel}</div>
        </div>
      `;

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        selectReport(report);
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([report.longitude, report.latitude])
        .addTo(currentMap);

      markersRef.current.set(report.id, marker);
    });
  }, [visibleReports, selectedReport, mapLoaded, selectReport]);

  const locateMe = async () => {
    const pos = await requestUserLocation();
    if (pos && map.current) {
      map.current.flyTo({ center: [pos.lng, pos.lat], zoom: 14, speed: 1.5 });
    }
  };

  const isScanning = trackerState === 'SCANNING';

  return (
    <div className="relative w-full h-full bg-[#040A14] overflow-hidden select-none">
      <div ref={mapContainer} className="w-full h-full absolute inset-0 z-0" />

      <div className="absolute inset-0 z-10 pointer-events-none border-2 border-[#1C55A0]/40">
        <div className="absolute top-2 left-2 text-[10px] font-mono text-[#8DEBFF]/70 bg-[#07111F]/80 p-1 border border-[#1C55A0]">
          {center.lat.toFixed(4)}, {center.lng.toFixed(4)}
        </div>
        <div className="absolute top-2 right-2 text-[10px] font-mono text-[#8DEBFF]/70 bg-[#07111F]/80 p-1 border border-[#1C55A0]">
          {visibleReports.length} ACTIVE
        </div>
      </div>

      {isScanning && (
        <div className="absolute inset-0 z-20 pointer-events-none flex items-center justify-center">
          <div className="w-[420px] h-[420px] rounded-full border-2 border-[#8DEBFF]/40 animate-ping absolute" />
          <div className="bg-[#0B1728]/90 border-2 border-[#28A9D6] px-4 py-2 text-[#8DEBFF] font-arcade text-xs font-bold uppercase tracking-widest z-30 shadow-[0_0_20px_rgba(40,169,214,0.6)]">
            SCANNING THIS AREA…
          </div>
        </div>
      )}

      <div className="absolute right-4 bottom-14 md:bottom-6 z-30 flex items-end space-x-2 pointer-events-auto">
        <div className="flex flex-col space-y-1.5 mb-1">
          <button
            onClick={() => map.current?.zoomIn()}
            className="w-8 h-8 bg-[#0D2235]/90 border border-[#28A9D6] text-[#8DEBFF] hover:bg-[#164B8C] active:scale-95 flex items-center justify-center shadow-lg transition-all"
            title="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() => map.current?.zoomOut()}
            className="w-8 h-8 bg-[#0D2235]/90 border border-[#28A9D6] text-[#8DEBFF] hover:bg-[#164B8C] active:scale-95 flex items-center justify-center shadow-lg transition-all"
            title="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={locateMe}
            className={`w-8 h-8 border flex items-center justify-center shadow-lg transition-all active:scale-95 ${
              locationState === 'granted'
                ? 'bg-[#164B8C] border-[#63D47A] text-[#63D47A]'
                : 'bg-[#0D2235]/90 border-[#FF9F43] text-[#FF9F43]'
            }`}
            title="Find my location"
          >
            <Navigation
              className={`w-4 h-4 ${locationState === 'requesting' ? 'animate-spin' : ''}`}
            />
          </button>
        </div>

        <TacticalRadar
          onRecenter={(coords, zoom = 14) =>
            map.current?.flyTo({
              center: [coords.lng, coords.lat],
              zoom,
              speed: 1.4,
              essential: true,
            })
          }
        />
      </div>
    </div>
  );
};
