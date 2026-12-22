import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock3,
  Compass,
  Headphones,
  Layers,
  LocateFixed,
  MapPin,
  Mountain,
  PhoneCall,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { CanonicalMapPrediction } from '../api/canonical';
import { getRiskLevelConfig } from '../lib/riskLevelConfig';
import { RiskStatusAnimation } from './RiskStatusAnimation';
import { RiskThresholdMeter } from './RiskThresholdMeter';
import { copy } from '../copy/en';
import { useDeviceCapability } from '../hooks/useDeviceCapability';
import { MapLoader } from './MapLoader';

const AssamMap = lazy(() => import('./AssamMap').then((mod) => ({ default: mod.AssamMap })));

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

type RiskTabId = 'ALL' | 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW';

interface RiskTabConfig {
  id: RiskTabId;
  label: string;
  icon: React.ElementType;
  title: [string, string, string];
  summary: string;
}

const RISK_TABS: RiskTabConfig[] = [
  {
    id: 'ALL',
    label: 'All circles',
    icon: Layers,
    title: ['Six-hour', 'flood watch', 'for Assam.'],
    summary: 'All monitored Assam revenue circles across Brahmaputra and Barak basins.',
  },
  {
    id: 'CRITICAL',
    label: 'Critical',
    icon: AlertOctagon,
    title: ['Immediate', 'danger zones', 'under watch.'],
    summary: 'Highest-priority circles where urgent preparedness and evacuation readiness matter.',
  },
  {
    id: 'HIGH',
    label: 'High',
    icon: AlertTriangle,
    title: ['Elevated', 'flood risk', 'this window.'],
    summary: 'Circles trending above baseline thresholds over the next six hours.',
  },
  {
    id: 'MODERATE',
    label: 'Moderate',
    icon: Activity,
    title: ['Changing', 'river levels', 'to monitor.'],
    summary: 'Circles experiencing shifting conditions. Keep essentials ready and check back.',
  },
  {
    id: 'LOW',
    label: 'Low',
    icon: CheckCircle2,
    title: ['Calm basin', 'conditions', 'right now.'],
    summary: 'Circles currently within normal bounds for the six-hour forecast window.',
  },
];

const RULER_X = [90, 91, 92, 93, 94, 95, 96];
const RULER_Y = [28, 27, 26, 25, 24];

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
  heroOpened?: boolean;
}

const formatTime = (value?: string | null) => {
  if (!value) return 'Unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
};

const RollingLine: React.FC<{ text: string; delay: number; motionEnabled: boolean }> = ({
  text,
  delay,
  motionEnabled,
}) => {
  if (!motionEnabled) {
    return <span className="inline-block whitespace-nowrap">{text}</span>;
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      <m.span key={text} className="inline-block whitespace-nowrap">
        {text.split('').map((char, index) => (
          <m.span
            key={`${char}-${index}`}
            initial={{ y: '110%' }}
            animate={{
              y: '0%',
              transition: { delay: delay + index * 0.022, duration: 0.44, ease: EASE_OUT },
            }}
            exit={{
              y: '-110%',
              transition: { delay: index * 0.012, duration: 0.22, ease: [0.55, 0, 1, 0.45] },
            }}
            className="inline-block"
          >
            {char === ' ' ? '\u00A0' : <span className="fg-letter">{char}</span>}
          </m.span>
        ))}
      </m.span>
    </AnimatePresence>
  );
};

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
  heroOpened = true,
}) => {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [searchOverlayOpen, setSearchOverlayOpen] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [geoBusy, setGeoBusy] = useState(false);
  const [shortcutPressed, setShortcutPressed] = useState(false);
  const [activeRiskTab, setActiveRiskTab] = useState<RiskTabId>('ALL');
  const [peekTab, setPeekTab] = useState<RiskTabId | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const lampFrameRef = useRef(0);
  const lampPosRef = useRef({ x: 24, y: 16 });

  const { tier, prefersReducedMotion, isPageVisible } = useDeviceCapability();
  const motionEnabled = !prefersReducedMotion && isPageVisible && tier !== 'low';
  const go = heroOpened || !motionEnabled;

  const selected = predictions.find((item) => item.region_id === selectedRegionId) ?? null;

  const summary = useMemo(() => {
    const counts = { CRITICAL: 0, HIGH: 0, MODERATE: 0, LOW: 0, NO_DATA: 0 };
    let latestTimestamp = '';
    let latestMs = 0;

    for (const item of predictions) {
      counts[item.risk_level] += 1;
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
      watchlist,
    };
  }, [predictions]);

  const displayedTabId = peekTab ?? activeRiskTab;
  const activeTabConfig = RISK_TABS.find((t) => t.id === activeRiskTab) ?? RISK_TABS[0];
  const boardPredictions = useMemo(() => {
    if (displayedTabId === 'ALL') return predictions;
    return predictions.filter((item) => item.risk_level === displayedTabId);
  }, [predictions, displayedTabId]);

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
  const probability =
    selected && selected.has_prediction && selected.flood_probability !== null
      ? `${(selected.flood_probability * 100).toFixed(1)}%`
      : 'Unavailable';

  const countForTab = (id: RiskTabId) => {
    if (id === 'ALL') return predictions.length;
    return summary.counts[id];
  };

  useEffect(() => () => cancelAnimationFrame(lampFrameRef.current), []);

  const moveLamp = (x: number, y: number) => {
    lampPosRef.current = { x, y };
    if (lampFrameRef.current) return;
    lampFrameRef.current = requestAnimationFrame(() => {
      lampFrameRef.current = 0;
      boardRef.current?.style.setProperty('--lx', String(lampPosRef.current.x));
      boardRef.current?.style.setProperty('--ly', String(lampPosRef.current.y));
    });
  };

  const handleBoardPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!motionEnabled || event.pointerType !== 'mouse') return;
    const rect = event.currentTarget.getBoundingClientRect();
    moveLamp(
      ((event.clientX - rect.left) / rect.width) * 100,
      ((event.clientY - rect.top) / rect.height) * 100,
    );
  };

  const handleBoardPointerLeave = () => {
    moveLamp(24, 16);
  };

  const handlePickerKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[event.key];
    if (!step) return;
    event.preventDefault();
    const currentIndex = RISK_TABS.findIndex((t) => t.id === activeRiskTab);
    const nextIndex = (currentIndex + step + RISK_TABS.length) % RISK_TABS.length;
    setActiveRiskTab(RISK_TABS[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  };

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
          const a =
            Math.sin(dLat / 2) ** 2 +
            Math.cos(toRadians(latitude)) * Math.cos(toRadians(lat)) * Math.sin(dLon / 2) ** 2;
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

  const reveal = (delay: number) =>
    motionEnabled
      ? {
          initial: { opacity: 0, y: 14 },
          animate: go ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 },
          transition: { delay, duration: 0.62, ease: EASE_OUT },
        }
      : { initial: false, animate: { opacity: 1, y: 0 } };

  const dockCount = boardPredictions.length;

  return (
    <>
      {searchOverlayOpen && (
        <div
          className="fg-search-overlay"
          role="presentation"
          onMouseDown={() => setSearchOverlayOpen(false)}
        >
          <div
            className="fg-search-overlay__panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="circle-search-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="circle-search-title"
                  className="font-heading text-xl font-bold text-[var(--text-primary)]"
                >
                  {copy.notices.searchOverlayTitle}
                </h2>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  {copy.notices.searchOverlayHint}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSearchOverlayOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Close search"
              >
                <X className="mx-auto h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-recessed)] px-3">
              <Search className="h-4 w-4 text-[var(--accent)]" />
              <input
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search circle, district, or ID"
                className="min-h-[48px] flex-1 bg-transparent text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
            <div className="mt-3 max-h-[min(52vh,420px)] overflow-auto">
              {matches.map((item) => (
                <button
                  key={item.region_id}
                  type="button"
                  onClick={() => {
                    onSelectRegion(item.region_id);
                    setQuery(item.region_name);
                    setSearchOverlayOpen(false);
                  }}
                  className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left hover:bg-[var(--surface-elevated)] cursor-pointer"
                >
                  <span>
                    <strong className="block text-sm text-[var(--text-primary)]">
                      {item.region_name}
                    </strong>
                    <span className="text-xs text-[var(--text-muted)]">
                      {item.district} · {item.region_id}
                    </span>
                  </span>
                  <span className="text-xs font-semibold text-[var(--accent)] font-mono tabular-nums">
                    {item.has_prediction
                      ? `${((item.flood_probability ?? 0) * 100).toFixed(1)}%`
                      : 'No data'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Band 1: HERO.txt-inspired Split Stage with CSS Beam Backdrop ── */}
      <section className="relative isolate overflow-x-clip">
        <div className="fg-beam-backdrop" aria-hidden="true">
          <div className="fg-beam-shaft" />
          <div className="fg-beam-vignette" />
        </div>

        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-8 sm:pt-11 lg:pt-12 pb-10 lg:pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.25fr)] gap-10 lg:gap-12 xl:gap-14 items-center">
            {/* Left Column: Eyebrow, Rolling 3-line Headline, Search & CTAs, Trust Row */}
            <div className="flex min-w-0 flex-col space-y-6">
              <m.div {...reveal(0.05)} className="space-y-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--text-muted)] flex items-center gap-3">
                  <span aria-hidden="true" className="h-px w-7 bg-[var(--accent)]" />
                  <span>
                    {telemetryStatus === 'online'
                      ? `Live · ${summary.predictedCount}/${predictions.length} circles predicted`
                      : telemetryStatus === 'loading'
                      ? 'Connecting to Assam telemetry'
                      : 'Standby · backend offline'}
                  </span>
                </p>

                <h1
                  className="fg-display-title font-heading text-[var(--text-primary)]"
                  aria-label={activeTabConfig.title.join(' ')}
                >
                  {activeTabConfig.title.map((line, index) => (
                    <span key={index} aria-hidden="true" className="fg-headline-mask block">
                      <m.span
                        initial={motionEnabled ? { y: '108%' } : false}
                        animate={{ y: go ? '0%' : '108%' }}
                        transition={{ delay: 0.14 + index * 0.1, duration: 0.72, ease: EASE_OUT }}
                        className={`block ${index === 2 ? 'text-[var(--accent)]' : ''}`}
                      >
                        <RollingLine
                          text={line}
                          delay={index * 0.06}
                          motionEnabled={motionEnabled}
                        />
                      </m.span>
                    </span>
                  ))}
                </h1>
              </m.div>

              <m.p
                {...reveal(0.32)}
                className="max-w-[44ch] text-base sm:text-[1.0625rem] leading-relaxed text-[var(--text-secondary)]"
              >
                {activeTabConfig.summary}
              </m.p>

              {/* Direct Search + Geolocation Bar */}
              <m.div
                {...reveal(0.4)}
                id="circle-lookup-band"
                className="relative max-w-xl rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-2 shadow-[var(--shadow-md)]"
              >
                <label htmlFor="flood-risk-search-input" className="sr-only">
                  Search revenue circle, district, or region ID
                </label>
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
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        aria-label="Clear search"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                    <kbd
                      className={`hidden rounded border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)] transition-transform sm:block ${
                        shortcutPressed ? 'scale-95' : ''
                      }`}
                    >
                      Ctrl K
                    </kbd>
                  </div>
                  <button
                    type="button"
                    onClick={handleFindNearestCircle}
                    className="fg-sheen inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--accent-bright)] cursor-pointer whitespace-nowrap"
                  >
                    <LocateFixed className={`h-4 w-4 ${geoBusy ? 'animate-spin' : ''}`} aria-hidden="true" />
                    <span>{geoBusy ? 'Locating…' : 'Use location'}</span>
                  </button>
                </div>

                {geoMessage && (
                  <p className="px-2 pt-2 text-xs font-medium text-[var(--accent)]" role="status">
                    {geoMessage}
                  </p>
                )}

                {(query || isFocused) && matches.length > 0 && (
                  <m.div
                    initial={motionEnabled ? { opacity: 0, y: -4 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    className="absolute left-2 right-2 top-[calc(100%+8px)] z-40 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-1.5 shadow-2xl"
                  >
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
                          className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-[var(--surface-elevated)] cursor-pointer"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-[var(--text-primary)]">
                              {item.region_name}
                            </span>
                            <span className="block text-xs text-[var(--text-muted)]">
                              {item.district} · {item.region_id}
                            </span>
                          </span>
                          <span className="flex shrink-0 items-center gap-2">
                            <span className="font-mono text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
                              {item.has_prediction && item.flood_probability !== null
                                ? `${(item.flood_probability * 100).toFixed(1)}%`
                                : 'No data'}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${itemRisk.badgeBg}`}
                            >
                              <ItemIcon className="h-3 w-3" aria-hidden="true" />
                              {itemRisk.shortLabel}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </m.div>
                )}
              </m.div>

              {/* Action Row matching HERO.txt button hierarchy */}
              <m.div {...reveal(0.48)} className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onViewRiskMap}
                  className="fg-sheen group inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-2xl bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-ink)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[var(--accent-bright)] cursor-pointer"
                >
                  <span>Explore risk map</span>
                  <ArrowRight
                    aria-hidden="true"
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('circle-briefing-band');
                    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-2xl border border-[var(--border-strong)] px-6 text-sm font-medium text-[var(--text-primary)] transition-colors duration-200 hover:bg-[var(--text-primary)] hover:text-[var(--text-inverse)] cursor-pointer"
                >
                  Circle briefing
                </button>
              </m.div>

              {/* Trust Row echoing HERO.txt */}
              <m.ul
                {...reveal(0.56)}
                className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-[var(--text-muted)]"
              >
                <li className="flex items-center gap-1.5">
                  <BadgeCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  <span>{totalCircleCount || 180} Assam revenue circles</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  <span>{districtCount || 35} districts backend verified</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Headphones className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  <span>SEOC 1070 helpline 24/7</span>
                </li>
              </m.ul>
            </div>

            {/* Right Column: Risk-Tier Picker + Ruler-Framed AssamMap Board + Live Status Dock */}
            <div className="flex w-full min-w-0 flex-col gap-3.5">
              {/* Risk-Tier Picker with spring layoutId pill */}
              <m.div
                {...reveal(0.24)}
                className="flex flex-col gap-2 2xl:flex-row 2xl:items-center 2xl:justify-between"
              >
                <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[var(--text-muted)] shrink-0">
                  Filter risk tier
                </p>
                <div
                  role="radiogroup"
                  aria-label="Filter Assam circles by risk tier"
                  onKeyDown={handlePickerKeyDown}
                  onPointerLeave={() => setPeekTab(null)}
                  className="fg-picker-rail flex items-center gap-1 overflow-x-auto scrollbar-none rounded-[14px] p-1"
                >
                  {RISK_TABS.map((tab, index) => {
                    const isActive = tab.id === activeRiskTab;
                    const Icon = tab.icon;
                    const tabCount = countForTab(tab.id);
                    return (
                      <button
                        key={tab.id}
                        ref={(el) => {
                          tabRefs.current[index] = el;
                        }}
                        type="button"
                        role="radio"
                        aria-checked={isActive}
                        tabIndex={isActive ? 0 : -1}
                        onClick={() => {
                          setActiveRiskTab(tab.id);
                          setPeekTab(null);
                        }}
                        onPointerEnter={(e) => {
                          if (e.pointerType === 'mouse') {
                            setPeekTab(tab.id === activeRiskTab ? null : tab.id);
                          }
                        }}
                        className={`relative flex h-10 flex-1 shrink-0 items-center justify-center gap-1.5 rounded-[10px] px-3 text-xs font-semibold whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                          isActive
                            ? 'text-[var(--accent-ink)]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {isActive && (
                          <m.span
                            layoutId="fg-risk-picker-pill"
                            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                            className="absolute inset-0 rounded-[10px] bg-[var(--accent)]"
                          />
                        )}
                        <Icon className="relative h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="relative">{tab.label}</span>
                        {telemetryStatus === 'online' && (
                          <span
                            className={`relative font-mono text-[10px] tabular-nums ${
                              isActive ? 'opacity-85' : 'text-[var(--text-faint)]'
                            }`}
                          >
                            {tabCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </m.div>

              {/* Cutting-Mat Ruler-Framed Map Board */}
              <m.div
                {...reveal(0.36)}
                className="fg-mat-frame rounded-[22px] p-2.5 pt-7 pl-7 sm:p-3 sm:pt-8 sm:pl-8"
              >
                {/* Longitude Ruler (Top) */}
                <div
                  aria-hidden="true"
                  className="fg-ruler-x absolute top-2.5 right-3 left-8 h-5 sm:left-[36px] flex justify-between"
                >
                  {RULER_X.map((deg) => (
                    <span key={deg} className="leading-none">
                      {deg}°E
                    </span>
                  ))}
                </div>

                {/* Latitude Ruler (Left) */}
                <div
                  aria-hidden="true"
                  className="fg-ruler-y absolute top-8 bottom-3 left-2 w-5 sm:top-[36px] flex flex-col justify-between items-start"
                >
                  {RULER_Y.map((deg) => (
                    <span key={deg} className="leading-none">
                      {deg}°
                    </span>
                  ))}
                </div>

                <div
                  ref={boardRef}
                  onPointerMove={handleBoardPointerMove}
                  onPointerLeave={handleBoardPointerLeave}
                  className="relative isolate overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--surface-recessed)]"
                >
                  <Suspense
                    fallback={
                      <MapLoader
                        compact
                        height="clamp(310px, 34vw, 420px)"
                        label={copy.notices.mapLoading}
                      />
                    }
                  >
                    <AssamMap
                      predictions={boardPredictions}
                      dataState={dataState}
                      selectedRegionId={selectedRegionId}
                      onSelectRegion={(prediction) => {
                        if (prediction.region_id) onSelectRegion(prediction.region_id);
                      }}
                      onOpenPredictionRecord={onViewPredictions}
                      compact
                      height="clamp(310px, 34vw, 420px)"
                    />
                  </Suspense>

                  {/* Pointer-tracked subtle lamp glow */}
                  <div
                    aria-hidden="true"
                    className="fg-board-lamp pointer-events-none absolute inset-0 z-10"
                  />

                  {/* Light sweep across the board whenever the risk tier changes */}
                  {motionEnabled && (
                    <AnimatePresence initial={false}>
                      <m.div
                        key={activeRiskTab}
                        aria-hidden="true"
                        initial={{ x: '-65%', opacity: 0.85 }}
                        animate={{ x: '165%', opacity: 0 }}
                        transition={{ duration: 0.95, ease: EASE_OUT }}
                        className="fg-board-sweep pointer-events-none absolute inset-y-0 left-0 z-20 w-1/2"
                      />
                    </AnimatePresence>
                  )}

                  {/* Preview chip when hovering another risk tier */}
                  <AnimatePresence>
                    {peekTab && (
                      <m.p
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.18, ease: EASE_OUT }}
                        className="pointer-events-none absolute top-3 right-3 z-30 rounded-full bg-[var(--text-primary)] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-inverse)]"
                      >
                        Preview · {RISK_TABS.find((t) => t.id === peekTab)?.label} · {boardPredictions.length} circles
                      </m.p>
                    )}
                  </AnimatePresence>
                </div>
              </m.div>

              {/* Live Status Dock echoing HERO.txt's KitDock */}
              <m.div
                {...reveal(0.46)}
                className="fg-status-dock flex flex-col gap-3 rounded-[20px] p-3 sm:flex-row sm:items-center sm:justify-between sm:pl-5"
              >
                {telemetryStatus === 'online' ? (
                  <>
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent)]">
                        Active selection
                      </p>
                      <p className="mt-0.5 flex items-center text-sm font-semibold text-[var(--text-primary)] truncate">
                        <span className="relative inline-flex h-[1.3em] overflow-hidden tabular-nums font-mono mr-1.5">
                          <AnimatePresence mode="popLayout" initial={false}>
                            <m.span
                              key={dockCount}
                              initial={motionEnabled ? { y: '100%' } : false}
                              animate={{ y: '0%' }}
                              exit={{ y: '-100%' }}
                              transition={{ duration: 0.28, ease: EASE_OUT }}
                              className="block"
                            >
                              {dockCount}
                            </m.span>
                          </AnimatePresence>
                        </span>
                        <span className="truncate">
                          {dockCount === 1 ? 'circle' : 'circles'} ·{' '}
                          <span className="font-normal text-[var(--text-secondary)]">
                            {selected ? `${selected.region_name} (${probability})` : activeTabConfig.label}
                          </span>
                        </span>
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {activeRiskTab !== 'ALL' && (
                        <button
                          type="button"
                          onClick={() => setActiveRiskTab('ALL')}
                          aria-label="Reset risk tier filter"
                          className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] transition-colors"
                        >
                          <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={selected ? onViewPredictions : onViewRiskMap}
                        className="fg-sheen group inline-flex h-10 flex-1 sm:flex-none cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-bright)] px-4 text-xs font-semibold text-[var(--accent-ink)] transition-colors whitespace-nowrap"
                      >
                        <span>{selected ? 'Open record' : 'Full map'}</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </>
                ) : telemetryStatus === 'loading' ? (
                  <div className="h-10 w-full rounded-xl fg-shimmer" />
                ) : (
                  <div className="flex w-full flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[var(--text-secondary)]">
                      Live predictions paused while backend is offline. Emergency lines remain 24/7.
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      {onRetry && (
                        <button
                          type="button"
                          onClick={onRetry}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Retry</span>
                        </button>
                      )}
                      <a
                        href="tel:1070"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--risk-critical)] px-3 text-xs font-semibold text-[var(--text-inverse)] hover:opacity-90"
                      >
                        <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Call 1070</span>
                      </a>
                    </div>
                  </div>
                )}
              </m.div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Band 2: Circle Risk Briefing & Watchlist ── */}
      <section
        id="circle-briefing-band"
        className="border-y border-[var(--border)] bg-[var(--surface-recessed)] py-10 sm:py-14"
        aria-labelledby="circle-briefing-heading"
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-xl">
              <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[var(--accent)] mb-2">
                Live circle telemetry
              </p>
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
              <div className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                Updated {formatTime(summary.latestTimestamp)}
              </div>
            )}
          </div>

          {/* Priority Quick-Picks when Online & Unselected */}
          {dataState === 'SUCCESS' && !selected && summary.watchlist.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)] mr-1">
                Highest probability:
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
                    <div className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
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
                    className="fg-sheen min-h-[44px] rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-bright)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] transition-colors cursor-pointer"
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
