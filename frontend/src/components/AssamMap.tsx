import { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import { type Map as MapLibreMap, type GeoJSONSource } from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { LocateFixed, RotateCcw, Search, List, Map as MapIcon, AlertTriangle } from 'lucide-react';
import { CanonicalMapPrediction, estimateServerNow, forecastValidityProgress } from '../api/canonical';
import { CANONICAL_RISK_TIERS, CanonicalRiskTier } from '../lib/riskLevelConfig';
import { copy } from '../copy/en';
import { useTheme } from '../context/ThemeContext';
import { useDeviceCapability } from '../hooks/useDeviceCapability';
import { MapLoader } from './MapLoader';

// MapLibre 6's worker is emitted as a normal Vite asset so production hosts do
// not depend on the dev optimizer's generated worker path.
maplibregl.setWorkerUrl(maplibreWorkerUrl);

type AssamMapProps = {
  predictions: CanonicalMapPrediction[];
  variant?: 'compact' | 'full';
  compact?: boolean;
  dataState?: unknown;
  errorMessage?: string | null;
  onRetry?: () => void;
  onOpenPredictionRecord?: (regionId: string) => void;
  isDevelopmentMock?: boolean;
  height?: string;
  showControls?: boolean;
  selectedRegionId?: string | null;
  onSelectRegion?: (prediction: CanonicalMapPrediction) => void;
};

const BOUNDS: [[number, number], [number, number]] = [[89.69, 24.13], [96.02, 28.02]];
const CENTER: [number, number] = [92.94, 26.2];
const tiers: DisplayTier[] = ['CRITICAL', 'HIGH', 'MODERATE', 'LOW', 'EXPIRED', 'NO_DATA'];
const markerPalettes: Record<'dark' | 'light', Record<CanonicalRiskTier | 'EXPIRED', string>> = {
  dark: { CRITICAL: '#f43f5e', HIGH: '#f97316', MODERATE: '#eab308', LOW: '#14b8a6', EXPIRED: '#94a3b8', NO_DATA: '#64748b' },
  light: { CRITICAL: '#9f1239', HIGH: '#9a3412', MODERATE: '#854d0e', LOW: '#0f766e', EXPIRED: '#475569', NO_DATA: '#475569' },
};

function featureCollection(predictions: CanonicalMapPrediction[], visible: Set<string>) {
  const visiblePredictions = predictions.filter((p) => visible.has(p.risk_level));
  const maxDistance = Math.max(0.001, ...visiblePredictions.map((p) => Math.hypot(p.coordinates[0] - CENTER[0], p.coordinates[1] - CENTER[1])));
  return { type: 'FeatureCollection' as const, features: visiblePredictions.map((p) => ({
    type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: p.coordinates },
    properties: { ...p, freshness: p.freshness, reveal_ratio: Math.hypot(p.coordinates[0] - CENTER[0], p.coordinates[1] - CENTER[1]) / maxDistance, marker_icon: p.risk_level === 'NO_DATA' ? 'marker-no-data' : p.freshness === 'expired' ? 'marker-expired' : `marker-${p.risk_level.toLowerCase()}`, label: p.risk_level === 'NO_DATA' ? 'No data' : p.freshness === 'expired' ? 'Expired' : p.risk_level },
  })) };
}

function markerImage(tier: DisplayTier, color: string): ImageData {
  const canvas = document.createElement('canvas'); canvas.width = 40; canvas.height = 40;
  const ctx = canvas.getContext('2d')!; ctx.translate(20, 20); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3;
  if (tier === 'LOW') { ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill(); }
  if (tier === 'MODERATE') { ctx.rotate(Math.PI / 4); ctx.fillRect(-8, -8, 16, 16); }
  if (tier === 'HIGH') { ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(11, 9); ctx.lineTo(-11, 9); ctx.closePath(); ctx.fill(); }
  if (tier === 'CRITICAL') { ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 12; const a = -Math.PI / 2 + (i * Math.PI) / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.stroke(); }
  if (tier === 'NO_DATA') { ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.stroke(); }
  if (tier === 'EXPIRED') { ctx.fillStyle = 'transparent'; ctx.fillRect(-10, -10, 20, 20); ctx.strokeRect(-10, -10, 20, 20); ctx.beginPath(); ctx.moveTo(-8, 8); ctx.lineTo(8, -8); ctx.stroke(); }
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

function effectiveTier(p: CanonicalMapPrediction): DisplayTier {
  return p.risk_level !== 'NO_DATA' && p.freshness === 'expired' ? 'EXPIRED' : p.risk_level;
}

type DisplayTier = CanonicalRiskTier | 'EXPIRED';
type DisplayPrediction = CanonicalMapPrediction & { risk_level: DisplayTier };

export type ScreenPoint = { x: number; y: number };
export type ScreenFeature<T extends { region_id?: string }> = { feature: T; point: ScreenPoint };

/** Pick the closest rendered feature inside the forgiving touch target. */
export function pickNearestFeature<T extends { region_id?: string }>(
  features: ScreenFeature<T>[],
  pointer: ScreenPoint,
  maxDistance = 22,
): T | null {
  return features
    .map(({ feature, point }) => ({ feature, distance: Math.hypot(point.x - pointer.x, point.y - pointer.y) }))
    .filter(({ distance }) => distance <= maxDistance)
    .sort((a, b) => a.distance - b.distance || (a.feature.region_id ?? '').localeCompare(b.feature.region_id ?? ''))[0]?.feature ?? null;
}

export function AssamMap({ predictions, variant: variantProp = 'full', compact, dataState, selectedRegionId, onSelectRegion, onOpenPredictionRecord, height }: AssamMapProps) {
  const variant = compact ? 'compact' : variantProp;
  const isLoading = dataState === 'LOADING';
  const { theme } = useTheme();
  const { tier, prefersReducedMotion, isPageVisible } = useDeviceCapability();
  const colors = markerPalettes[theme === 'dark' ? 'dark' : 'light'];
  const mapNode = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const mapInViewRef = useRef(true);
  const [failed, setFailed] = useState(false);
  const [listMode, setListMode] = useState(false);
  const [query, setQuery] = useState('');
  const [activeTiers, setActiveTiers] = useState<Set<string>>(new Set(tiers));
  const [selected, setSelected] = useState<CanonicalMapPrediction | null>(null);
  const [validityNow, setValidityNow] = useState(Date.now());
  const visiblePredictions = useMemo<DisplayPrediction[]>(() => predictions.map((p) => ({ ...p, risk_level: effectiveTier(p) as DisplayTier })), [predictions]);
  const filtered = useMemo(() => visiblePredictions.filter((p) => activeTiers.has(p.risk_level) && (!query || `${p.region_name} ${p.district} ${p.region_id}`.toLowerCase().includes(query.toLowerCase()))), [visiblePredictions, activeTiers, query]);
  const clockSkewed = predictions.some((p) => (p.device_clock_skew_minutes ?? 0) > 5);

  useEffect(() => {
    if (!selected || selected.server_now_ms === null || selected.server_now_ms === undefined) return;
    const update = () => {
      if (!document.hidden) setValidityNow(estimateServerNow(selected.server_now_ms ?? Date.now(), selected.server_received_at_ms ?? Date.now(), Date.now()));
    };
    update();
    const interval = window.setInterval(update, 60_000);
    return () => window.clearInterval(interval);
  }, [selected]);

  useEffect(() => {
    if (!mapNode.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => { mapInViewRef.current = entry.isIntersecting; }, { threshold: 0.05 });
    observer.observe(mapNode.current);
    return () => observer.disconnect();
  }, [listMode]);

  useEffect(() => {
    if (!mapNode.current || mapRef.current || listMode) return;
    let map: MapLibreMap;
    try {
      map = new maplibregl.Map({
      container: mapNode.current,
      center: CENTER,
      zoom: variant === 'compact' ? 5.4 : 6.1,
      maxBounds: BOUNDS,
      style: {
        version: 8,
        sources: {
          osm: {
            type: 'raster',
            tiles: [
              'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
              'https://a.tile.openstreetmap.org/{z}/{x}/{y}.png',
              'https://b.tile.openstreetmap.org/{z}/{x}/{y}.png',
              'https://c.tile.openstreetmap.org/{z}/{x}/{y}.png',
            ],
            minzoom: 0,
            maxzoom: 19,
            scheme: 'xyz',
            tileSize: 256,
            attribution: '© OpenStreetMap contributors',
          },
        },
        layers: [{ id: 'osm', type: 'raster', source: 'osm', paint: { 'raster-opacity': theme === 'dark' ? 0.92 : 1, 'raster-brightness-min': theme === 'dark' ? 0.02 : 0.15, 'raster-brightness-max': theme === 'dark' ? 0.9 : 1, 'raster-saturation': theme === 'dark' ? -0.12 : -0.05, 'raster-contrast': theme === 'dark' ? 0.08 : 0 } }],
      },
      attributionControl: { compact: true },
      });
    } catch {
      setFailed(true);
      return;
    }
    mapRef.current = map;
    let revealFrame = 0;
    let pulseFrame = 0;
    let revealFallback = 0;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.on('load', () => {
      map.addSource('assam-centroids', { type: 'geojson', data: featureCollection(filtered, activeTiers) });
      (Object.entries(colors) as Array<[DisplayTier, string]>).forEach(([tier, color]) => { const id = `marker-${tier.toLowerCase()}`; if (!map.hasImage(id)) map.addImage(id, markerImage(tier, color)); });
      map.addLayer({ id: 'regions-hit', type: 'circle', source: 'assam-centroids', paint: { 'circle-radius': variant === 'compact' ? 13 : 16, 'circle-color': '#000000', 'circle-opacity': 0 } });
      map.addLayer({ id: 'regions-shapes', type: 'symbol', source: 'assam-centroids', layout: { 'icon-image': ['get', 'marker_icon'], 'icon-size': variant === 'compact' ? 0.72 : 0.9, 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-pitch-alignment': 'viewport' }, paint: { 'icon-opacity': ['case', ['<=', ['get', 'reveal_ratio'], 0], 1, 0] } });
      map.addLayer({ id: 'regions-pulse', type: 'circle', source: 'assam-centroids', filter: ['any', ['==', ['get', 'risk_level'], 'HIGH'], ['==', ['get', 'risk_level'], 'CRITICAL']], paint: { 'circle-radius': 15, 'circle-color': 'transparent', 'circle-stroke-color': colors.CRITICAL, 'circle-stroke-width': 2, 'circle-stroke-opacity': 0 } });
      map.addLayer({ id: 'regions-no-data-ring', type: 'circle', source: 'assam-centroids', filter: ['==', ['get', 'risk_level'], 'NO_DATA'], paint: { 'circle-radius': 11, 'circle-color': 'transparent', 'circle-stroke-color': colors.NO_DATA, 'circle-stroke-width': 2, 'circle-stroke-opacity': 0.9 } });
      map.addLayer({ id: 'regions-expired-ring', type: 'circle', source: 'assam-centroids', filter: ['==', ['get', 'risk_level'], 'EXPIRED'], paint: { 'circle-radius': 12, 'circle-color': 'transparent', 'circle-stroke-color': colors.EXPIRED, 'circle-stroke-width': 2, 'circle-stroke-opacity': 0.9 } });
      map.addLayer({ id: 'regions-selected-ring', type: 'circle', source: 'assam-centroids', filter: ['==', ['get', 'region_id'], selectedRegionId ?? ''], paint: { 'circle-radius': 15, 'circle-color': 'transparent', 'circle-stroke-color': theme === 'dark' ? '#7dd3fc' : '#0369a1', 'circle-stroke-width': 3, 'circle-stroke-opacity': 1 } });
      if (!prefersReducedMotion && tier !== 'low' && isPageVisible) map.easeTo({ pitch: 25, bearing: 2, duration: 1200 });
      const revealStart = performance.now();
      const revealMarkers = (now: number) => {
        if (!map.getLayer('regions-shapes')) return;
        const progress = Math.min(1, (now - revealStart) / 700);
        map.setPaintProperty('regions-shapes', 'icon-opacity', ['case', ['<=', ['get', 'reveal_ratio'], progress], 1, 0]);
        if (progress < 1 && !prefersReducedMotion && tier !== 'low' && isPageVisible && mapInViewRef.current) revealFrame = window.setTimeout(() => requestAnimationFrame(revealMarkers), 33) as unknown as number;
      };
      if (prefersReducedMotion || tier === 'low' || !isPageVisible) {
        map.setPaintProperty('regions-shapes', 'icon-opacity', 1);
      } else {
        revealFrame = requestAnimationFrame(revealMarkers);
        revealFallback = window.setTimeout(() => { if (map.getLayer('regions-shapes')) map.setPaintProperty('regions-shapes', 'icon-opacity', 1); }, 1500);
      }
      const pulseStart = performance.now();
      const pulse = (now: number) => {
        if (!map.getLayer('regions-pulse')) return;
        if (!document.hidden && isPageVisible && tier !== 'low' && !prefersReducedMotion && mapInViewRef.current) {
          const phase = ((now - pulseStart) % 2400) / 2400;
          map.setPaintProperty('regions-pulse', 'circle-radius', 12 + phase * 16);
          map.setPaintProperty('regions-pulse', 'circle-stroke-opacity', 0.42 * (1 - phase));
        } else {
          map.setPaintProperty('regions-pulse', 'circle-stroke-opacity', 0);
        }
        pulseFrame = window.setTimeout(() => requestAnimationFrame(pulse), 33) as unknown as number;
      };
      if (!prefersReducedMotion && tier !== 'low' && isPageVisible) pulseFrame = requestAnimationFrame(pulse);
      let tooltip: maplibregl.Popup | null = null;
      map.on('mouseenter', 'regions-hit', () => { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', 'regions-hit', () => { map.getCanvas().style.cursor = ''; });
      map.on('mousemove', 'regions-hit', (event) => {
        const feature = event.features?.[0];
        if (!feature || !feature.properties) return;
        const props = feature.properties as { region_name?: string; district?: string; label?: string };
        tooltip?.remove();
        tooltip = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 12 })
          .setLngLat(event.lngLat)
          .setHTML(`<strong>${props.region_name ?? 'Assam circle'}</strong><br/><span>${props.district ?? ''} · ${props.label ?? ''}</span>`)
          .addTo(map);
      });
      map.on('mouseleave', 'regions-hit', () => { tooltip?.remove(); tooltip = null; });
      map.on('click', 'regions-hit', (event) => {
        const point = event.point;
        const nearby = map.queryRenderedFeatures(
          [[point.x - 22, point.y - 22], [point.x + 22, point.y + 22]],
          { layers: ['regions-hit'] },
        );
        const nearest = pickNearestFeature(nearby.map((feature) => {
          const coordinates = (feature.geometry as GeoJSON.Point).coordinates as [number, number];
          const projected = map.project(coordinates);
          return { feature: feature.properties as { region_id?: string }, point: projected };
        }), point);
        const id = nearest?.region_id ?? event.features?.[0]?.properties?.region_id;
        const found = visiblePredictions.find((p) => p.region_id === id);
        if (found) { setSelected(found); onSelectRegion?.(found); }
      });
    });
    map.on('error', () => setFailed(true));
    return () => { window.cancelAnimationFrame(revealFrame); window.cancelAnimationFrame(pulseFrame); window.clearTimeout(revealFrame); window.clearTimeout(pulseFrame); window.clearTimeout(revealFallback); map.remove(); mapRef.current = null; };
  }, [variant, listMode, prefersReducedMotion, tier, isPageVisible]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    if (map.getLayer('osm')) {
      map.setPaintProperty('osm', 'raster-opacity', theme === 'dark' ? 0.92 : 1);
      map.setPaintProperty('osm', 'raster-brightness-min', theme === 'dark' ? 0.02 : 0.15);
      map.setPaintProperty('osm', 'raster-brightness-max', theme === 'dark' ? 0.9 : 1);
      map.setPaintProperty('osm', 'raster-saturation', theme === 'dark' ? -0.12 : -0.05);
      map.setPaintProperty('osm', 'raster-contrast', theme === 'dark' ? 0.08 : 0);
    }
    if (map.getLayer('regions-selected-ring')) map.setPaintProperty('regions-selected-ring', 'circle-stroke-color', theme === 'dark' ? '#7dd3fc' : '#0369a1');
    if (map.getLayer('regions-pulse')) map.setPaintProperty('regions-pulse', 'circle-stroke-color', colors.CRITICAL);
    if (map.getLayer('regions-no-data-ring')) map.setPaintProperty('regions-no-data-ring', 'circle-stroke-color', colors.NO_DATA);
    if (map.getLayer('regions-expired-ring')) map.setPaintProperty('regions-expired-ring', 'circle-stroke-color', colors.EXPIRED);
    (Object.entries(colors) as Array<[DisplayTier, string]>).forEach(([markerTier, color]) => {
      const id = `marker-${markerTier.toLowerCase()}`;
      if (map.hasImage(id)) map.updateImage(id, markerImage(markerTier, color));
    });
  }, [theme, colors]);

  useEffect(() => { const source = mapRef.current?.getSource('assam-centroids') as GeoJSONSource | undefined; if (source) source.setData(featureCollection(filtered, activeTiers)); }, [filtered, activeTiers]);
  useEffect(() => {
    if (!selectedRegionId) return;
    const next = visiblePredictions.find((p) => p.region_id === selectedRegionId) ?? null;
    setSelected(next);
    if (next && mapRef.current) {
      mapRef.current.flyTo({ center: next.coordinates, duration: 800, essential: true });
      if (mapRef.current.getLayer('regions-selected-ring')) {
        mapRef.current.setPaintProperty('regions-selected-ring', 'circle-radius-transition', { duration: 260 });
        mapRef.current.setPaintProperty('regions-selected-ring', 'circle-radius', 19);
        window.setTimeout(() => mapRef.current?.setPaintProperty('regions-selected-ring', 'circle-radius', 15), 80);
      }
    }
  }, [selectedRegionId, visiblePredictions]);
  useEffect(() => { const map = mapRef.current; if (map?.getLayer('regions-selected-ring')) map.setFilter('regions-selected-ring', ['==', ['get', 'region_id'], selected?.region_id ?? selectedRegionId ?? '']); }, [selected, selectedRegionId]);
  const reset = () => mapRef.current?.fitBounds(BOUNDS, { padding: variant === 'compact' ? 24 : 44, duration: 500, pitch: 0, bearing: 0 });
  const locate = () => navigator.geolocation?.getCurrentPosition(({ coords }) => mapRef.current?.flyTo({ center: [coords.longitude, coords.latitude], zoom: 8, duration: 700 }));
  const toggle = (tier: string) => setActiveTiers((current) => { const next = new Set(current); if (next.has(tier)) next.delete(tier); else next.add(tier); return next; });

  const validityProgress = selected ? forecastValidityProgress(selected.timestamp, selected.forecast_valid_until, validityNow) : null;
  const tierCounts = visiblePredictions.reduce<Record<string, number>>((counts, prediction) => {
    counts[prediction.risk_level] = (counts[prediction.risk_level] ?? 0) + 1;
    return counts;
  }, {});
  const predictedCount = visiblePredictions.filter((prediction) => prediction.has_prediction && prediction.risk_level !== 'NO_DATA' && prediction.risk_level !== 'EXPIRED').length;
  const elevatedCount = (tierCounts.CRITICAL ?? 0) + (tierCounts.HIGH ?? 0) + (tierCounts.MODERATE ?? 0);
  return <section className={`assam-map assam-map--${variant}`} aria-label="Assam circle risk map">
    {selected && validityProgress !== null && <div className="assam-map__validity" aria-label={`Forecast validity ${Math.round(validityProgress * 100)} percent`}><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" /><circle className="assam-map__validity-progress" cx="18" cy="18" r="15" pathLength="1" style={{ strokeDashoffset: 1 - validityProgress }} /></svg><span>{validityProgress >= 1 ? 'Out of date' : 'Forecast validity'}</span></div>}
    <div className="assam-map__toolbar"><div className="assam-map__search"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search circle, district or ID" aria-label="Search circles" /></div><button type="button" onClick={locate}><LocateFixed size={16} /> Use my location</button><button type="button" onClick={reset} aria-label="Reset map view"><RotateCcw size={16} /></button><button type="button" onClick={() => setListMode((v) => !v)}>{listMode ? <MapIcon size={16} /> : <List size={16} />} {listMode ? 'Map' : 'List'}</button></div>
    {clockSkewed && <p className="assam-map__clock-note">{copy.notices.deviceClock}</p>}
    {!failed && !listMode && <div className="assam-map__telemetry" aria-live="polite"><span><i /> Live telemetry</span><strong>{elevatedCount} elevated, {predictedCount} predicted, {tierCounts.NO_DATA ?? 0} no data</strong></div>}
    <div className="assam-map__filters">{tiers.map((tier) => <button key={tier} type="button" className={activeTiers.has(tier) ? 'is-active' : ''} onClick={() => toggle(tier)}><i style={{ background: colors[tier] }} />{tier === 'NO_DATA' ? 'No data' : tier[0] + tier.slice(1).toLowerCase()} <b>{tierCounts[tier] ?? 0}</b></button>)}</div>
    {failed || listMode ? <div className="assam-map__list" role="region" aria-label="Circle risk list">{failed && <p><AlertTriangle size={16} /> Interactive map unavailable. Showing the circle list instead.</p>}{filtered.map((p) => <button key={p.region_id} type="button" onClick={() => { setSelected(p); onSelectRegion?.(p); }}><strong>{p.region_name}</strong><span>{p.district} · {p.region_id}</span><em style={{ color: colors[p.risk_level] }}>{p.risk_level === 'EXPIRED' ? 'Out of date' : p.risk_level}</em></button>)}</div> : <div className="relative"><div ref={mapNode} className="assam-map__canvas" style={{ height }} />{isLoading && <MapLoader overlay compact={variant === 'compact'} label="Loading Assam flood map…" />}</div>}
    {selected && <aside className="assam-map__inspector"><button type="button" className="assam-map__close" onClick={() => setSelected(null)}>×</button><strong>{selected.region_name}</strong><span>{selected.district} · {selected.region_id}</span><b style={{ color: colors[selected.risk_level] }}>{selected.risk_level === 'EXPIRED' ? 'Out of date' : selected.risk_level}</b>{selected.risk_level === 'EXPIRED' ? <p>{copy.notices.expired}</p> : <p>{selected.has_prediction ? `${(selected.flood_probability ?? 0).toFixed(3)} probability · ${selected.model_version ?? 'baseline-v1'}` : 'No prediction is available for this circle.'}</p>}</aside>}
    {!failed && !listMode && <div className="assam-map__legend" aria-label="Risk severity legend"><strong>Risk severity ({filtered.length} shown)</strong><div>{tiers.map((tier) => <span key={tier}><i style={{ background: colors[tier] }} />{tier === 'NO_DATA' ? 'NO DATA' : tier} <b>({tierCounts[tier] ?? 0})</b></span>)}</div></div>}
    {selected && <button type="button" className="assam-map__briefing-button" onClick={() => onOpenPredictionRecord?.(selected.region_id)}>View full briefing</button>}
  </section>;
}

export { AssamMap as AssamOverviewMap };
