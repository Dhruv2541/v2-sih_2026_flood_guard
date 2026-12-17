import React from 'react';
import { Activity, Clock3, Database, MapPin, ShieldCheck } from 'lucide-react';
import { CanonicalMapPrediction } from '../api/canonical';
import { getRiskLevelConfig } from '../lib/riskLevelConfig';
import { CanonicalUnavailableView } from './CanonicalUnavailableView';

interface CanonicalPredictionViewProps {
  prediction: CanonicalMapPrediction;
  locations: CanonicalMapPrediction[];
  onSelectLocation: (regionId: string) => void;
  onGoToMap: () => void;
}

const formatDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unknown' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
};

export const CanonicalPredictionView: React.FC<CanonicalPredictionViewProps> = ({ prediction, locations, onSelectLocation, onGoToMap }) => {
  const risk = getRiskLevelConfig(prediction.risk_level);
  const probability = `${(prediction.flood_probability * 100).toFixed(1)}%`;

  return (
    <div className="w-full max-w-[1536px] mx-auto px-3 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-sky-600 dark:text-sky-400"><Activity className="h-4 w-4" />Persisted prediction record</div>
          <h1 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white sm:text-4xl">Prediction details</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-400">This page displays the latest record returned by the canonical backend. It does not generate or reinterpret the prediction in the browser.</p>
        </div>
        <label className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
          <span className="sr-only">Select region</span>
          <MapPin className="h-4 w-4 text-sky-600" />
          <select value={prediction.region_id} onChange={(event) => onSelectLocation(event.target.value)} className="max-w-[15rem] bg-transparent outline-none"><option value={prediction.region_id}>{prediction.region_name}</option>{locations.filter((location) => location.region_id !== prediction.region_id).map((location) => <option key={location.region_id} value={location.region_id}>{location.region_name} · {location.region_id}</option>)}</select>
        </label>
      </div>

      <section className={`mt-7 rounded-3xl border ${risk.borderClass} ${risk.cardBg} p-5 sm:p-8`}>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div><div className="text-sm font-semibold text-slate-500 dark:text-slate-400">{prediction.district} · {prediction.region_id}</div><h2 className="mt-2 font-heading text-3xl font-extrabold text-slate-950 dark:text-white">{prediction.region_name}</h2><div className={`mt-4 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wider ${risk.badgeBg}`}><span className="h-2 w-2 rounded-full bg-current" />{prediction.risk_level} risk</div></div>
          <div className="lg:text-right"><div className={`font-heading text-6xl font-extrabold tracking-tight ${risk.accentText}`}>{probability}</div><div className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">Backend flood probability</div></div>
        </div>
        <dl className="mt-8 grid gap-4 border-t border-slate-200/70 pt-5 dark:border-slate-800/80 sm:grid-cols-3">
          <div><dt className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Generated</dt><dd className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-200">{formatDate(prediction.timestamp)}</dd></div>
          <div><dt className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Forecast valid until</dt><dd className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-200">{formatDate(prediction.forecast_valid_until)}</dd></div>
          <div><dt className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Model version</dt><dd className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-200">{prediction.model_version}</dd></div>
        </dl>
      </section>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70"><div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white"><Database className="h-4 w-4 text-sky-600" />Data contract</div><p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">Risk level, probability, timestamps, and model version are read from persisted prediction records. The frontend applies presentation styling only.</p></div>
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-5 dark:border-slate-700 dark:bg-slate-900/40"><div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white"><Clock3 className="h-4 w-4 text-amber-600" />Hydrograph and explainability unavailable</div><p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">The backend currently does not expose a persisted water-level time series, feature-attribution payload, or forecast curve for this region. No synthetic chart is shown.</p></div>
      </div>

      <div className="mt-6"><CanonicalUnavailableView title="Additional telemetry is not connected yet." description="Rainfall breakdowns, water-level history, and explainability will appear here after the backend exposes those records through a verified API contract." onGoToMap={onGoToMap} /></div>
      <div className="mt-2 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-500"><ShieldCheck className="h-4 w-4" />Backend classification is authoritative.</div>
    </div>
  );
};
