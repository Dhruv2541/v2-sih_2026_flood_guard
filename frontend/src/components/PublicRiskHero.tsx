import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Clock3, MapPin, Search, ShieldCheck, X } from 'lucide-react';
import { CanonicalMapPrediction } from '../api/canonical';
import { getRiskLevelConfig } from '../lib/riskLevelConfig';

interface PublicRiskHeroProps {
  predictions: CanonicalMapPrediction[];
  selectedRegionId: string | null;
  onSelectRegion: (regionId: string) => void;
  onViewRiskMap: () => void;
  onViewPredictions: () => void;
  dataState: 'LOADING' | 'SUCCESS' | 'EMPTY' | 'ERROR' | 'BACKEND_UNAVAILABLE';
}

const formatTime = (value: string) => {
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
  dataState,
}) => {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const selected = predictions.find((item) => item.region_id === selectedRegionId) ?? null;
  const matches = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return predictions.slice(0, 8);
    return predictions
      .filter((item) => `${item.region_name} ${item.district} ${item.region_id}`.toLowerCase().includes(normalized))
      .slice(0, 8);
  }, [predictions, query]);

  const risk = selected ? getRiskLevelConfig(selected.risk_level) : null;
  const probability = selected ? `${(selected.flood_probability * 100).toFixed(1)}%` : '—';

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, []);

  return (
    <section className="max-w-[1536px] mx-auto px-3 sm:px-6 lg:px-8 pt-8 pb-2">
      <div className="max-w-3xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-sky-200/80 dark:border-sky-900/70 bg-sky-50/80 dark:bg-sky-950/40 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-sky-700 dark:text-sky-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          Public regional flood intelligence
        </div>
        <h1 className="mt-4 max-w-3xl font-heading text-4xl font-extrabold tracking-tight text-[#0b1c30] dark:text-white sm:text-6xl">
          Check flood risk for your Assam circle.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600 dark:text-slate-400 sm:text-lg">
          Search a monitored region to see the latest persisted backend prediction, its freshness, and the model version behind it.
        </p>
      </div>

      <div className="relative mt-7 max-w-3xl">
        <label htmlFor="flood-risk-search-input" className="sr-only">Search region, circle, or district</label>
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2 shadow-sm ring-1 ring-black/[0.02] dark:border-slate-800 dark:bg-slate-900/80 dark:ring-white/[0.03]">
          <Search className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
          <input
            id="flood-risk-search-input"
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => window.setTimeout(() => setIsFocused(false), 150)}
            placeholder="Search circle, district, or region ID"
            className="min-h-11 min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
          />
          {query && <button type="button" onClick={() => setQuery('')} className="rounded-md p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white" aria-label="Clear search"><X className="h-4 w-4" /></button>}
          <kbd className="hidden rounded-md border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-400 sm:block dark:border-slate-700">Ctrl K</kbd>
        </div>
        {(query || isFocused) && matches.length > 0 && (
          <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-20 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            {matches.map((item) => (
              <button key={item.region_id} type="button" onClick={() => { onSelectRegion(item.region_id); setQuery(item.region_name); }} className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800">
                <span className="min-w-0"><span className="block truncate text-sm font-bold text-slate-900 dark:text-white">{item.region_name}</span><span className="block text-xs text-slate-500 dark:text-slate-400">{item.district} · {item.region_id}</span></span>
                <span className="ml-3 text-xs font-bold text-slate-500 dark:text-slate-400">{item.risk_level}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {dataState === 'LOADING' && <div className="mt-5 rounded-2xl border border-slate-200 bg-white/70 p-5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">Loading the latest regional predictions…</div>}
      {dataState !== 'LOADING' && !selected && <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white/50 p-6 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400">Select a result to view its persisted risk record. Values are not estimated in the browser.</div>}

      {selected && risk && (
        <div className={`mt-5 max-w-4xl rounded-3xl border ${risk.borderClass} ${risk.cardBg} p-5 sm:p-7`}>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-400"><MapPin className="h-4 w-4 text-sky-500" />{selected.district} · {selected.region_id}</div>
              <h2 className="mt-2 truncate font-heading text-2xl font-extrabold text-slate-950 dark:text-white sm:text-3xl">{selected.region_name}</h2>
              <div className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wider ${risk.badgeBg}`}><span className="h-2 w-2 rounded-full bg-current" />{selected.risk_level} risk</div>
            </div>
            <div className="sm:text-right"><div className={`font-heading text-5xl font-extrabold ${risk.accentText}`}>{probability}</div><div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Flood probability</div></div>
          </div>
          <div className="mt-6 grid gap-3 border-t border-slate-200/70 pt-4 text-xs text-slate-600 dark:border-slate-800/80 dark:text-slate-400 sm:grid-cols-3">
            <div><span className="block font-bold uppercase tracking-wider">Updated</span><span className="mt-1 block text-slate-900 dark:text-slate-200">{formatTime(selected.timestamp)}</span></div>
            <div><span className="block font-bold uppercase tracking-wider">Valid until</span><span className="mt-1 block text-slate-900 dark:text-slate-200">{formatTime(selected.forecast_valid_until)}</span></div>
            <div><span className="block font-bold uppercase tracking-wider">Model</span><span className="mt-1 block text-slate-900 dark:text-slate-200">{selected.model_version}</span></div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2"><button type="button" onClick={onViewRiskMap} className="min-h-11 rounded-xl bg-sky-700 px-4 py-2 text-sm font-bold text-white hover:bg-sky-600">View on risk map</button><button type="button" onClick={onViewPredictions} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"><Clock3 className="h-4 w-4" />Open prediction record</button></div>
        </div>
      )}
    </section>
  );
};
