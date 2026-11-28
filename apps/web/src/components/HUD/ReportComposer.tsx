import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { useTrackerStore } from '../../stores/useTrackerStore';
import {
  ReportCategory,
  ReportSeverity,
  REPORT_CATEGORIES,
  REPORT_SEVERITIES,
  ReportCreateSchema,
  formatDuration,
  getReportCategory,
} from '@tn-spider-tracker/shared';
import { sound } from '../../lib/sound';
import { createReport } from '../../services/reports.api';
import { PIXEL, markerSpriteSvg } from '../../lib/pixelArt';
import { markerStyleForSeverity } from '../../lib/markerState';
import { applyPixelMapTheme, MAP_STYLE_URL } from '../../lib/mapTheme';
import { PixelButton, PixelGlyph, PixelMarker, PixelPanelHeader } from '../pixel';

let lastSubmitAt = 0;
const MIN_SUBMIT_INTERVAL_MS = 10_000;

type Step = 'DETAILS' | 'REVIEW';

export const ReportComposer: React.FC = () => {
  const {
    composerOpen,
    setComposerOpen,
    pendingCoords,
    setPendingCoords,
    userLocation,
    locationAccuracy,
    requestUserLocation,
    loadReports,
    addLog,
    showBanner,
  } = useTrackerStore();

  const [step, setStep] = useState<Step>('DETAILS');
  const [categoryId, setCategoryId] = useState<ReportCategory>('TRAFFIC_CONGESTION');
  const [severity, setSeverity] = useState<ReportSeverity>('MEDIUM');
  const [description, setDescription] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [coords, setCoords] = useState({ lat: userLocation.lat, lng: userLocation.lng });

  const category = getReportCategory(categoryId);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const coordsRef = useRef(coords);
  coordsRef.current = coords;

  // Reset whenever the composer opens, seeding from the map-picked spot.
  useEffect(() => {
    if (!composerOpen) return;
    setStep('DETAILS');
    setCategoryId('TRAFFIC_CONGESTION');
    setSeverity('MEDIUM');
    setDescription('');
    setDurationMinutes(60);
    setError(null);
    setSubmitting(false);
    setCoords(pendingCoords ?? { lat: userLocation.lat, lng: userLocation.lng });
  }, [composerOpen]);

  // Each category supplies its own defaults.
  useEffect(() => {
    setDurationMinutes(category.defaultDurationMinutes);
    setSeverity(category.defaultSeverity);
    if (!category.allowsDescription) setDescription('');
  }, [categoryId]);

  // Fine-adjustment map, mounted only on the details step.
  useEffect(() => {
    if (!composerOpen || step !== 'DETAILS') return;
    const container = mapContainerRef.current;
    if (!container) return;

    const map = new maplibregl.Map({
      container,
      style: MAP_STYLE_URL,
      center: [coordsRef.current.lng, coordsRef.current.lat],
      zoom: 15,
      attributionControl: false,
    });
    mapRef.current = map;

    const place = (lng: number, lat: number) => {
      if (!markerRef.current) {
        const el = document.createElement('div');
        el.innerHTML = markerSpriteSvg({
          categoryId: 'OTHER',
          body: PIXEL.red,
          highlight: PIXEL.coral,
          size: 30,
        });
        markerRef.current = new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat([lng, lat])
          .addTo(map);
      } else {
        markerRef.current.setLngLat([lng, lat]);
      }
    };

    map.on('load', () => {
      applyPixelMapTheme(map);
      place(coordsRef.current.lng, coordsRef.current.lat);
    });
    map.on('styledata', () => applyPixelMapTheme(map));

    map.on('click', (e) => {
      setCoords({ lat: e.lngLat.lat, lng: e.lngLat.lng });
      place(e.lngLat.lng, e.lngLat.lat);
    });

    map.getCanvas().style.cursor = 'crosshair';

    return () => {
      markerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, [composerOpen, step]);

  if (!composerOpen) return null;

  const close = () => {
    sound.playClick();
    setPendingCoords(null);
    setComposerOpen(false);
  };

  const useMyLocation = async () => {
    sound.playClick();
    const pos = await requestUserLocation();
    if (!pos) return;
    setCoords(pos);
    mapRef.current?.flyTo({ center: [pos.lng, pos.lat], zoom: 16, speed: 1.4 });
    markerRef.current?.setLngLat([pos.lng, pos.lat]);
  };

  const buildInput = () => ({
    category: categoryId,
    description: category.allowsDescription ? description.trim() || undefined : undefined,
    severity,
    latitude: coords.lat,
    longitude: coords.lng,
    durationMinutes,
  });

  const goToReview = () => {
    const result = ReportCreateSchema.safeParse(buildInput());
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? 'Please check the form.');
      return;
    }
    setError(null);
    sound.playClick();
    setStep('REVIEW');
  };

  const submit = async () => {
    if (submitting) return;

    if (Date.now() - lastSubmitAt < MIN_SUBMIT_INTERVAL_MS) {
      setError('Please wait a few seconds before reporting again.');
      return;
    }

    const input = buildInput();
    const result = ReportCreateSchema.safeParse(input);
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? 'Please check the form.');
      setStep('DETAILS');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await createReport(input);
      lastSubmitAt = Date.now();
      sound.playTargetLock();
      addLog(`REPORT PUBLISHED: ${category.label.toUpperCase()}`, 'success');
      showBanner('Report published', 'green');
      await loadReports();
      setPendingCoords(null);
      setComposerOpen(false);
    } catch (err: any) {
      setError(err?.message ?? 'Could not publish your report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const previewState = markerStyleForSeverity(severity);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-3">
      <button
        type="button"
        aria-label="Close"
        onClick={close}
        className="absolute inset-0"
        style={{ background: 'rgba(5,11,27,0.85)' }}
      />

      <div className="relative w-full sm:max-w-lg animate-pixel-slide">
        <div className="px-panel-solid max-h-[92vh] overflow-y-auto">
          <PixelPanelHeader
            title={step === 'DETAILS' ? 'New report · 1 of 2' : 'Review · 2 of 2'}
            accent={PIXEL.orange}
            right={
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="font-pixel text-[10px] leading-none px-1"
                style={{ color: PIXEL.ink }}
              >
                X
              </button>
            }
          />

          <div className="p-3 space-y-3">
            {error && (
              <p
                className="font-mono text-[10px] leading-snug p-2"
                style={{ background: '#3A1512', color: PIXEL.coral, boxShadow: `0 0 0 2px ${PIXEL.ink}` }}
              >
                {error}
              </p>
            )}

            {step === 'DETAILS' ? (
              <>
                {/* Category */}
                <fieldset>
                  <legend className="font-pixel text-[8px] uppercase mb-2" style={{ color: PIXEL.ice }}>
                    What are you reporting?
                  </legend>
                  <div className="grid grid-cols-2 gap-1.5">
                    {REPORT_CATEGORIES.map((cat) => {
                      const selected = cat.id === categoryId;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setCategoryId(cat.id);
                          }}
                          aria-pressed={selected}
                          className="px-btn font-pixel text-[7px] justify-start gap-2 px-2 py-2 text-left"
                          style={{
                            background: selected ? cat.color : '#143067',
                            color: selected ? PIXEL.ink : PIXEL.ice,
                          }}
                        >
                          <PixelGlyph
                            categoryId={cat.id}
                            color={selected ? PIXEL.ink : cat.color}
                            size={14}
                          />
                          <span className="leading-tight">{cat.shortLabel.toUpperCase()}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="font-mono text-[10px] mt-2" style={{ color: '#8BA9C4' }}>
                    {category.hint}
                  </p>
                </fieldset>

                {category.notice && (
                  <p
                    className="font-mono text-[10px] leading-snug p-2"
                    style={{ background: '#4A3410', color: PIXEL.orange, boxShadow: `0 0 0 2px ${PIXEL.ink}` }}
                  >
                    {category.notice}
                  </p>
                )}

                {/* Severity */}
                <fieldset>
                  <legend className="font-pixel text-[8px] uppercase mb-2" style={{ color: PIXEL.ice }}>
                    How disruptive is it?
                  </legend>
                  <div className="grid grid-cols-3 gap-1.5">
                    {REPORT_SEVERITIES.map((level) => (
                      <PixelButton
                        key={level.id}
                        tone={level.id === severity ? 'cream' : 'ghost'}
                        size="sm"
                        title={level.hint}
                        aria-pressed={level.id === severity}
                        onClick={() => {
                          sound.playClick();
                          setSeverity(level.id);
                        }}
                      >
                        {level.label.toUpperCase()}
                      </PixelButton>
                    ))}
                  </div>
                </fieldset>

                {/* Description */}
                {category.allowsDescription ? (
                  <div>
                    <label
                      htmlFor="report-details"
                      className="block font-pixel text-[8px] uppercase mb-2"
                      style={{ color: PIXEL.ice }}
                    >
                      Details (optional)
                    </label>
                    <textarea
                      id="report-details"
                      maxLength={280}
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Anything useful for others passing through."
                      className="w-full p-2 font-mono text-[11px] outline-none resize-none"
                      style={{
                        background: PIXEL.void,
                        color: PIXEL.cream,
                        boxShadow: `inset 0 0 0 2px ${PIXEL.ink}, 0 0 0 2px ${PIXEL.navy}`,
                      }}
                    />
                    <div className="flex justify-between font-mono text-[9px] mt-1" style={{ color: '#8BA9C4' }}>
                      <span>No names, photos or vehicle numbers.</span>
                      <span>{description.length}/280</span>
                    </div>
                  </div>
                ) : (
                  <p className="px-well font-mono text-[10px] leading-snug p-2" style={{ color: '#8BA9C4' }}>
                    Free-text details are off for this category. Only the location, category
                    and timing are shared.
                  </p>
                )}

                {/* Duration */}
                <fieldset>
                  <legend className="font-pixel text-[8px] uppercase mb-2" style={{ color: PIXEL.ice }}>
                    How long should it stay up?
                  </legend>
                  <div className="grid grid-cols-4 gap-1.5">
                    {category.allowedDurations.map((minutes) => (
                      <PixelButton
                        key={minutes}
                        tone={minutes === durationMinutes ? 'green' : 'ghost'}
                        size="sm"
                        aria-pressed={minutes === durationMinutes}
                        onClick={() => {
                          sound.playClick();
                          setDurationMinutes(minutes);
                        }}
                      >
                        {formatDuration(minutes).toUpperCase()}
                      </PixelButton>
                    ))}
                  </div>
                  <p className="font-mono text-[10px] mt-2" style={{ color: '#8BA9C4' }}>
                    It disappears on its own when the time is up.
                  </p>
                </fieldset>

                {/* Location */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-pixel text-[8px] uppercase" style={{ color: PIXEL.ice }}>
                      Where is it?
                    </span>
                    <PixelButton tone="cyan" size="sm" onClick={useMyLocation}>
                      MY LOCATION
                    </PixelButton>
                  </div>

                  <div
                    className="relative w-full h-44"
                    style={{ boxShadow: `0 0 0 4px ${PIXEL.ink}` }}
                  >
                    <div ref={mapContainerRef} className="w-full h-full absolute inset-0" />
                    <div className="absolute inset-0 pointer-events-none px-map-grid opacity-60" />
                    <span
                      className="absolute bottom-1 left-1 right-1 font-pixel text-[7px] uppercase text-center py-1"
                      style={{ background: PIXEL.void, color: PIXEL.ice }}
                    >
                      Tap to adjust the exact spot
                    </span>
                  </div>

                  <div
                    className="flex items-center justify-between px-2 py-1.5 font-pixel text-[7px]"
                    style={{ background: PIXEL.void, color: PIXEL.mint }}
                  >
                    <span>LOCATION</span>
                    <span>
                      {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
                    </span>
                  </div>

                  {locationAccuracy !== null && (
                    <p className="font-mono text-[9px] mt-1" style={{ color: '#8BA9C4' }}>
                      Device accuracy ±{locationAccuracy}m. Only the point above is published.
                    </p>
                  )}
                </div>

                <div className="flex gap-1.5 pt-1">
                  <PixelButton tone="ghost" size="sm" block onClick={close}>
                    CANCEL
                  </PixelButton>
                  <PixelButton tone="orange" size="sm" block onClick={goToReview}>
                    REVIEW
                  </PixelButton>
                </div>
              </>
            ) : (
              <>
                <p className="font-mono text-[10px]" style={{ color: '#8BA9C4' }}>
                  This is exactly what others will see.
                </p>

                <div className="px-well p-3 space-y-2">
                  <div className="flex items-start gap-2.5">
                    <PixelMarker
                      categoryId={category.id}
                      body={previewState.body}
                      highlight={previewState.highlight}
                      size={40}
                      className="flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-pixel text-[10px]" style={{ color: previewState.body }}>
                        {category.label}
                      </div>
                      <div className="font-mono text-[10px] mt-1" style={{ color: '#8BA9C4' }}>
                        {category.summary}
                      </div>
                    </div>
                  </div>

                  {description.trim() && category.allowsDescription && (
                    <p
                      className="font-mono text-[11px] leading-relaxed p-2"
                      style={{ background: '#0A1A3F', color: PIXEL.cream }}
                    >
                      {description.trim()}
                    </p>
                  )}

                  <dl className="grid grid-cols-2 gap-2 font-mono text-[10px]">
                    <div>
                      <dt style={{ color: '#8BA9C4' }}>Disruption</dt>
                      <dd style={{ color: PIXEL.cream }}>
                        {REPORT_SEVERITIES.find((s) => s.id === severity)?.label}
                      </dd>
                    </div>
                    <div>
                      <dt style={{ color: '#8BA9C4' }}>Stays up for</dt>
                      <dd style={{ color: PIXEL.cream }}>{formatDuration(durationMinutes)}</dd>
                    </div>
                    <div className="col-span-2">
                      <dt style={{ color: '#8BA9C4' }}>Location</dt>
                      <dd style={{ color: PIXEL.cream }}>
                        {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                      </dd>
                    </div>
                  </dl>
                </div>

                <p className="px-well font-mono text-[10px] leading-snug p-2" style={{ color: '#8BA9C4' }}>
                  Published anonymously — no name, email or phone. It disappears on its own,
                  and you can remove it sooner.
                </p>

                {category.notice && (
                  <p
                    className="font-mono text-[10px] leading-snug p-2"
                    style={{ background: '#4A3410', color: PIXEL.orange, boxShadow: `0 0 0 2px ${PIXEL.ink}` }}
                  >
                    {category.notice}
                  </p>
                )}

                <div className="flex gap-1.5 pt-1">
                  <PixelButton
                    tone="ghost"
                    size="sm"
                    block
                    onClick={() => {
                      sound.playClick();
                      setStep('DETAILS');
                    }}
                  >
                    EDIT
                  </PixelButton>
                  <PixelButton tone="red" size="sm" block disabled={submitting} onClick={submit}>
                    {submitting ? 'PUBLISHING…' : 'PUBLISH'}
                  </PixelButton>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
