import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Database, MapPin, Radio, X, ArrowRight, Search, LocateFixed } from 'lucide-react';
import { BackendRegionPrediction } from '../types';
import { DataState, LoadingState, EmptyState, ErrorState, BackendUnavailable } from './data-state';
import { DEFAULT_MOCK_MAP_PREDICTIONS, getMapRiskPresentation, normalizeBackendPrediction } from '../lib/mapRegionAdapter';

const ASSAM_CENTER: L.LatLngExpression = [26.2, 92.94];
const ASSAM_BOUNDS = L.latLngBounds([24.13, 89.69], [28.02, 96.02]);

function formatPredictionTime(timestamp?: string): string {
  if (!timestamp) return 'Time not specified';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return timestamp;
  return `${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })} IST`;
}

function popupContent(pred: BackendRegionPrediction): string {
  const presentation = getMapRiskPresentation(pred.risk_level);
  const rainfall = pred.rainfall_24h !== undefined ? `<div class="fg-leaflet-row"><span>24h Rainfall</span><strong>${pred.rainfall_24h} mm</strong></div>` : '';
  const timestamp = pred.timestamp ? `<div class="fg-leaflet-time"><span>${pred.is_mock ? 'Mock time' : 'Calculated'}</span><span>${formatPredictionTime(pred.timestamp)}</span></div>` : '';
  return `<div class="fg-leaflet-popup"><div class="fg-leaflet-risk" style="color:${presentation.badgeText};background:${presentation.badgeBg};border-color:${presentation.badgeBorder}"><span style="background:${presentation.dotColor}"></span>${pred.risk_level} RISK</div><strong class="fg-leaflet-name">${pred.region_name}</strong><div class="fg-leaflet-metric"><span>Flood probability</span><strong style="color:${presentation.color}">${pred.flood_probability}%</strong></div>${rainfall}${timestamp}</div>`;
}

function markerIcon(pred: BackendRegionPrediction, selected: boolean): L.DivIcon {
  const presentation = getMapRiskPresentation(pred.risk_level);
  const size = presentation.hasPulse ? 22 : 16;
  return L.divIcon({
    className: 'fg-leaflet-marker-wrapper',
    html: `<span class="fg-leaflet-marker ${presentation.hasPulse ? 'fg-leaflet-marker-pulse' : ''} ${selected ? 'fg-leaflet-marker-selected' : ''}" style="--marker-color:${presentation.color};--marker-size:${size}px"></span>`,
    iconSize: [size + 16, size + 16],
    iconAnchor: [(size + 16) / 2, (size + 16) / 2],
  });
}

export interface AssamOverviewMapProps {
  predictions?: BackendRegionPrediction[] | Record<string, unknown>[];
  dataState?: DataState;
  errorMessage?: string;
  onRetry?: () => void | Promise<void>;
  onSelectRegion?: (prediction: BackendRegionPrediction) => void;
  onSelectHotspot?: (hotspotId: string) => void;
  selectedRegionId?: string;
  selectedHotspotId?: string;
  height?: string;
  showControls?: boolean;
  isDevelopmentMock?: boolean;
}

export const AssamOverviewMap: React.FC<AssamOverviewMapProps> = ({
  predictions, dataState = 'SUCCESS', errorMessage, onRetry, onSelectRegion, onSelectHotspot,
  selectedRegionId, selectedHotspotId, height = 'clamp(400px, 55vh, 560px)', showControls = true, isDevelopmentMock,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(selectedRegionId || selectedHotspotId || null);
  const [mapQuery, setMapQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'ALL' | 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW'>('ALL');

  useEffect(() => { setInternalSelectedId(selectedRegionId || selectedHotspotId || null); }, [selectedRegionId, selectedHotspotId]);

  const normalizedPredictions = useMemo(() => {
    if (predictions?.length) return predictions.map((prediction) => normalizeBackendPrediction(prediction as Record<string, unknown>));
    return isDevelopmentMock === true ? DEFAULT_MOCK_MAP_PREDICTIONS : [];
  }, [predictions, isDevelopmentMock]);
  const isMockData = isDevelopmentMock === true || normalizedPredictions.some((prediction) => prediction.is_mock);
  const highRiskCount = normalizedPredictions.filter((prediction) => ['HIGH', 'CRITICAL'].includes(String(prediction.risk_level).toUpperCase())).length;
  const visiblePredictions = useMemo(() => {
    const query = mapQuery.trim().toLowerCase();
    return normalizedPredictions.filter((prediction) => {
      const matchesQuery = !query || `${prediction.region_name} ${prediction.region_id}`.toLowerCase().includes(query);
      const matchesRisk = riskFilter === 'ALL' || String(prediction.risk_level).toUpperCase() === riskFilter;
      return matchesQuery && matchesRisk;
    });
  }, [mapQuery, normalizedPredictions, riskFilter]);
  const selectedPrediction = normalizedPredictions.find((prediction) => prediction.region_id === internalSelectedId) || null;
  const selectedPresentation = selectedPrediction ? getMapRiskPresentation(selectedPrediction.risk_level) : null;

  useEffect(() => {
    if (dataState !== 'SUCCESS' || normalizedPredictions.length === 0 || !mapContainerRef.current || mapRef.current) return;
    const map = L.map(mapContainerRef.current, { zoomControl: showControls, maxBounds: ASSAM_BOUNDS, minZoom: 6, maxZoom: 10 }).setView(ASSAM_CENTER, 7);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap contributors', maxZoom: 19 }).addTo(map);
    mapRef.current = map;
    window.setTimeout(() => map.invalidateSize(), 0);
    return () => { markersRef.current.forEach((marker) => marker.remove()); markersRef.current.clear(); map.remove(); mapRef.current = null; };
  }, [dataState, normalizedPredictions.length, showControls]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || dataState !== 'SUCCESS') return;
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();
    visiblePredictions.forEach((prediction) => {
      if (!prediction.coordinates) return;
      const [longitude, latitude] = prediction.coordinates;
      const id = prediction.region_id || prediction.region_name.toLowerCase();
      const marker = L.marker([latitude, longitude], { icon: markerIcon(prediction, id === internalSelectedId), title: prediction.region_name }).addTo(map);
      marker.bindPopup(popupContent(prediction), { closeButton: true, maxWidth: 280 });
      marker.on('click', () => { setInternalSelectedId(id); onSelectRegion?.(prediction); onSelectHotspot?.(id); });
      markersRef.current.set(id, marker);
    });
  }, [dataState, visiblePredictions, internalSelectedId, onSelectRegion, onSelectHotspot]);

  const focusVisibleRegions = () => {
    const map = mapRef.current;
    const bounds = visiblePredictions
      .filter((prediction) => prediction.coordinates)
      .map((prediction) => [prediction.coordinates![1], prediction.coordinates![0]] as [number, number]);
    if (map && bounds.length > 0) map.fitBounds(L.latLngBounds(bounds), { padding: [28, 28], maxZoom: 8, animate: true });
  };

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedPrediction?.coordinates) return;
    const [longitude, latitude] = selectedPrediction.coordinates;
    map.setView([latitude, longitude], Math.max(map.getZoom(), 8), { animate: true });
    markersRef.current.get(selectedPrediction.region_id)?.openPopup();
  }, [selectedPrediction]);

  if (dataState === 'ERROR') return <div className="fg-map-state" style={{ height }}><ErrorState title="Unable to load flood data." message={errorMessage || 'Could not retrieve regional predictions.'} onRetry={onRetry} compact /></div>;
  if (dataState === 'BACKEND_UNAVAILABLE') return <div className="fg-map-state" style={{ height }}><BackendUnavailable title="FloodGuard backend is currently unavailable." message="Cannot reach prediction engine. Real-time telemetry maps are temporarily paused." onRetry={onRetry} compact /></div>;
  if (dataState === 'LOADING') return <div className="fg-map-state" style={{ height }}><LoadingState message="Loading authoritative regional predictions." /></div>;
  if (dataState === 'EMPTY' || normalizedPredictions.length === 0) return <div className="fg-map-state" style={{ height }}><EmptyState title="No prediction data available." description="No regional flood risk predictions have been generated for monitored regions." compact /></div>;

  return <div className="assam-overview-map relative isolate w-full min-h-[400px] overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 shadow-sm" style={{ height }} aria-label="Assam flood risk overview map">
    <div ref={mapContainerRef} className="absolute inset-0 h-full w-full" />
    <div className="absolute top-3 left-1/2 z-[500] flex w-[min(30rem,calc(100%-7rem))] -translate-x-1/2 flex-col gap-2 sm:flex-row pointer-events-auto">
      <label className="flex min-h-10 flex-1 items-center gap-2 rounded-xl border border-slate-200/80 bg-white/95 px-3 shadow-sm backdrop-blur-sm dark:border-slate-700/60 dark:bg-slate-900/90">
        <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        <input value={mapQuery} onChange={(event) => setMapQuery(event.target.value)} placeholder="Find a region marker" className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-slate-800 outline-none placeholder:text-slate-400 dark:text-slate-100" aria-label="Find a region marker" />
        {mapQuery && <button type="button" onClick={() => setMapQuery('')} className="text-slate-400 hover:text-slate-700 dark:hover:text-white" aria-label="Clear map search"><X className="h-3.5 w-3.5" /></button>}
      </label>
      <select value={riskFilter} onChange={(event) => setRiskFilter(event.target.value as typeof riskFilter)} className="min-h-10 rounded-xl border border-slate-200/80 bg-white/95 px-3 text-xs font-bold text-slate-700 shadow-sm backdrop-blur-sm outline-none dark:border-slate-700/60 dark:bg-slate-900/90 dark:text-slate-200" aria-label="Filter markers by risk level">
        <option value="ALL">All tiers</option><option value="CRITICAL">Critical</option><option value="HIGH">High</option><option value="MODERATE">Moderate</option><option value="LOW">Low</option>
      </select>
    </div>
    <div className="absolute top-3 left-3 z-[500] flex flex-col gap-2 pointer-events-none max-w-[calc(100%-80px)]">
      <div className="flex items-center gap-2 rounded-xl bg-white/95 dark:bg-slate-900/90 backdrop-blur-sm border border-slate-200/80 dark:border-slate-700/60 px-2.5 py-1.5 shadow-sm">{isMockData ? <Database className="w-3.5 h-3.5 text-amber-600" /> : <Radio className="w-3.5 h-3.5 text-sky-600 animate-pulse" />}<span className="text-[11px] font-bold tracking-wide text-slate-900 dark:text-slate-100">{isMockData ? 'SAMPLE DATA' : 'BACKEND PREDICTIONS'}</span></div>
      <div className="flex items-center gap-2 rounded-xl bg-white/95 dark:bg-slate-900/90 backdrop-blur-sm border border-slate-200/80 dark:border-slate-700/60 px-2.5 py-1.5 shadow-sm"><MapPin className="w-3.5 h-3.5 text-orange-600" /><span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">{highRiskCount} High-Risk · {visiblePredictions.length}/{normalizedPredictions.length} shown</span></div>
    </div>
    <button type="button" onClick={focusVisibleRegions} className="absolute bottom-3 right-3 z-[500] inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200/80 bg-white/95 px-3 text-xs font-bold text-slate-700 shadow-md backdrop-blur-sm hover:bg-white dark:border-slate-700/60 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:bg-slate-900"><LocateFixed className="h-4 w-4 text-sky-600" />Fit visible regions</button>
    {selectedPrediction && selectedPresentation && <div className="absolute top-3 right-3 z-[500] max-w-xs w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 shadow-xl"><div className="flex items-start justify-between gap-2 mb-2"><div><span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase" style={{ color: selectedPresentation.badgeText, backgroundColor: selectedPresentation.badgeBg, border: `1px solid ${selectedPresentation.badgeBorder}` }}>{selectedPrediction.risk_level} RISK</span><h4 className="font-heading font-extrabold text-base text-slate-900 dark:text-slate-100 mt-1">{selectedPrediction.region_name}</h4></div><button type="button" onClick={() => setInternalSelectedId(null)} aria-label="Close selected region panel"><X className="w-4 h-4 text-slate-400" /></button></div><div className="space-y-1.5 text-xs bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl"><div className="flex justify-between"><span>Flood Probability</span><strong style={{ color: selectedPresentation.color }}>{selectedPrediction.flood_probability}%</strong></div>{selectedPrediction.timestamp && <div className="flex justify-between text-[10px] text-slate-500"><span>Calculated</span><span>{formatPredictionTime(selectedPrediction.timestamp)}</span></div>}</div><button type="button" onClick={() => { onSelectRegion?.(selectedPrediction); onSelectHotspot?.(selectedPrediction.region_id); }} className="mt-2.5 w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-sky-700 hover:bg-sky-600 text-white rounded-xl text-xs font-semibold"><span>Focus {selectedPrediction.region_name}</span><ArrowRight className="w-3.5 h-3.5" /></button></div>}
    <div className="absolute bottom-3 left-3 z-[500] rounded-xl bg-white/95 dark:bg-slate-900/90 backdrop-blur-sm border border-slate-200/80 dark:border-slate-700/60 px-3 py-2 shadow-md text-[11px]"><div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1.5">Backend Risk Tiers</div>{[['CRITICAL', '#dc2626'], ['HIGH', '#ea580c'], ['MODERATE', '#f59e0b'], ['LOW', '#10b981']].map(([level, color]) => <div key={level} className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} /><span className="text-slate-700 dark:text-slate-300">{level}</span></div>)}</div>
  </div>;
};
