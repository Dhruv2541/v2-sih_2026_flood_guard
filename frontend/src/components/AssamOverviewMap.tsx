import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ArrowRight,
  CircleAlert,
  Database,
  LocateFixed,
  MapPin,
  Radio,
  Search,
  ShieldCheck,
  TriangleAlert,
  X,
} from 'lucide-react';
import { BackendRegionPrediction } from '../types';
import { DataState, LoadingState, EmptyState, ErrorState, BackendUnavailable } from './data-state';
import { DEFAULT_MOCK_MAP_PREDICTIONS, getMapRiskPresentation, normalizeBackendPrediction } from '../lib/mapRegionAdapter';
import { useTheme } from '../context/ThemeContext';

const ASSAM_CENTER: L.LatLngExpression = [26.2, 92.94];
const ASSAM_BOUNDS = L.latLngBounds([24.13, 89.69], [28.02, 96.02]);
const CARTO_API_KEY = (import.meta.env.VITE_CARTO_API_KEY || '').trim();

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatPredictionTime(timestamp?: string): string {
  if (!timestamp) return 'Time not specified';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return timestamp;
  return `${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })} IST`;
}

function popupContent(pred: BackendRegionPrediction, isDark: boolean): string {
  const presentation = getMapRiskPresentation(pred.risk_level);
  const probLabel = `${Number(pred.flood_probability).toFixed(1)}%`;
  const district = pred.district ? String(pred.district) : '';
  const subLabel = [district, pred.region_id].filter(Boolean).join(' · ');
  const badgeTextColor = isDark ? presentation.dotColor : presentation.badgeText;
  const rainfall =
    pred.rainfall_24h !== undefined
      ? `<div class="fg-leaflet-row"><span>24h Rainfall</span><strong>${escapeHtml(String(pred.rainfall_24h))} mm</strong></div>`
      : '';
  const timestamp = pred.timestamp
    ? `<div class="fg-leaflet-time"><span>${pred.is_mock ? 'Mock time' : 'Generated'}</span><span>${escapeHtml(formatPredictionTime(pred.timestamp))}</span></div>`
    : '';

  return `<div class="fg-leaflet-popup">
    <div class="fg-leaflet-risk" style="color:${badgeTextColor};background:${presentation.badgeBg};border-color:${presentation.badgeBorder}">
      <span style="background:${presentation.dotColor}"></span>${escapeHtml(String(pred.risk_level))} RISK
    </div>
    <strong class="fg-leaflet-name">${escapeHtml(pred.region_name)}</strong>
    ${subLabel ? `<span class="fg-leaflet-sub">${escapeHtml(subLabel)}</span>` : ''}
    <div class="fg-leaflet-metric">
      <span>Flood probability</span>
      <strong style="color:${badgeTextColor}">${probLabel}</strong>
    </div>
    ${rainfall}
    ${timestamp}
  </div>`;
}

function getBasemapConfig(isDark: boolean): { url: string; attribution: string; usesOsmDarkFilter: boolean } {
  if (CARTO_API_KEY) {
    const style = isDark ? 'dark_all' : 'rastertiles/voyager';
    return {
      url: `https://{s}.basemaps.cartocdn.com/${style}/{z}/{x}/{y}{r}.png?api_key=${encodeURIComponent(CARTO_API_KEY)}`,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      usesOsmDarkFilter: false,
    };
  }

  return {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    usesOsmDarkFilter: isDark,
  };
}

export interface AssamOverviewMapProps {
  predictions?: BackendRegionPrediction[] | Record<string, unknown>[];
  dataState?: DataState;
  errorMessage?: string;
  onRetry?: () => void | Promise<void>;
  onSelectRegion?: (prediction: BackendRegionPrediction) => void;
  onSelectHotspot?: (hotspotId: string) => void;
  onOpenPredictionRecord?: (regionId: string) => void;
  selectedRegionId?: string;
  selectedHotspotId?: string;
  height?: string;
  showControls?: boolean;
  isDevelopmentMock?: boolean;
}

export const AssamOverviewMap: React.FC<AssamOverviewMapProps> = ({
  predictions,
  dataState = 'SUCCESS',
  errorMessage,
  onRetry,
  onSelectRegion,
  onSelectHotspot,
  onOpenPredictionRecord,
  selectedRegionId,
  selectedHotspotId,
  height = 'clamp(420px, 56vh, 580px)',
  showControls = true,
  isDevelopmentMock,
}) => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const canvasRendererRef = useRef<L.Canvas | null>(null);
  const markersRef = useRef<Map<string, L.CircleMarker>>(new Map());
  const onSelectRegionRef = useRef(onSelectRegion);
  const onSelectHotspotRef = useRef(onSelectHotspot);
  onSelectRegionRef.current = onSelectRegion;
  onSelectHotspotRef.current = onSelectHotspot;

  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(
    selectedRegionId || selectedHotspotId || null,
  );
  const [mapQuery, setMapQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'ALL' | 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW'>('ALL');
  const [tileError, setTileError] = useState(false);

  useEffect(() => {
    setInternalSelectedId(selectedRegionId || selectedHotspotId || null);
  }, [selectedRegionId, selectedHotspotId]);

  const normalizedPredictions = useMemo(() => {
    if (predictions?.length) {
      return predictions.map((prediction) =>
        normalizeBackendPrediction(prediction as Record<string, unknown>),
      );
    }
    return isDevelopmentMock === true ? DEFAULT_MOCK_MAP_PREDICTIONS : [];
  }, [predictions, isDevelopmentMock]);

  const isMockData =
    isDevelopmentMock === true || normalizedPredictions.some((prediction) => prediction.is_mock);

  const highRiskCount = useMemo(
    () =>
      normalizedPredictions.filter((prediction) =>
        ['HIGH', 'CRITICAL'].includes(String(prediction.risk_level).toUpperCase()),
      ).length,
    [normalizedPredictions],
  );

  const visiblePredictions = useMemo(() => {
    const query = mapQuery.trim().toLowerCase();
    return normalizedPredictions.filter((prediction) => {
      const district = prediction.district ? String(prediction.district) : '';
      const matchesQuery =
        !query ||
        `${prediction.region_name} ${district} ${prediction.region_id}`.toLowerCase().includes(query);
      const matchesRisk =
        riskFilter === 'ALL' || String(prediction.risk_level).toUpperCase() === riskFilter;
      return matchesQuery && matchesRisk;
    });
  }, [mapQuery, normalizedPredictions, riskFilter]);

  const selectedPrediction =
    normalizedPredictions.find((prediction) => prediction.region_id === internalSelectedId) || null;
  const selectedPresentation = selectedPrediction
    ? getMapRiskPresentation(selectedPrediction.risk_level)
    : null;

  const basemap = getBasemapConfig(isDark);

  // Initialize Leaflet Map once with Canvas renderer + ResizeObserver
  useEffect(() => {
    const container = mapContainerRef.current;
    if (dataState !== 'SUCCESS' || normalizedPredictions.length === 0 || !container || mapRef.current) {
      return;
    }

    const renderer = L.canvas({ padding: 0.5 });
    canvasRendererRef.current = renderer;

    const map = L.map(container, {
      zoomControl: showControls,
      maxBounds: ASSAM_BOUNDS,
      minZoom: 6,
      maxZoom: 12,
      preferCanvas: true,
    }).setView(ASSAM_CENTER, 7);

    const layer = L.tileLayer(basemap.url, {
      attribution: basemap.attribution,
      maxZoom: 19,
    });
    layer.on('tileerror', () => setTileError(true));
    layer.on('tileload', () => setTileError(false));
    layer.addTo(map);

    tileLayerRef.current = layer;
    mapRef.current = map;

    const resizeObs =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.invalidateSize({ pan: false });
          })
        : null;
    resizeObs?.observe(container);
    window.setTimeout(() => map.invalidateSize(), 0);

    return () => {
      resizeObs?.disconnect();
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current.clear();
      tileLayerRef.current = null;
      canvasRendererRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, [dataState, normalizedPredictions.length, showControls]);

  // Swap tile layer cleanly on theme switch
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }
    const nextLayer = L.tileLayer(basemap.url, {
      attribution: basemap.attribution,
      maxZoom: 19,
    });
    nextLayer.on('tileerror', () => setTileError(true));
    nextLayer.on('tileload', () => setTileError(false));
    nextLayer.addTo(map);
    tileLayerRef.current = nextLayer;
  }, [basemap.url, basemap.attribution]);

  // Render Canvas circle markers for all visible regions
  useEffect(() => {
    const map = mapRef.current;
    const renderer = canvasRendererRef.current;
    if (!map || !renderer || dataState !== 'SUCCESS') return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    visiblePredictions.forEach((prediction) => {
      if (!prediction.coordinates) return;
      const [longitude, latitude] = prediction.coordinates;
      const id = prediction.region_id || prediction.region_name.toLowerCase();
      const presentation = getMapRiskPresentation(prediction.risk_level);
      const isSelected = id === internalSelectedId;
      const isElevated = ['HIGH', 'CRITICAL'].includes(String(prediction.risk_level).toUpperCase());

      const marker = L.circleMarker([latitude, longitude], {
        renderer,
        radius: isSelected ? 10.5 : isElevated ? 8 : 6,
        color: isSelected ? '#38bdf8' : isDark ? '#070b12' : '#ffffff',
        weight: isSelected ? 3 : 1.75,
        fillColor: presentation.color,
        fillOpacity: isSelected ? 1 : 0.9,
      }).addTo(map);

      marker.bindPopup(popupContent(prediction, isDark), { closeButton: true, maxWidth: 280 });
      marker.on('click', () => {
        setInternalSelectedId(id);
        onSelectRegionRef.current?.(prediction);
        onSelectHotspotRef.current?.(id);
      });
      markersRef.current.set(id, marker);
    });
  }, [dataState, visiblePredictions, internalSelectedId, isDark]);

  const focusVisibleRegions = () => {
    const map = mapRef.current;
    const bounds = visiblePredictions
      .filter((prediction) => prediction.coordinates)
      .map((prediction) => [prediction.coordinates![1], prediction.coordinates![0]] as [number, number]);
    if (map && bounds.length > 0) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [36, 36], maxZoom: 8, animate: true });
    }
  };

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedPrediction?.coordinates) return;
    const [longitude, latitude] = selectedPrediction.coordinates;
    map.setView([latitude, longitude], Math.max(map.getZoom(), 8), { animate: true });
    markersRef.current.get(selectedPrediction.region_id)?.openPopup();
  }, [selectedPrediction]);

  if (dataState === 'ERROR') {
    return (
      <ErrorState
        title="Unable to load flood data."
        message={errorMessage || 'Could not retrieve regional predictions.'}
        onRetry={onRetry}
      />
    );
  }
  if (dataState === 'BACKEND_UNAVAILABLE') {
    return (
      <BackendUnavailable
        title="FloodGuard backend is currently unavailable."
        message="Cannot reach prediction engine. Real-time telemetry map layers are paused until the backend API responds."
        error={errorMessage}
        onRetry={onRetry}
      />
    );
  }
  if (dataState === 'LOADING') {
    return (
      <div className="fg-bento-card rounded-3xl p-6 min-h-[340px] flex items-center justify-center">
        <LoadingState message="Loading authoritative regional predictions." />
      </div>
    );
  }
  if (dataState === 'EMPTY' || normalizedPredictions.length === 0) {
    return (
      <EmptyState
        title="No prediction data available."
        description="No regional flood risk predictions have been persisted for monitored Assam circles yet."
        actionLabel={onRetry ? 'Refresh Feed' : undefined}
        onAction={onRetry}
      />
    );
  }

  return (
    <div
      className={`assam-overview-map relative isolate w-full min-h-[420px] overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface-recessed)] shadow-md ${
        basemap.usesOsmDarkFilter ? 'fg-osm-dark' : ''
      }`}
      style={{ height }}
      aria-label="Assam flood risk overview map"
    >
      <div ref={mapContainerRef} className="absolute inset-0 h-full w-full" />

      {/* Top HUD Bar */}
      <div className="absolute top-3 left-3 right-3 z-[500] flex flex-col sm:flex-row sm:items-center justify-between gap-2 pointer-events-none">
        <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
          <div className="inline-flex items-center gap-2 rounded-xl bg-[var(--surface)]/95 border border-[var(--border)] px-3 py-1.5 shadow-sm">
            {isMockData ? (
              <Database className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
            ) : (
              <Radio className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
            )}
            <span className="font-mono text-[10px] font-bold tracking-wider text-[var(--text-primary)] uppercase">
              {isMockData ? 'Sample Data' : 'Live Telemetry'}
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--surface)]/95 border border-[var(--border)] px-3 py-1.5 shadow-sm">
            <MapPin className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" aria-hidden="true" />
            <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--text-secondary)]">
              {highRiskCount} Elevated · {visiblePredictions.length}/{normalizedPredictions.length}
            </span>
          </div>

          {tileError && (
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 border border-amber-500/40 px-2.5 py-1 font-mono text-[10px] font-semibold text-amber-700 dark:text-amber-300">
              Basemap tiles degraded · Circle vectors active
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 pointer-events-auto sm:max-w-md w-full sm:w-auto">
          <label className="flex min-h-[44px] flex-1 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)]/95 px-3 shadow-sm">
            <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
            <input
              value={mapQuery}
              onChange={(event) => setMapQuery(event.target.value)}
              placeholder="Filter circles on map"
              className="min-w-0 flex-1 bg-transparent text-xs font-medium text-[var(--text-primary)] outline-none placeholder:text-[var(--text-faint)]"
              aria-label="Filter circles on map"
            />
            {mapQuery && (
              <button
                type="button"
                onClick={() => setMapQuery('')}
                className="min-w-[32px] min-h-[32px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Clear map search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </label>

          <select
            value={riskFilter}
            onChange={(event) => setRiskFilter(event.target.value as typeof riskFilter)}
            className="min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface)]/95 px-3 font-mono text-xs font-semibold text-[var(--text-primary)] shadow-sm outline-none cursor-pointer"
            aria-label="Filter markers by risk tier"
          >
            <option value="ALL">All tiers</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MODERATE">Moderate</option>
            <option value="LOW">Low</option>
          </select>
        </div>
      </div>

      {/* Selected Circle Quick Inspector Card */}
      {selectedPrediction && selectedPresentation && (
        <div className="absolute bottom-16 right-3 z-[500] max-w-[20rem] w-[calc(100%-24px)] bg-[var(--surface)]/98 rounded-2xl border border-[var(--border-strong)] p-4 shadow-xl fg-details-enter">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase"
                style={{
                  color: isDark ? selectedPresentation.dotColor : selectedPresentation.badgeText,
                  backgroundColor: selectedPresentation.badgeBg,
                  border: `1px solid ${selectedPresentation.badgeBorder}`,
                }}
              >
                {selectedPrediction.risk_level} RISK
              </span>
              <h4 className="font-heading font-bold text-base text-[var(--text-primary)] mt-1.5 truncate">
                {selectedPrediction.region_name}
              </h4>
              <div className="font-mono text-[10px] text-[var(--text-muted)] truncate">
                {selectedPrediction.district ? `${String(selectedPrediction.district)} · ` : ''}
                {selectedPrediction.region_id}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setInternalSelectedId(null)}
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] cursor-pointer"
              aria-label="Close selected region panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-2.5 space-y-1.5 text-xs bg-[var(--surface-recessed)] border border-[var(--border)] p-2.5 rounded-xl">
            <div className="flex justify-between items-center">
              <span className="text-[var(--text-muted)]">Flood Probability</span>
              <strong
                className="font-mono text-sm tabular-nums"
                style={{ color: isDark ? selectedPresentation.dotColor : selectedPresentation.badgeText }}
              >
                {Number(selectedPrediction.flood_probability).toFixed(1)}%
              </strong>
            </div>
            {selectedPrediction.timestamp && (
              <div className="flex justify-between text-[10px] font-mono text-[var(--text-muted)]">
                <span>Generated</span>
                <span>{formatPredictionTime(selectedPrediction.timestamp)}</span>
              </div>
            )}
          </div>

          {onOpenPredictionRecord && selectedPrediction.region_id && (
            <button
              type="button"
              onClick={() => onOpenPredictionRecord(selectedPrediction.region_id!)}
              className="mt-2.5 w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-muted)] hover:bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--accent)] transition-colors cursor-pointer"
            >
              <span>Open Prediction Record</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Accessible Legend (Icon + Color + Text Label) */}
      <div className="absolute bottom-3 left-3 z-[500] rounded-xl bg-[var(--surface)]/95 border border-[var(--border)] px-3 py-2 shadow-md">
        <div className="font-mono text-[9px] font-bold uppercase tracking-widest text-[var(--text-muted)] mb-1">
          Risk Severity
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-mono font-semibold text-[var(--text-secondary)]">
          <div className="flex items-center gap-1">
            <CircleAlert className="w-3 h-3 text-red-600 dark:text-red-400" aria-hidden="true" />
            <span>CRIT</span>
          </div>
          <div className="flex items-center gap-1">
            <TriangleAlert className="w-3 h-3 text-orange-600 dark:text-orange-400" aria-hidden="true" />
            <span>HIGH</span>
          </div>
          <div className="flex items-center gap-1">
            <TriangleAlert className="w-3 h-3 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <span>MOD</span>
          </div>
          <div className="flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-teal-600 dark:text-teal-400" aria-hidden="true" />
            <span>LOW</span>
          </div>
        </div>
      </div>

      {/* Fit Visible Control */}
      <button
        type="button"
        onClick={focusVisibleRegions}
        className="absolute bottom-3 right-3 z-[500] inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)]/95 px-3.5 font-mono text-[11px] font-semibold text-[var(--text-primary)] shadow-md hover:bg-[var(--surface-elevated)] cursor-pointer"
      >
        <LocateFixed className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
        <span>Fit Map</span>
      </button>
    </div>
  );
};
