import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Clock3,
  Compass,
  LocateFixed,
  MapPin,
  Mountain,
  PhoneCall,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { CanonicalMapPrediction } from '../api/canonical';
import { getRiskLevelConfig } from '../lib/riskLevelConfig';
import { RiskStatusAnimation } from './RiskStatusAnimation';
import { RiskThresholdMeter } from './RiskThresholdMeter';
import { copy } from '../copy/en';
import * as m from 'motion/react-m';
import { useDeviceCapability } from '../hooks/useDeviceCapability';

const AssamMap = lazy(() => import('./AssamMap').then((m) => ({ default: m.AssamMap })));

interface PublicRiskHeroProps {
  predictions: CanonicalMapPrediction[];
  selectedRegionId: string | null;
  onSelectRegion: (regionId: string) => void;
  onViewRiskMap: () => void;
  onViewPredictions: () => void;
  onRetry?: () => void;
  totalCircleCount: number;
  districtCount: number;
  dataState: 'LOADING' | 'SUCCESS' | 'EMPTY' | 'ERROR' | 'BACKEND_UNAVAILABLE';
}

const formatTime = (value?: string | null) => {
  if (!value) return 'Unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
};

function useCountUp(value: number, enabled: boolean) {
  const [display, setDisplay] = useState(value);
  useEffect(() => {
    if (!enabled) {
      setDisplay(value);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 650);
      setDisplay(Math.round(value * (1 - Math.cos(progress * Math.PI)) / 2));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, enabled]);
  return display;
}

function useMagneticButton(enabled: boolean) {
  const ref = useRef<HTMLButtonElement>(null);
  const onPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!enabled || event.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = Math.max(-4, Math.min(4, (event.clientX - (rect.left + rect.width / 2)) * 0.08));
    const y = Math.max(-4, Math.min(4, (event.clientY - (rect.top + rect.height / 2)) * 0.08));
    ref.current.style.transform = `translate(${x}px, ${y}px)`;
  };
  const onPointerLeave = () => { if (ref.current) ref.current.style.transform = ''; };
  return { ref, onPointerMove, onPointerLeave };
}

export const PublicRiskHero: React.FC<PublicRiskHeroProps> = ({
  predictions,
  selectedRegionId,
  onSelectRegion,
  onViewRiskMap,
  onViewPredictions,
  onRetry,
  totalCircleCount,
  districtCount,
  dataState,
}) => {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [searchOverlayOpen, setSearchOverlayOpen] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [geoBusy, setGeoBusy] = useState(false);
  const [shortcutPressed, setShortcutPressed] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { tier, prefersReducedMotion, isPageVisible } = useDeviceCapability();
  const motionEnabled = !prefersReducedMotion && isPageVisible && tier !== 'low';
  const locationMagnet = useMagneticButton(motionEnabled);
  const mapMagnet = useMagneticButton(motionEnabled);

  const selected = predictions.find((item) => item.region_id === selectedRegionId) ?? null;

  const summary = useMemo(() => {
    const counts = { CRITICAL: 0, HIGH: 0, MODERATE: 0, LOW: 0, NO_DATA: 0 };
    let latestTimestamp = '';
    let latestMs = 0;
    let modelVersion: string | null = null;

    for (const item of predictions) {
      counts[item.risk_level] += 1;
      if (item.model_version && !modelVersion) {
        modelVersion = item.model_version;
      }
      if (item.timestamp) {
        const t = Date.parse(item.timestamp);
        if (!Number.isNaN(t) && t > latestMs) {
          latestMs = t;
          latestTimestamp = item.timestamp;
        }
      }
    }

    const watchlist = [...predictions]
      .filter((item) => item.has_prediction && item.flood_probability !== null)
      .sort((a, b) => (b.flood_probability ?? 0) - (a.flood_probability ?? 0))
      .slice(0, 5);

    return {
      counts,
      predictedCount: predictions.length - counts.NO_DATA,
      elevatedCount: counts.HIGH + counts.CRITICAL,
      expiredCount: predictions.filter((item) => item.freshness === 'expired').length,
      latestTimestamp,
      modelVersion,
      watchlist,
    };
  }, [predictions]);

  const matches = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return predictions.slice(0, 8);
    return predictions
      .filter((item) =>
        `${item.region_name} ${item.district} ${item.region_id}`.toLowerCase().includes(normalized),
      )
      .slice(0, 8);
  }, [predictions, query]);

  const risk = selected ? getRiskLevelConfig(selected.risk_level, selected.has_prediction) : null;
  const RiskIcon = risk?.icon;
  const isOffline = dataState === 'BACKEND_UNAVAILABLE' || dataState === 'ERROR';
  const telemetryStatus =
    dataState === 'LOADING' ? 'loading' : isOffline || dataState === 'EMPTY' ? 'offline' : 'online';
  const animatedPredicted = useCountUp(summary.predictedCount, motionEnabled && telemetryStatus === 'online');
  const animatedElevated = useCountUp(summary.elevatedCount, motionEnabled && telemetryStatus === 'online');
  const animatedNoData = useCountUp(summary.counts.NO_DATA, motionEnabled && telemetryStatus === 'online');
  const animatedExpired = useCountUp(summary.expiredCount, motionEnabled && telemetryStatus === 'online');
  const probability =
    selected && selected.has_prediction && selected.flood_probability !== null
      ? `${(selected.flood_probability * 100).toFixed(1)}%`
      : 'Unavailable';
  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setShortcutPressed(true);
        window.setTimeout(() => setShortcutPressed(false), 180);
        setSearchOverlayOpen(true);
        inputRef.current?.focus();
        inputRef.current?.select();
      } else if (event.key === 'Escape' && isFocused) {
        setIsFocused(false);
        inputRef.current?.blur();
      }
      if (event.key === 'Escape') setSearchOverlayOpen(false);
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, [isFocused]);

  const handleFindNearestCircle = () => {
    if (geoBusy) return;
    if (predictions.length === 0) {
      setGeoMessage('Connect to the live telemetry feed first to locate your nearest revenue circle.');
      return;
    }
    if (!navigator.geolocation) {
      setGeoMessage('Location lookup is not supported in this browser. Search by name instead.');
      return;
    }

    setGeoBusy(true);
    setGeoMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        if (latitude < 24.0 || latitude > 28.5 || longitude < 89.5 || longitude > 96.5) {
          setGeoBusy(false);
          setGeoMessage(copy.notices.outsideAssam);
          return;
        }

        let best: CanonicalMapPrediction | null = null;
        let bestDist = Infinity;
        const toRadians = (value: number) => (value * Math.PI) / 180;
        for (const item of predictions) {
          const [lon, lat] = item.coordinates;
          const earthRadiusKm = 6371;
          const dLat = toRadians(lat - latitude);
          const dLon = toRadians(lon - longitude);
          const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(latitude)) * Math.cos(toRadians(lat)) * Math.sin(dLon / 2) ** 2;
          const d = earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
          if (d < bestDist) {
            bestDist = d;
            best = item;
          }
        }

        setGeoBusy(false);
        if (best && bestDist <= 50) {
          onSelectRegion(best.region_id);
          setQuery(best.region_name);
          setGeoMessage(`Nearest circle: ${best.region_name}, ${best.district} (${bestDist.toFixed(1)} km away)`);
        } else {
          setGeoMessage(copy.notices.outsideAssam);
        }
      },
      () => {
        setGeoBusy(false);
        setGeoMessage('Could not access location permission. Type your circle or district name below.');
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    );
  };

  return (
    <>
      {searchOverlayOpen && (
        <div className="fg-search-overlay" role="presentation" onMouseDown={() => setSearchOverlayOpen(false)}>
          <div className="fg-search-overlay__panel" role="dialog" aria-modal="true" aria-labelledby="circle-search-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-4"><div><h2 id="circle-search-title" className="font-heading text-xl font-bold text-[var(--text-primary)]">{copy.notices.searchOverlayTitle}</h2><p className="mt-1 text-sm text-[var(--text-muted)]">{copy.notices.searchOverlayHint}</p></div><button type="button" onClick={() => setSearchOverlayOpen(false)} className="min-h-[40px] min-w-[40px] rounded-lg text-[var(--text-muted)]" aria-label="Close search"><X className="mx-auto h-5 w-5" /></button></div>
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-recessed)] px-3"><Search className="h-4 w-4 text-[var(--accent)]" /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search circle, district, or ID" className="min-h-[48px] flex-1 bg-transparent text-sm text-[var(--text-primary)] outline-none" /></div>
            <div className="mt-3 max-h-[min(52vh,420px)] overflow-auto">{matches.map((item) => <button key={item.region_id} type="button" onClick={() => { onSelectRegion(item.region_id); setQuery(item.region_name); setSearchOverlayOpen(false); }} className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left hover:bg-[var(--surface-elevated)]"><span><strong className="block text-sm text-[var(--text-primary)]">{item.region_name}</strong><span className="text-xs text-[var(--text-muted)]">{item.district} · {item.region_id}</span></span><span className="text-xs font-semibold text-[var(--accent)]">{item.has_prediction ? `${((item.flood_probability ?? 0) * 100).toFixed(1)}%` : 'No data'}</span></button>)}</div>
          </div>
        </div>
      )}
      {/* ── Band 1: Story-Led First Viewport ── */}
      <section className="fg-home-hero max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-7 sm:pt-10 lg:pt-12 pb-8 lg:pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Thesis & Direct Entry (Columns 1–5) */}
          <m.div
            className="lg:col-span-5 space-y-5"
            initial={motionEnabled ? { y: 18 } : false}
            animate={{ y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          >
            <div
              role="status"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
            >
              <span
                className={`w-2 h-2 rounded-full flex-shrink-0 ${
                  telemetryStatus === 'online'
                    ? 'bg-[var(--risk-low)]'
                    : telemetryStatus === 'loading'
                    ? 'bg-[var(--accent)] motion-safe:animate-pulse'
                    : 'bg-[var(--risk-moderate)]'
                }`}
                aria-hidden="true"
              />
              <span>
                {telemetryStatus === 'online'
                  ? `Live feed active: ${summary.predictedCount} of ${predictions.length} circles predicted`
                  : telemetryStatus === 'loading'
                  ? 'Connecting to Assam telemetry feed'
                  : 'Standby mode — backend feed offline'}
              </span>
            </div>

            <h1 className="font-heading text-4xl sm:text-5xl lg:text-[3.4rem] font-bold tracking-[-0.03em] text-[var(--text-primary)] leading-[1.04]" aria-label="Six-hour flood intelligence for Assam">
              {['Six-hour', 'flood', 'intelligence', 'for', 'Assam'].map((word, index) => (
                <m.span
                  key={word}
                  className="mr-[0.22em] inline-block"
                  initial={motionEnabled ? { y: 18 } : false}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.45, delay: motionEnabled ? 0.16 + index * 0.055 : 0, ease: [0.22, 1, 0.36, 1] }}
                >
                  {word}
                </m.span>
              ))}
            </h1>

            <p className="max-w-[44ch] text-base sm:text-[1.0625rem] leading-relaxed text-[var(--text-secondary)]">
              Check risk across {totalCircleCount || 'available'} Assam circles before water rises.
            </p>

            <div id="circle-lookup-band" className="relative rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-2 shadow-[var(--shadow-md)]">
              <label htmlFor="flood-risk-search-input" className="sr-only">Search revenue circle, district, or region ID</label>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="fg-search-shell relative flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-1">
                  <Search className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                  <input
                    id="flood-risk-search-input"
                    ref={inputRef}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => window.setTimeout(() => setIsFocused(false), 160)}
                    placeholder="Search circle, district, or ID"
                    className="min-h-[46px] min-w-0 flex-1 bg-transparent text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-faint)]"
                  />
                  {query && (
                    <button type="button" onClick={() => setQuery('')} className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer" aria-label="Clear search">
                      <X className="h-4 w-4" />
                    </button>
                  )}
                  <kbd className={`hidden rounded border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)] transition-transform sm:block ${shortcutPressed ? 'scale-95' : ''}`}>Ctrl K</kbd>
                </div>
                <button ref={locationMagnet.ref} onPointerMove={locationMagnet.onPointerMove} onPointerLeave={locationMagnet.onPointerLeave} type="button" onClick={handleFindNearestCircle} className="fg-interactive inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-bright)] cursor-pointer whitespace-nowrap">
                  <LocateFixed className={`h-4 w-4 ${geoBusy ? 'animate-spin' : ''}`} aria-hidden="true" />
                  <span>{geoBusy ? 'Locating…' : 'Use my location'}</span>
                </button>
              </div>
              {geoMessage && <p className="px-2 pt-2 text-xs font-medium text-[var(--accent)]" role="status">{geoMessage}</p>}
              {(query || isFocused) && matches.length > 0 && (
                <m.div initial={motionEnabled ? { opacity: 0, y: -4 } : false} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 30 }} className="absolute left-2 right-2 top-[calc(100%+8px)] z-40 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-1.5 shadow-2xl">
                  <div className="px-3 py-1.5 text-xs font-medium text-[var(--text-muted)]">Matching revenue circles</div>
                  {matches.map((item) => {
                    const itemRisk = getRiskLevelConfig(item.risk_level, item.has_prediction);
                    const ItemIcon = itemRisk.icon;
                    return (
                      <button key={item.region_id} type="button" onClick={() => { onSelectRegion(item.region_id); setQuery(item.region_name); }} className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-[var(--surface-elevated)] cursor-pointer">
                        <span className="min-w-0"><span className="block truncate text-sm font-semibold text-[var(--text-primary)]">{item.region_name}</span><span className="block text-xs text-[var(--text-muted)]">{item.district} · {item.region_id}</span></span>
                        <span className="flex shrink-0 items-center gap-2"><span className="font-mono text-xs font-semibold tabular-nums text-[var(--text-secondary)]">{item.has_prediction && item.flood_probability !== null ? `${(item.flood_probability * 100).toFixed(1)}%` : 'No data'}</span><span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${itemRisk.badgeBg}`}><ItemIcon className="h-3 w-3" aria-hidden="true" />{itemRisk.shortLabel}</span></span>
                      </button>
                    );
                  })}
                </m.div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                ref={mapMagnet.ref}
                onPointerMove={mapMagnet.onPointerMove}
                onPointerLeave={mapMagnet.onPointerLeave}
                type="button"
                onClick={onViewRiskMap}
                className="fg-interactive inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--surface-elevated)] px-5 py-3 text-sm font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <span>Explore risk map</span>
                <ArrowRight className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
              </button>
            </div>

            <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[var(--text-muted)]">
                <span>{totalCircleCount || '—'} Assam revenue circles</span>
                <span>{districtCount || '—'} monitored districts</span>
              <span>Backend-verified risk tiers</span>
            </div>
          </m.div>

          {/* Right Signature Visual Showcase (Columns 6–12) */}
          <m.div
            className="lg:col-span-7 space-y-4"
            initial={motionEnabled ? { y: 12 } : false}
            animate={{ y: 0 }}
            transition={{ duration: 0.8, delay: 0.18, ease: 'easeOut' }}
          >
            <Suspense fallback={<div className="assam-map__placeholder" role="status">{copy.notices.mapLoading}</div>}>
              <AssamMap
                predictions={predictions}
                dataState={dataState}
                selectedRegionId={selectedRegionId}
                onSelectRegion={(prediction) => {
                  if (prediction.region_id) onSelectRegion(prediction.region_id);
                }}
                onOpenPredictionRecord={onViewPredictions}
                compact
                height="clamp(320px, 34vw, 430px)"
              />
            </Suspense>

            {/* Clean Hairline-Divided Telemetry Strip (Zero Nested Cards) */}
            {telemetryStatus === 'online' ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface)] py-3">
                {(
                  [
                    ['Predicted', animatedPredicted, 'text-[var(--accent)]'],
                    ['Elevated', animatedElevated, 'text-[var(--risk-high)]'],
                    ['No data', animatedNoData, 'text-[var(--text-secondary)]'],
                    ['Expired', animatedExpired, 'text-violet-700 dark:text-violet-300'],
                  ] as const
                ).map(([label, count, colorClass]) => (
                  <div key={label} aria-label={`${label}: ${count}`} className="px-4 py-1 flex items-baseline justify-between sm:block">
                    <div className="text-xs font-medium text-[var(--text-muted)]">{label}</div>
                    <div aria-hidden="true" className={`font-heading text-2xl font-bold tabular-nums mt-0.5 ${colorClass}`}>
                      {count}
                    </div>
                  </div>
                ))}
              </div>
            ) : telemetryStatus === 'loading' ? (
              <div className="grid grid-cols-4 gap-3">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-14 rounded-2xl fg-shimmer" />
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
                <div className="text-xs text-[var(--text-secondary)]">
                  Live circle predictions pause when the backend API is offline. Emergency phone lines stay active 24/7.
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {onRetry && (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] border border-[var(--border)] px-3.5 text-xs font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Retry sync</span>
                    </button>
                  )}
                  <a
                    href="tel:1070"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--risk-critical)] hover:opacity-90 px-3.5 text-xs font-semibold text-[var(--text-inverse)] transition-colors"
                  >
                    <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Call 1070</span>
                  </a>
                </div>
              </div>
            )}
          </m.div>
        </div>
      </section>

      {/* ── Band 2: Effortless Circle Risk Lookup & Live Briefing ── */}
      <section
        id="circle-briefing-band"
        className="border-y border-[var(--border)] bg-[var(--surface-recessed)] py-10 sm:py-14"
        aria-labelledby="circle-briefing-heading"
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-xl">
              <h2
                id="circle-briefing-heading"
                className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]"
              >
                Circle briefing
              </h2>
              <p className="mt-1.5 text-sm sm:text-base text-[var(--text-secondary)]">
                {copy.notices.briefingPrompt}
              </p>
            </div>

            {summary.latestTimestamp && (
              <div className="text-xs text-[var(--text-muted)] tabular-nums">
                Updated {formatTime(summary.latestTimestamp)}
              </div>
            )}
          </div>

          <div className="hidden" aria-hidden="true">
          {/* Legacy search markup retained only to avoid changing selection behavior in this pass. */}
          <div className="relative max-w-3xl">
            <label htmlFor="legacy-flood-risk-search-input" className="sr-only">
              Search revenue circle, district, or region ID
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="fg-search-shell relative flex-1 flex items-center gap-3 rounded-xl px-4 py-1">
                <Search className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                <input
                  id="legacy-flood-risk-search-input"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => window.setTimeout(() => setIsFocused(false), 160)}
                  placeholder="Search circle or district, e.g. Dhemaji, Majuli, Silchar"
                  className="min-h-[46px] min-w-0 flex-1 bg-transparent text-sm sm:text-base text-[var(--text-primary)] outline-none placeholder:text-[var(--text-faint)]"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
                <kbd className="hidden rounded border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)] sm:block">
                  Ctrl K
                </kbd>
              </div>

              <button
                type="button"
                onClick={handleFindNearestCircle}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--surface-elevated)] px-5 text-sm font-semibold text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <LocateFixed
                  className={`w-4 h-4 text-[var(--accent)] ${geoBusy ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{geoBusy ? 'Locating…' : 'Use my location'}</span>
              </button>
            </div>

            {geoMessage && (
              <p className="mt-2 text-xs text-[var(--accent)] font-medium min-h-[1lh]" role="status">
                {geoMessage}
              </p>
            )}

            {(query || isFocused) && matches.length > 0 && (
              <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-1.5 shadow-xl">
                <div className="px-3 py-1.5 text-xs font-medium text-[var(--text-muted)]">
                  Matching revenue circles
                </div>
                {matches.map((item) => {
                  const itemRisk = getRiskLevelConfig(item.risk_level, item.has_prediction);
                  const ItemIcon = itemRisk.icon;
                  return (
                    <button
                      key={item.region_id}
                      type="button"
                      onClick={() => {
                        onSelectRegion(item.region_id);
                        setQuery(item.region_name);
                      }}
                      className="flex w-full min-h-[44px] items-center justify-between gap-3 rounded-xl px-3 py-2 text-left hover:bg-[var(--surface-elevated)] transition-colors cursor-pointer"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-[var(--text-primary)]">
                          {item.region_name}
                        </span>
                        <span className="block text-xs text-[var(--text-muted)]">
                          {item.district}
                        </span>
                      </span>
                      <span className="flex items-center gap-2.5 flex-shrink-0">
                        <span className="font-mono text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
                          {item.has_prediction && item.flood_probability !== null
                            ? `${(item.flood_probability * 100).toFixed(1)}%`
                            : 'No data'}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${itemRisk.badgeBg}`}
                        >
                          <ItemIcon className="w-3 h-3" aria-hidden="true" />
                          {itemRisk.shortLabel}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          </div>

          {/* Priority Quick-Picks when Online & Unselected */}
          {dataState === 'SUCCESS' && !selected && summary.watchlist.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-medium text-[var(--text-muted)] mr-1">
                Highest probability right now:
              </span>
              {summary.watchlist.map((item) => {
                const itemRisk = getRiskLevelConfig(item.risk_level, item.has_prediction);
                const ItemIcon = itemRisk.icon;
                return (
                  <button
                    key={item.region_id}
                    type="button"
                    onClick={() => {
                      onSelectRegion(item.region_id);
                      setQuery(item.region_name);
                    }}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    <span className="truncate max-w-[140px]">{item.region_name}</span>
                    <span
                      className={`inline-flex items-center gap-1 font-mono text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-md ${itemRisk.badgeBg}`}
                    >
                      <ItemIcon className="w-3 h-3" aria-hidden="true" />
                      {(item.flood_probability! * 100).toFixed(1)}%
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Selected Circle Risk Briefing */}
          {selected && risk && RiskIcon && (
            <div
              key={selected.region_id}
              className={`relative overflow-hidden rounded-2xl border ${risk.borderClass} ${risk.cardBg} p-5 sm:p-8 risk-card-enter`}
            >
              <RiskStatusAnimation variant={risk.animationVariant} />

              <div className="relative z-10">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                        <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                        {selected.district}
                      </span>
                      <span className="font-mono text-[11px]">{selected.region_id}</span>
                    </div>

                    <h3 className="mt-2 font-heading text-2xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] break-words">
                      {selected.region_name}
                    </h3>

                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold risk-badge-entrance ${risk.badgeBg}`}
                      >
                        <RiskIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{selected.has_prediction ? `${risk.shortLabel} risk` : 'No data'}</span>
                      </span>
                      <span className="text-sm text-[var(--text-secondary)]">
                        {selected.has_prediction
                          ? risk.statusLine
                          : selected.unavailable_reason || risk.statusLine}
                      </span>
                    </div>
                  </div>

                  <div className="lg:text-right flex-shrink-0">
                    <div className="text-xs font-medium text-[var(--text-muted)]">
                      Six-hour flood probability
                    </div>
                    <div
                      className={`mt-1 font-heading text-4xl sm:text-5xl font-bold tracking-tight tabular-nums ${risk.accentText}`}
                    >
                      {probability}
                    </div>
                  </div>
                </div>

                {selected.has_prediction && selected.flood_probability !== null && (
                  <div className="mt-6 pt-5 border-t border-[var(--border)]">
                    <RiskThresholdMeter
                      probability={selected.flood_probability}
                      riskLevel={selected.risk_level === 'NO_DATA' ? 'LOW' : selected.risk_level}
                    />
                  </div>
                )}

                <dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 pt-5 border-t border-[var(--border)]">
                  <div>
                    <dt className="text-xs font-medium text-[var(--text-muted)]">
                      {selected.has_prediction ? 'Generated' : 'Status'}
                    </dt>
                    <dd className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                      {selected.has_prediction ? formatTime(selected.timestamp) : 'Unavailable'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-[var(--text-muted)]">
                      {selected.has_prediction ? 'Valid until' : 'Reason'}
                    </dt>
                    <dd className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                      {selected.has_prediction
                        ? formatTime(selected.forecast_valid_until)
                        : selected.unavailable_reason || 'Awaiting observations'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-[var(--text-muted)] flex items-center gap-1">
                      <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                      Coordinates
                    </dt>
                    <dd className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                      {selected.coordinates[1].toFixed(4)}°N, {selected.coordinates[0].toFixed(4)}°E
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-[var(--text-muted)] flex items-center gap-1">
                      <Mountain className="w-3.5 h-3.5" aria-hidden="true" />
                      Elevation and model
                    </dt>
                    <dd className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                      {selected.elevation_m !== null && selected.elevation_m !== undefined
                        ? `${Number(selected.elevation_m).toFixed(1)} m`
                        : 'N/A'}
                      {selected.model_version ? `, ${selected.model_version}` : ''}
                    </dd>
                  </div>
                </dl>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={onViewRiskMap}
                    className="min-h-[44px] rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-bright)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] transition-colors cursor-pointer"
                  >
                    Inspect on risk map
                  </button>
                  <button
                    type="button"
                    onClick={onViewPredictions}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    <Clock3 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                    <span>Open full record</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
};
