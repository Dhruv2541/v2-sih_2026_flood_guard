import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ArrowRight,
  Database,
  LocateFixed,
  MapPin,
  Radio,
  Search,
  X,
} from 'lucide-react';
import { BackendRegionPrediction } from '../types';
import { DataState, LoadingState, EmptyState, ErrorState, BackendUnavailable } from './data-state';
import {
  DEFAULT_MOCK_MAP_PREDICTIONS,
  getMapRiskPresentation,
  normalizeBackendPrediction,
} from '../lib/mapRegionAdapter';
import {
  CANONICAL_RISK_TIERS,
  CanonicalRiskTier,
  MARKER_Z_PRIORITY,
  getRiskLevelConfig,
} from '../lib/riskLevelConfig';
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

function formatPredictionTime(timestamp?: string | null): string {
  if (!timestamp) return 'Unavailable';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return timestamp;
  return `${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })} IST`;
}

function hasValidPrediction(pred: BackendRegionPrediction): boolean {
  return pred.has_prediction !== false && pred.risk_level !== 'NO_DATA';
}

function tooltipContent(pred: BackendRegionPrediction, isDark: boolean): string {
  const valid = hasValidPrediction(pred);
  const presentation = getMapRiskPresentation(pred.risk_level, valid, isDark);
  const probLabel =
    valid && pred.flood_probability !== null && pred.flood_probability !== undefined
      ? `${Number(pred.flood_probability).toFixed(1)}%`
      : 'No data';

  return `<div style="display:flex;align-items:center;gap:8px;">
    <span style="width:8px;height:8px;border-radius:50%;background:${presentation.color};border:1.5px solid ${presentation.strokeColor};flex-shrink:0;"></span>
    <div>
      <div style="font-weight:700;line-height:1.2;">${escapeHtml(pred.region_name)}</div>
      <div style="font-family:var(--font-mono);font-size:10px;color:${presentation.badgeText};font-weight:600;">
        ${escapeHtml(presentation.label)} · ${escapeHtml(probLabel)}
      </div>
    </div>
  </div>`;
}

function popupContent(pred: BackendRegionPrediction, isDark: boolean): string {
  const valid = hasValidPrediction(pred);
  const presentation = getMapRiskPresentation(pred.risk_level, valid, isDark);
  const district = pred.district ? String(pred.district) : '';
  const subLabel = [district, pred.region_id].filter(Boolean).join(' · ');

  const probLabel =
    valid && pred.flood_probability !== null && pred.flood_probability !== undefined
      ? `${Number(pred.flood_probability).toFixed(1)}%`
      : 'Unavailable';

  const rainfall =
    valid && pred.rainfall_24h !== undefined
      ? `<div class="fg-leaflet-row"><span>24h Rainfall</span><strong>${escapeHtml(String(pred.rainfall_24h))} mm</strong></div>`
      : '';

  const statusRow = !valid
    ? `<div class="fg-leaflet-time"><span>Status</span><span>${escapeHtml(
        pred.unavailable_reason || 'Awaiting usable observations',
      )}</span></div>`
    : pred.timestamp
    ? `<div class="fg-leaflet-time"><span>${pred.is_mock ? 'Mock time' : 'Generated'}</span><span>${escapeHtml(
        formatPredictionTime(pred.timestamp),
      )}</span></div>`
    : '';

  return `<div class="fg-leaflet-popup">
    <div class="fg-leaflet-risk" style="color:${presentation.badgeText};background:${presentation.badgeBg};border-color:${presentation.badgeBorder}">
      <span style="background:${presentation.dotColor}"></span>${escapeHtml(
        valid ? `${presentation.label} RISK` : presentation.label,
      )}
    </div>
    <strong class="fg-leaflet-name">${escapeHtml(pred.region_name)}</strong>
    ${subLabel ? `<span class="fg-leaflet-sub">${escapeHtml(subLabel)}</span>` : ''}
    <div class="fg-leaflet-metric">
      <span>Flood probability</span>
      <strong style="color:${presentation.badgeText}">${escapeHtml(probLabel)}</strong>
    </div>
    ${rainfall}
    ${statusRow}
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
  /** Compact mode for the Home hero command panel. Keeps the same live map pipeline. */
  compact?: boolean;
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
  compact = false,
  showControls = true,
  isDevelopmentMock,
}) => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const svgRendererRef = useRef<L.SVG | null>(null);
  const markersRef = useRef<Map<string, L.CircleMarker>>(new Map());
  const selectionRingRef = useRef<L.CircleMarker | null>(null);
  const onSelectRegionRef = useRef(onSelectRegion);
  const onSelectHotspotRef = useRef(onSelectHotspot);
  onSelectRegionRef.current = onSelectRegion;
  onSelectHotspotRef.current = onSelectHotspot;

  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(
    selectedRegionId || selectedHotspotId || null,
  );
  const [mapQuery, setMapQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'ALL' | CanonicalRiskTier>('ALL');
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

  // Centralized tier counts derived exclusively from normalized backend risk_level
  const tierCounts = useMemo(() => {
    const counts: Record<CanonicalRiskTier, number> = {
      CRITICAL: 0,
      HIGH: 0,
      MODERATE: 0,
      LOW: 0,
      NO_DATA: 0,
    };
    for (const item of normalizedPredictions) {
      const pres = getMapRiskPresentation(item.risk_level, hasValidPrediction(item), isDark);
      counts[pres.tier] += 1;
    }
    return counts;
  }, [normalizedPredictions, isDark]);

  const elevatedCount = tierCounts.CRITICAL + tierCounts.HIGH;
  const predictedCount = normalizedPredictions.length - tierCounts.NO_DATA;

  const visiblePredictions = useMemo(() => {
    const query = mapQuery.trim().toLowerCase();
    return normalizedPredictions.filter((prediction) => {
      const district = prediction.district ? String(prediction.district) : '';
      const matchesQuery =
        !query ||
        `${prediction.region_name} ${district} ${prediction.region_id}`.toLowerCase().includes(query);
      const tier = getMapRiskPresentation(
        prediction.risk_level,
        hasValidPrediction(prediction),
        isDark,
      ).tier;
      const matchesRisk = riskFilter === 'ALL' || tier === riskFilter;
      return matchesQuery && matchesRisk;
    });
  }, [mapQuery, normalizedPredictions, riskFilter, isDark]);

  const selectedPrediction =
    normalizedPredictions.find((prediction) => prediction.region_id === internalSelectedId) || null;
  const selectedValid = selectedPrediction ? hasValidPrediction(selectedPrediction) : false;
  const selectedPresentation = selectedPrediction
    ? getMapRiskPresentation(selectedPrediction.risk_level, selectedValid, isDark)
    : null;

  const basemap = getBasemapConfig(isDark);

  // Initialize Leaflet Map once with SVG renderer so per-tier fill, border, dash, and CSS glow render cleanly
  useEffect(() => {
    const container = mapContainerRef.current;
    if (dataState !== 'SUCCESS' || normalizedPredictions.length === 0 || !container || mapRef.current) {
      return;
    }

    const renderer = L.svg({ padding: 0.5 });
    svgRendererRef.current = renderer;

    const map = L.map(container, {
      zoomControl: showControls,
      maxBounds: ASSAM_BOUNDS,
      minZoom: 6,
      maxZoom: 12,
      preferCanvas: false,
      renderer,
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
      selectionRingRef.current?.remove();
      selectionRingRef.current = null;
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current.clear();
      tileLayerRef.current = null;
      svgRendererRef.current = null;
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

  // Render SVG circle markers ordered by severity priority so elevated/selected markers always sit on top
  useEffect(() => {
    const map = mapRef.current;
    const renderer = svgRendererRef.current;
    if (!map || !renderer || dataState !== 'SUCCESS') return;

    selectionRingRef.current?.remove();
    selectionRingRef.current = null;
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    const ordered = [...visiblePredictions].sort((a, b) => {
      const idA = a.region_id || a.region_name.toLowerCase();
      const idB = b.region_id || b.region_name.toLowerCase();
      if (idA === internalSelectedId) return 1;
      if (idB === internalSelectedId) return -1;
      const tierA = getMapRiskPresentation(a.risk_level, hasValidPrediction(a), isDark).tier;
      const tierB = getMapRiskPresentation(b.risk_level, hasValidPrediction(b), isDark).tier;
      return MARKER_Z_PRIORITY[tierA] - MARKER_Z_PRIORITY[tierB];
    });

    ordered.forEach((prediction) => {
      if (!prediction.coordinates) return;
      const [longitude, latitude] = prediction.coordinates;
      const id = prediction.region_id || prediction.region_name.toLowerCase();
      const valid = hasValidPrediction(prediction);
      const presentation = getMapRiskPresentation(prediction.risk_level, valid, isDark);
      const isSelected = id === internalSelectedId;

      if (isSelected) {
        selectionRingRef.current = L.circleMarker([latitude, longitude], {
          renderer,
          radius: presentation.radius + 6,
          color: isDark ? '#38bdf8' : '#0369a1',
          weight: 2.25,
          opacity: 0.9,
          fillColor: presentation.color,
          fillOpacity: 0.16,
          interactive: false,
          className: 'fg-marker-selected',
        }).addTo(map);
      }

      const marker = L.circleMarker([latitude, longitude], {
        renderer,
        radius: isSelected ? presentation.radius + 2.5 : presentation.radius,
        color: isSelected ? (isDark ? '#f8fafc' : '#0b1727') : presentation.strokeColor,
        weight: isSelected ? 2.75 : presentation.strokeWidth,
        dashArray: isSelected ? undefined : presentation.dashArray,
        fillColor: presentation.color,
        fillOpacity: isSelected ? 1 : presentation.fillOpacity,
        className: isSelected
          ? `${presentation.markerClassName} fg-marker-selected`
          : presentation.markerClassName,
      }).addTo(map);

      marker.bindTooltip(tooltipContent(prediction, isDark), {
        direction: 'top',
        offset: [0, -8],
        opacity: 0.98,
        className: 'fg-leaflet-tooltip',
      });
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
    markersRef.current.get(selectedPrediction.region_id || '')?.openPopup();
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
        description="No monitored Assam regions or predictions were returned by the backend."
        actionLabel={onRetry ? 'Refresh Feed' : undefined}
        onAction={onRetry}
      />
    );
  }

  return (
    <div
      className={`assam-overview-map relative isolate w-full ${compact ? 'min-h-[300px]' : 'min-h-[420px]'} overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface-recessed)] shadow-md ${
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
            <span className="text-[11px] font-semibold text-[var(--text-primary)]">
              {isMockData ? 'Sample data' : 'Live telemetry'}
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--surface)]/95 border border-[var(--border)] px-3 py-1.5 shadow-sm">
            <MapPin className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" aria-hidden="true" />
            <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--text-secondary)]">
              {elevatedCount} elevated, {predictedCount} predicted, {tierCounts.NO_DATA} no data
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
            <option value="ALL">All ({normalizedPredictions.length})</option>
            {CANONICAL_RISK_TIERS.map((tier) => {
              const cfg = getRiskLevelConfig(tier, tier !== 'NO_DATA');
              return (
                <option key={tier} value={tier}>
                  {cfg.shortLabel} ({tierCounts[tier]})
                </option>
              );
            })}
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
                  color: selectedPresentation.badgeText,
                  backgroundColor: selectedPresentation.badgeBg,
                  border: `1px solid ${selectedPresentation.badgeBorder}`,
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: selectedPresentation.dotColor }}
                />
                {selectedValid ? `${selectedPresentation.label} RISK` : selectedPresentation.label}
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
                style={{ color: selectedPresentation.badgeText }}
              >
                {selectedValid &&
                selectedPrediction.flood_probability !== null &&
                selectedPrediction.flood_probability !== undefined
                  ? `${Number(selectedPrediction.flood_probability).toFixed(1)}%`
                  : 'Unavailable'}
              </strong>
            </div>
            {!selectedValid ? (
              <div className="text-[10px] font-mono text-[var(--text-muted)] pt-1 border-t border-[var(--border)]">
                {selectedPrediction.unavailable_reason || 'Prediction unavailable — awaiting usable observations'}
              </div>
            ) : (
              selectedPrediction.timestamp && (
                <div className="flex justify-between text-[10px] font-mono text-[var(--text-muted)]">
                  <span>Generated</span>
                  <span>{formatPredictionTime(selectedPrediction.timestamp)}</span>
                </div>
              )
            )}
          </div>

          {onOpenPredictionRecord && selectedPrediction.region_id && selectedValid && (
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

      {/* Centralized Semantic Legend (Marker Swatch + Icon + Label + Count) */}
      <div className="absolute bottom-3 left-3 z-[500] rounded-xl bg-[var(--surface)]/95 border border-[var(--border)] px-3 py-2 shadow-md max-w-[calc(100%-124px)]">
        <div className="text-[11px] font-semibold text-[var(--text-muted)] mb-1">
          Risk severity ({visiblePredictions.length} shown)
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-[var(--text-secondary)]">
          {CANONICAL_RISK_TIERS.map((tier) => {
            const cfg = getRiskLevelConfig(tier, tier !== 'NO_DATA');
            const pres = getMapRiskPresentation(tier, tier !== 'NO_DATA', isDark);
            const Icon = cfg.icon;
            return (
              <button
                key={tier}
                type="button"
                onClick={() => setRiskFilter((prev) => (prev === tier ? 'ALL' : tier))}
                aria-pressed={riskFilter === tier}
                className={`inline-flex items-center gap-1.5 rounded px-1 py-0.5 transition-colors cursor-pointer ${
                  riskFilter === tier ? 'bg-[var(--accent-muted)] text-[var(--text-primary)]' : 'hover:text-[var(--text-primary)]'
                }`}
                title={`Filter ${cfg.shortLabel} (${tierCounts[tier]})`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{
                    backgroundColor: pres.color,
                    border: `1.5px ${pres.dashArray ? 'dashed' : 'solid'} ${pres.strokeColor}`,
                    opacity: pres.fillOpacity,
                  }}
                />
                <Icon className="w-3 h-3 flex-shrink-0" style={{ color: pres.badgeText }} aria-hidden="true" />
                <span>{cfg.legendLabel}</span>
                <span className="text-[var(--text-muted)] tabular-nums">({tierCounts[tier]})</span>
              </button>
            );
          })}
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
