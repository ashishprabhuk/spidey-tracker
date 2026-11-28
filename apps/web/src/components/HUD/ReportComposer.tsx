import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { X, Send, MapPin, AlertTriangle, Navigation, Loader2, ArrowLeft, Check } from 'lucide-react';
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

let lastSubmitAt = 0;
const MIN_SUBMIT_INTERVAL_MS = 10_000;

type Step = 'DETAILS' | 'REVIEW';

export const ReportComposer: React.FC = () => {
  const {
    composerOpen,
    setComposerOpen,
    userLocation,
    locationAccuracy,
    requestUserLocation,
    loadReports,
    addLog,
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

  // Reset the form each time the composer opens.
  useEffect(() => {
    if (!composerOpen) return;
    setStep('DETAILS');
    setCategoryId('TRAFFIC_CONGESTION');
    setSeverity('MEDIUM');
    setDescription('');
    setDurationMinutes(60);
    setError(null);
    setSubmitting(false);
    setCoords({ lat: userLocation.lat, lng: userLocation.lng });
  }, [composerOpen]);

  // Switching category re-applies that category's own defaults.
  useEffect(() => {
    setDurationMinutes(category.defaultDurationMinutes);
    setSeverity(category.defaultSeverity);
    if (!category.allowsDescription) setDescription('');
  }, [categoryId]);

  // The picker map only exists while the details step is mounted.
  useEffect(() => {
    if (!composerOpen || step !== 'DETAILS') return;

    const container = mapContainerRef.current;
    if (!container) return;

    const map = new maplibregl.Map({
      container,
      style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
      center: [coordsRef.current.lng, coordsRef.current.lat],
      zoom: 14,
      attributionControl: false,
    });
    mapRef.current = map;

    const placeMarker = (lng: number, lat: number) => {
      if (markerRef.current) {
        markerRef.current.setLngLat([lng, lat]);
        return;
      }
      const el = document.createElement('div');
      el.className = 'w-6 h-6 rounded-full border-2 border-white shadow-lg';
      el.style.backgroundColor = '#EF4B45';
      markerRef.current = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([lng, lat])
        .addTo(map);
    };

    map.on('load', () => placeMarker(coordsRef.current.lng, coordsRef.current.lat));

    map.on('click', (e) => {
      setCoords({ lat: e.lngLat.lat, lng: e.lngLat.lng });
      placeMarker(e.lngLat.lng, e.lngLat.lat);
    });

    return () => {
      markerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, [composerOpen, step]);

  if (!composerOpen) return null;

  const close = () => {
    sound.playClick();
    setComposerOpen(false);
  };

  const useMyLocation = async () => {
    sound.playClick();
    const pos = await requestUserLocation();
    if (!pos) return;
    setCoords(pos);
    mapRef.current?.flyTo({ center: [pos.lng, pos.lat], zoom: 15, speed: 1.4 });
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
      setError(result.error.issues[0]?.message || 'Please check the form.');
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
      setError(result.error.issues[0]?.message || 'Please check the form.');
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
      await loadReports();
      setComposerOpen(false);
    } catch (err: any) {
      setError(err?.message || 'Could not publish your report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#040A14]/85 backdrop-blur-sm flex items-center justify-center p-3 select-none">
      <div className="max-w-lg w-full bg-[#0B1728] border-2 border-[#28A9D6] p-5 shadow-[0_0_30px_rgba(40,169,214,0.4)] max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#1C55A0] pb-3 mb-4">
          <div className="flex items-center space-x-2">
            {step === 'REVIEW' && (
              <button
                onClick={() => {
                  sound.playClick();
                  setStep('DETAILS');
                }}
                className="p-1 border border-[#1C55A0] text-[#8DEBFF] hover:border-[#8DEBFF]"
                title="Back"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div>
              <h2 className="text-base font-bold font-arcade text-[#8DEBFF] tracking-wider">
                {step === 'DETAILS' ? 'NEW REPORT' : 'REVIEW REPORT'}
              </h2>
              <p className="text-[10px] text-[#8BA9B8] uppercase">
                {step === 'DETAILS' ? 'Step 1 of 2 — Details' : 'Step 2 of 2 — Confirm'}
              </p>
            </div>
          </div>
          <button
            onClick={close}
            className="p-1 border border-[#1C55A0] text-[#8BA9B8] hover:text-white hover:border-[#8DEBFF]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-2 bg-[#9F2929]/30 border border-[#EF4B45] text-xs text-[#FF625A] flex items-start space-x-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {step === 'DETAILS' ? (
          <div className="space-y-4 text-xs font-mono">
            {/* Category */}
            <div>
              <label className="block text-[11px] font-arcade text-[#8DEBFF] mb-1.5">
                WHAT ARE YOU REPORTING?
              </label>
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
                      className="p-2 border text-left flex items-center space-x-2 transition-all"
                      style={{
                        borderColor: selected ? cat.color : '#1C55A0',
                        backgroundColor: selected ? `${cat.color}22` : '#07111F',
                        boxShadow: selected ? `0 0 10px ${cat.color}55` : 'none',
                      }}
                    >
                      <span className="text-base leading-none">{cat.icon}</span>
                      <span
                        className="text-[10px] font-arcade font-bold uppercase leading-tight"
                        style={{ color: selected ? cat.color : '#8BA9B8' }}
                      >
                        {cat.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-[#8BA9B8] mt-1.5">{category.hint}</p>
            </div>

            {category.notice && (
              <div className="flex items-start space-x-2 text-[10px] text-[#FF9F43] bg-[#07111F] p-2 border border-[#FF9F43]/40">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{category.notice}</span>
              </div>
            )}

            {/* Severity */}
            <div>
              <label className="block text-[11px] font-arcade text-[#8DEBFF] mb-1.5">
                HOW DISRUPTIVE IS IT?
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {REPORT_SEVERITIES.map((level) => {
                  const selected = level.id === severity;
                  return (
                    <button
                      key={level.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setSeverity(level.id);
                      }}
                      title={level.hint}
                      className={`py-2 text-[10px] font-arcade font-bold uppercase border transition-all ${
                        selected
                          ? 'bg-[#1C55A0] text-[#8DEBFF] border-[#8DEBFF]'
                          : 'bg-[#07111F] text-[#8BA9B8] border-[#1C55A0]'
                      }`}
                    >
                      {level.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Description */}
            {category.allowsDescription ? (
              <div>
                <label className="block text-[11px] font-arcade text-[#8DEBFF] mb-1.5">
                  DETAILS (OPTIONAL)
                </label>
                <textarea
                  maxLength={280}
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add anything useful for others passing through."
                  className="w-full bg-[#07111F] border border-[#1C55A0] text-[#E8F7FF] placeholder-[#536B78] p-2 outline-none focus:border-[#8DEBFF] resize-none"
                />
                <div className="flex justify-between text-[9px] text-[#8BA9B8] mt-1">
                  <span>Do not include names, photos or vehicle numbers.</span>
                  <span>{description.length}/280</span>
                </div>
              </div>
            ) : (
              <div className="text-[10px] text-[#8BA9B8] bg-[#07111F] p-2 border border-[#1C55A0]">
                Free-text details are turned off for this category. Only the location,
                category and timing are shared.
              </div>
            )}

            {/* Duration */}
            <div>
              <label className="block text-[11px] font-arcade text-[#8DEBFF] mb-1.5">
                HOW LONG SHOULD THIS STAY UP?
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {category.allowedDurations.map((minutes) => {
                  const selected = minutes === durationMinutes;
                  return (
                    <button
                      key={minutes}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setDurationMinutes(minutes);
                      }}
                      className={`py-1.5 text-[9px] font-arcade font-bold uppercase border transition-all ${
                        selected
                          ? 'bg-[#63D47A] text-black border-white'
                          : 'bg-[#07111F] text-[#8BA9B8] border-[#1C55A0]'
                      }`}
                    >
                      {formatDuration(minutes)}
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-[#8BA9B8] mt-1.5">
                It disappears automatically when the time is up.
              </p>
            </div>

            {/* Location */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-arcade text-[#8DEBFF]">WHERE IS IT?</label>
                <button
                  type="button"
                  onClick={useMyLocation}
                  className="text-[10px] font-arcade bg-[#164B8C] hover:bg-[#1C55A0] text-[#8DEBFF] border border-[#28A9D6] px-2 py-0.5 flex items-center space-x-1"
                >
                  <Navigation className="w-3 h-3 text-[#63D47A]" />
                  <span>USE MY LOCATION</span>
                </button>
              </div>

              <div className="relative w-full h-48 bg-[#040A14] border-2 border-[#1C55A0] overflow-hidden">
                <div ref={mapContainerRef} className="w-full h-full absolute inset-0" />
                <div className="absolute bottom-1.5 left-1.5 right-1.5 pointer-events-none">
                  <div className="bg-[#07111F]/90 border border-[#28A9D6] text-[#8DEBFF] text-[9px] font-mono px-1.5 py-1 text-center">
                    TAP THE MAP TO SET THE EXACT SPOT
                  </div>
                </div>
              </div>

              <div className="bg-[#07111F] border border-[#1C55A0] border-t-0 p-2 flex items-center justify-between text-[11px]">
                <span className="flex items-center space-x-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#FF9F43]" />
                  <span className="text-[#8DEBFF] font-bold">LOCATION</span>
                </span>
                <span className="font-mono text-[#E8F7FF] font-bold">
                  {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
                </span>
              </div>

              {locationAccuracy !== null && (
                <p className="text-[9px] text-[#8BA9B8] mt-1">
                  Device accuracy ±{locationAccuracy}m. Only the point above is published.
                </p>
              )}
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-[#1C55A0]">
              <button
                onClick={close}
                className="px-4 py-2 bg-[#07111F] text-[#8BA9B8] border border-[#1C55A0] hover:text-white font-arcade text-xs uppercase"
              >
                CANCEL
              </button>
              <button
                onClick={goToReview}
                className="px-5 py-2 bg-[#1C55A0] hover:bg-[#28A9D6] text-[#8DEBFF] hover:text-white font-arcade font-bold uppercase tracking-wider text-xs border border-[#28A9D6] flex items-center space-x-1.5"
              >
                <span>REVIEW</span>
                <Check className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          /* Review step */
          <div className="space-y-3 text-xs font-mono">
            <p className="text-[11px] text-[#8BA9B8]">
              This is exactly what other people will see.
            </p>

            <div
              className="p-3 border-2 bg-[#07111F] space-y-2"
              style={{ borderColor: category.color }}
            >
              <div className="flex items-center space-x-2">
                <span className="text-2xl leading-none">{category.icon}</span>
                <div>
                  <div
                    className="font-arcade font-bold text-sm"
                    style={{ color: category.color }}
                  >
                    {category.label}
                  </div>
                  <div className="text-[10px] text-[#8BA9B8]">{category.summary}</div>
                </div>
              </div>

              {description.trim() && category.allowsDescription && (
                <p className="text-[11px] text-[#E8F7FF] bg-[#0B1728] p-2 border border-[#1C55A0]/60 leading-relaxed">
                  {description.trim()}
                </p>
              )}

              <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10px] pt-1 border-t border-[#1C55A0]/50">
                <div>
                  <dt className="text-[#8BA9B8] uppercase">Disruption</dt>
                  <dd className="text-[#E8F7FF] font-bold">
                    {REPORT_SEVERITIES.find((s) => s.id === severity)?.label}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#8BA9B8] uppercase">Stays up for</dt>
                  <dd className="text-[#E8F7FF] font-bold">{formatDuration(durationMinutes)}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[#8BA9B8] uppercase">Location</dt>
                  <dd className="text-[#E8F7FF] font-bold">
                    {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="text-[10px] text-[#8BA9B8] bg-[#07111F] p-2 border border-[#1C55A0] space-y-1">
              <p>Your report is published anonymously — no name, email or phone.</p>
              <p>It disappears on its own when the time is up. You can remove it sooner.</p>
            </div>

            {category.notice && (
              <div className="flex items-start space-x-2 text-[10px] text-[#FF9F43] bg-[#07111F] p-2 border border-[#FF9F43]/40">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{category.notice}</span>
              </div>
            )}

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-[#1C55A0]">
              <button
                onClick={() => {
                  sound.playClick();
                  setStep('DETAILS');
                }}
                className="px-4 py-2 bg-[#07111F] text-[#8BA9B8] border border-[#1C55A0] hover:text-white font-arcade text-xs uppercase"
              >
                EDIT
              </button>
              <button
                onClick={submit}
                disabled={submitting}
                className="px-5 py-2 bg-[#EF4B45] hover:bg-[#FF625A] disabled:opacity-50 text-white font-arcade font-bold uppercase tracking-wider text-xs border border-white shadow-[0_0_15px_rgba(239,75,69,0.7)] flex items-center space-x-1.5"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>{submitting ? 'PUBLISHING...' : 'PUBLISH REPORT'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
