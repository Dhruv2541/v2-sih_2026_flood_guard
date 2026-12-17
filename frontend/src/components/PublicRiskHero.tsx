import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Clock3,
  Compass,
  LocateFixed,
  MapPin,
  Mountain,
  PhoneCall,
  Radio,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { CanonicalMapPrediction } from '../api/canonical';
import { getRiskLevelConfig } from '../lib/riskLevelConfig';
import { RiskStatusAnimation } from './RiskStatusAnimation';
import { RiskThresholdMeter } from './RiskThresholdMeter';
import { AssamBasinTerrain } from './AssamBasinTerrain';

interface PublicRiskHeroProps {
  predictions: CanonicalMapPrediction[];
  selectedRegionId: string | null;
  onSelectRegion: (regionId: string) => void;
  onViewRiskMap: () => void;
  onViewPredictions: () => void;
  onRetry?: () => void;
  dataState: 'LOADING' | 'SUCCESS' | 'EMPTY' | 'ERROR' | 'BACKEND_UNAVAILABLE';
}

const formatTime = (value?: string | null) => {
  if (!value) return 'Unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
};

export const PublicRiskHero: React.FC<PublicRiskHeroProps> = ({
  predictions,
  selectedRegionId,
  onSelectRegion,
  onViewRiskMap,
  onViewPredictions,
  onRetry,
  dataState,
}) => {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [geoBusy, setGeoBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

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
      .slice(0, 4);

    return {
      counts,
      predictedCount: predictions.length - counts.NO_DATA,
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
  const probability =
    selected && selected.has_prediction && selected.flood_probability !== null
      ? `${(selected.flood_probability * 100).toFixed(1)}%`
      : 'No Data';
  const isOffline = dataState === 'BACKEND_UNAVAILABLE' || dataState === 'ERROR';
  const telemetryStatus =
    dataState === 'LOADING' ? 'loading' : isOffline || dataState === 'EMPTY' ? 'offline' : 'online';

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      } else if (event.key === 'Escape' && isFocused) {
        setIsFocused(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, [isFocused]);

  const handleFindNearestCircle = () => {
    if (geoBusy) return;
    if (predictions.length === 0) {
      setGeoMessage('Connect the backend telemetry feed first to match your nearest revenue circle.');
      return;
    }
    if (!navigator.geolocation) {
      setGeoMessage('Geolocation is not supported in this browser.');
      return;
    }

    setGeoBusy(true);
    setGeoMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        if (latitude < 24.0 || latitude > 28.5 || longitude < 89.5 || longitude > 96.5) {
          setGeoBusy(false);
          setGeoMessage('Detected coordinates are outside Assam monitoring bounds.');
          return;
        }

        let best: CanonicalMapPrediction | null = null;
        let bestDist = Infinity;
        for (const item of predictions) {
          const [lon, lat] = item.coordinates;
          const d = Math.hypot(lat - latitude, lon - longitude);
          if (d < bestDist) {
            bestDist = d;
            best = item;
          }
        }

        setGeoBusy(false);
        if (best) {
          onSelectRegion(best.region_id);
          setQuery(best.region_name);
          setGeoMessage(`Matched nearest circle: ${best.region_name} (${best.district})`);
        }
      },
      () => {
        setGeoBusy(false);
        setGeoMessage('Unable to read location permission. Search by circle or district name.');
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    );
  };

  return (
    <section className="max-w-[1536px] mx-auto px-3 sm:px-6 lg:px-8 pt-5 sm:pt-8 pb-2">
      {/* Asymmetric Product-Operational Hero */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 lg:gap-8 items-center">
        {/* Left Statement & Direct Risk Lookup */}
        <div className="xl:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 shadow-xs font-mono text-[11px] font-semibold text-[var(--text-secondary)]">
            <span
              className={`w-2 h-2 rounded-full ${
                telemetryStatus === 'online'
                  ? 'bg-teal-500'
                  : telemetryStatus === 'loading'
                  ? 'bg-sky-500 animate-pulse'
                  : 'bg-amber-500'
              }`}
              aria-hidden="true"
            />
            <span>
              {telemetryStatus === 'online'
                ? `Live Basin Sync · ${summary.predictedCount}/${predictions.length} Predicted`
                : telemetryStatus === 'loading'
                ? 'Syncing Assam Hydro-Telemetry'
                : 'Telemetry Feed Standby · ~6h Horizon'}
            </span>
          </div>

          <h1 className="mt-4 font-heading text-3xl sm:text-5xl lg:text-[3.25rem] font-bold tracking-[-0.025em] text-[var(--text-primary)] leading-[1.05]">
            Flood intelligence for Assam&apos;s river basins.
          </h1>

          <p className="mt-3.5 max-w-xl text-sm sm:text-base leading-relaxed text-[var(--text-secondary)]">
            AI-assisted ~6-hour rainfall and flood probability intelligence across 180 revenue circles and 35 districts in the Brahmaputra and Barak valleys.
          </p>

          {/* Primary & Secondary CTAs */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => inputRef.current?.focus()}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0b1727] dark:bg-sky-600 hover:bg-[#152944] dark:hover:bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors shadow-xs cursor-pointer"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>Check My Risk</span>
            </button>
            <button
              type="button"
              onClick={onViewRiskMap}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--surface-elevated)] px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <span>Explore Risk Map</span>
              <ArrowRight className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
            </button>
          </div>

          {/* Command Circle Search + Nearest Circle Locator */}
          <div className="relative mt-5 max-w-xl">
            <label htmlFor="flood-risk-search-input" className="sr-only">
              Search circle, district, or region ID
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="fg-search-shell relative flex-1 flex items-center gap-2.5 rounded-xl px-3.5 py-1">
                <Search className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                <input
                  id="flood-risk-search-input"
                  ref={inputRef}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => window.setTimeout(() => setIsFocused(false), 160)}
                  placeholder="Search circle or district (e.g. Dhemaji, Majuli)"
                  className="min-h-[44px] min-w-0 flex-1 bg-transparent text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-faint)]"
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
                <kbd className="hidden rounded border border-[var(--border)] bg-[var(--surface-elevated)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-muted)] sm:block">
                  Ctrl K
                </kbd>
              </div>

              <button
                type="button"
                onClick={handleFindNearestCircle}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-elevated)] hover:border-[var(--border-strong)] px-4 text-xs sm:text-sm font-semibold text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <LocateFixed
                  className={`w-4 h-4 text-[var(--accent)] ${geoBusy ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{geoBusy ? 'Locating…' : 'Nearest Circle'}</span>
              </button>
            </div>

            {geoMessage && (
              <p className="mt-2 font-mono text-xs text-[var(--accent)]" role="status">
                {geoMessage}
              </p>
            )}

            {(query || isFocused) && matches.length > 0 && (
              <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-1.5 shadow-2xl">
                <div className="px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Matching Monitored Circles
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
                        <span className="block font-mono text-[11px] text-[var(--text-muted)]">
                          {item.district} · {item.region_id}
                        </span>
                      </span>
                      <span className="flex items-center gap-2.5 flex-shrink-0">
                        <span className="font-mono text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
                          {item.has_prediction && item.flood_probability !== null
                            ? `${(item.flood_probability * 100).toFixed(1)}%`
                            : 'No data'}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2 py-0.5 rounded-md ${itemRisk.badgeBg}`}
                        >
                          <ItemIcon className="w-3 h-3" aria-hidden="true" />
                          {item.has_prediction ? item.risk_level : 'NO DATA'}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Hybrid 3D Topographic Basin Relief & Live Telemetry Readout */}
        <div className="xl:col-span-6">
          <div className="fg-bento-card rounded-3xl p-4 sm:p-5 relative overflow-hidden">
            <div className="flex items-center justify-between gap-3 pb-3">
              <div className="flex items-center gap-2 min-w-0">
                <Radio
                  className={`w-4 h-4 flex-shrink-0 ${
                    telemetryStatus === 'online'
                      ? 'text-teal-600 dark:text-teal-400'
                      : telemetryStatus === 'loading'
                      ? 'text-sky-600 dark:text-sky-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                  aria-hidden="true"
                />
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)] truncate">
                  {telemetryStatus === 'online'
                    ? 'Basin Elevation & Node Field'
                    : telemetryStatus === 'loading'
                    ? 'Synchronizing Basin Telemetry'
                    : 'Basin Relief · Feed Standby'}
                </span>
              </div>
              {summary.modelVersion && (
                <span className="px-2 py-0.5 rounded-md bg-[var(--surface-elevated)] text-[var(--accent)] border border-[var(--border)] font-mono text-[10px] font-semibold flex-shrink-0">
                  {summary.modelVersion}
                </span>
              )}
            </div>

            <AssamBasinTerrain
              predictions={predictions}
              selectedRegionId={selectedRegionId}
              onSelectRegion={onSelectRegion}
            />

            {telemetryStatus === 'online' ? (
              <div className="mt-3.5 space-y-2.5">
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      ['CRITICAL', summary.counts.CRITICAL, 'text-red-700 dark:text-red-400 border-red-300/70 dark:border-red-500/30 bg-red-50/70 dark:bg-red-950/25'],
                      ['HIGH', summary.counts.HIGH, 'text-orange-700 dark:text-orange-400 border-orange-300/70 dark:border-orange-500/30 bg-orange-50/70 dark:bg-orange-950/25'],
                      ['MODERATE', summary.counts.MODERATE, 'text-amber-800 dark:text-amber-400 border-amber-300/70 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/25'],
                      ['LOW', summary.counts.LOW, 'text-teal-800 dark:text-teal-400 border-teal-300/70 dark:border-teal-500/30 bg-teal-50/70 dark:bg-teal-950/25'],
                    ] as const
                  ).map(([label, count, style]) => (
                    <div key={label} className={`rounded-xl border px-2 py-2 text-center ${style}`}>
                      <div className="font-heading text-lg sm:text-xl font-bold tabular-nums leading-none">
                        {count}
                      </div>
                      <div className="mt-1 font-mono text-[9px] font-bold tracking-wider uppercase">
                        {label}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[var(--text-muted)] px-0.5">
                  <span className="truncate">
                    {summary.latestTimestamp ? `Synced: ${formatTime(summary.latestTimestamp)}` : 'No persisted predictions yet'}
                  </span>
                  <span className="flex-shrink-0">
                    {summary.predictedCount}/{predictions.length} predicted
                    {summary.counts.NO_DATA > 0 ? ` · ${summary.counts.NO_DATA} no data` : ''}
                  </span>
                </div>
              </div>
            ) : telemetryStatus === 'loading' ? (
              <div className="mt-3.5 space-y-2">
                <div className="grid grid-cols-4 gap-2">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-12 rounded-xl fg-shimmer" />
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-3.5 space-y-3">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-recessed)] px-2.5 py-2">
                    <div className="font-heading text-base font-bold text-[var(--text-primary)] tabular-nums">
                      180
                    </div>
                    <div className="font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
                      Circles
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-recessed)] px-2.5 py-2">
                    <div className="font-heading text-base font-bold text-[var(--text-primary)] tabular-nums">
                      35
                    </div>
                    <div className="font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
                      Districts
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-recessed)] px-2.5 py-2">
                    <div className="font-heading text-base font-bold text-[var(--accent)] tabular-nums">
                      ~6h
                    </div>
                    <div className="font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
                      Horizon
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {onRetry && (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="flex-1 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0b1727] dark:bg-sky-600 hover:bg-[#152944] dark:hover:bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Retry Telemetry Sync</span>
                    </button>
                  )}
                  <a
                    href="tel:1070"
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-red-300/80 dark:border-red-500/35 bg-red-50/80 dark:bg-red-950/30 px-3.5 py-2 font-mono text-xs font-bold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/50 transition-colors"
                  >
                    <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>SEOC 1070</span>
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Priority Watchlist Strip when Live Data is Available & No Circle Selected */}
      {dataState === 'SUCCESS' && !selected && (
        <div className="mt-6 fg-bento-card rounded-2xl p-4 sm:p-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--accent-muted)] border border-[var(--border-strong)] text-[var(--accent)] flex items-center justify-center flex-shrink-0">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-heading text-base sm:text-lg font-bold text-[var(--text-primary)]">
                  Priority Circle Watchlist
                </h2>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5">
                  Select any plotted basin node, search above, or inspect the highest-probability circles:
                </p>
              </div>
            </div>

            {summary.watchlist.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {summary.watchlist.map((item) => {
                  const itemRisk = getRiskLevelConfig(item.risk_level);
                  const ItemIcon = itemRisk.icon;
                  return (
                    <button
                      key={item.region_id}
                      type="button"
                      onClick={() => {
                        onSelectRegion(item.region_id);
                        setQuery(item.region_name);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-recessed)] hover:border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
                    >
                      <span className="truncate max-w-[140px]">{item.region_name}</span>
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded ${itemRisk.badgeBg}`}
                      >
                        <ItemIcon className="w-3 h-3" aria-hidden="true" />
                        {(item.flood_probability * 100).toFixed(1)}%
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Selected Circle Command Briefing */}
      {selected && risk && RiskIcon && (
        <div
          key={selected.region_id}
          className={`relative overflow-hidden mt-6 rounded-3xl border ${risk.borderClass} ${risk.cardBg} ${risk.glowClass} p-5 sm:p-7 risk-card-enter`}
        >
          <RiskStatusAnimation variant={risk.animationVariant} />

          <div className="relative z-10">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                    <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                    {selected.district}
                  </span>
                  <span>·</span>
                  <span>ID {selected.region_id}</span>
                </div>

                <h2 className="mt-2 font-heading text-2xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] break-words">
                  {selected.region_name}
                </h2>

                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-bold uppercase tracking-wider risk-badge-entrance ${risk.badgeBg}`}
                  >
                    <RiskIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{selected.has_prediction ? `${selected.risk_level} RISK` : 'NO DATA'}</span>
                  </span>
                  <span className="text-xs sm:text-sm text-[var(--text-muted)]">
                    {selected.has_prediction
                      ? risk.statusLine
                      : selected.unavailable_reason || risk.statusLine}
                  </span>
                </div>
              </div>

              <div className="lg:text-right flex-shrink-0">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  ~6h Flood Probability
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
                  riskLevel={
                    selected.risk_level === 'NO_DATA' ? 'LOW' : selected.risk_level
                  }
                />
              </div>
            )}

            <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-recessed)] px-3.5 py-2.5">
                <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {selected.has_prediction ? 'Generated' : 'Prediction Status'}
                </dt>
                <dd className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                  {selected.has_prediction ? formatTime(selected.timestamp) : 'Unavailable'}
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-recessed)] px-3.5 py-2.5">
                <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {selected.has_prediction ? 'Forecast Valid Until' : 'Reason'}
                </dt>
                <dd className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                  {selected.has_prediction
                    ? formatTime(selected.forecast_valid_until)
                    : selected.unavailable_reason || 'Awaiting observations'}
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-recessed)] px-3.5 py-2.5">
                <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1">
                  <Compass className="w-3 h-3" aria-hidden="true" />
                  Coordinates
                </dt>
                <dd className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                  {selected.coordinates[1].toFixed(4)}°N, {selected.coordinates[0].toFixed(4)}°E
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-recessed)] px-3.5 py-2.5">
                <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1">
                  <Mountain className="w-3 h-3" aria-hidden="true" />
                  Elevation &amp; Model
                </dt>
                <dd className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                  {selected.elevation_m !== null && selected.elevation_m !== undefined
                    ? `${Number(selected.elevation_m).toFixed(1)} m`
                    : 'N/A'}{' '}
                  · {selected.model_version ?? 'No model run'}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onViewRiskMap}
                className="min-h-[44px] rounded-xl bg-[#0b1727] dark:bg-sky-600 hover:bg-[#152944] dark:hover:bg-sky-500 px-4 py-2 text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                Inspect on Risk Map
              </button>
              <button
                type="button"
                onClick={onViewPredictions}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <Clock3 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <span>Open Prediction Record</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
