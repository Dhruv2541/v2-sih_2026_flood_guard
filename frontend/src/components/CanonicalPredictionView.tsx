import React from 'react';
import {
  Activity,
  ArrowRight,
  Clock3,
  Compass,
  Database,
  Layers,
  MapPin,
  Mountain,
  ShieldCheck,
} from 'lucide-react';
import { CanonicalMapPrediction } from '../api/canonical';
import { getRiskLevelConfig } from '../lib/riskLevelConfig';
import { RiskThresholdMeter } from './RiskThresholdMeter';

interface CanonicalPredictionViewProps {
  prediction: CanonicalMapPrediction;
  locations: CanonicalMapPrediction[];
  onSelectLocation: (regionId: string) => void;
  onGoToMap: () => void;
}

const formatDate = (value?: string | null) => {
  if (!value) return 'Unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Unknown'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
};

export const CanonicalPredictionView: React.FC<CanonicalPredictionViewProps> = ({
  prediction,
  locations,
  onSelectLocation,
  onGoToMap,
}) => {
  const hasPrediction = prediction.has_prediction && prediction.flood_probability !== null;
  const risk = getRiskLevelConfig(prediction.risk_level, hasPrediction);
  const RiskIcon = risk.icon;
  const probability = hasPrediction
    ? `${((prediction.flood_probability ?? 0) * 100).toFixed(1)}%`
    : 'Unavailable';

  const districtPeers = locations
    .filter((item) => item.district === prediction.district)
    .sort((a, b) => (b.flood_probability ?? -1) - (a.flood_probability ?? -1));

  return (
    <div className="w-full max-w-[1536px] mx-auto px-3 sm:px-6 lg:px-8 py-7 sm:py-9 fg-page-enter">
      {/* Header + Circle Switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            <Activity className="h-4 w-4" aria-hidden="true" />
            <span>Persisted Circle Telemetry</span>
          </div>
          <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Prediction record
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--text-secondary)]">
            Authoritative persisted record from the backend prediction store. No probability or risk tier is altered in the browser.
          </p>
        </div>

        <label className="flex min-h-[44px] items-center gap-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-sm font-semibold text-[var(--text-primary)] shadow-xs">
          <span className="sr-only">Select revenue circle</span>
          <MapPin className="h-4 w-4 text-[var(--accent)] flex-shrink-0" aria-hidden="true" />
          <select
            value={prediction.region_id}
            onChange={(event) => onSelectLocation(event.target.value)}
            className="max-w-[16rem] bg-transparent outline-none cursor-pointer font-sans text-[var(--text-primary)]"
          >
            <option value={prediction.region_id}>{prediction.region_name}</option>
            {locations
              .filter((location) => location.region_id !== prediction.region_id)
              .map((location) => (
                <option key={location.region_id} value={location.region_id}>
                  {location.region_name} · {location.district}
                </option>
              ))}
          </select>
        </label>
      </div>

      {/* Primary Prediction Command Card */}
      <section className={`mt-6 rounded-3xl border ${risk.borderClass} ${risk.cardBg} ${risk.glowClass} p-5 sm:p-8`}>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="font-mono text-xs font-semibold text-[var(--text-muted)]">
              {prediction.district} · {prediction.region_id}
            </div>
            <h2 className="mt-2 font-heading text-3xl sm:text-4xl font-bold text-[var(--text-primary)] tracking-tight">
              {prediction.region_name}
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-bold uppercase tracking-wider ${risk.badgeBg}`}
              >
                <RiskIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{hasPrediction ? `${prediction.risk_level} RISK` : 'NO DATA'}</span>
              </span>
              <span className="text-xs sm:text-sm text-[var(--text-muted)]">
                {hasPrediction
                  ? risk.statusLine
                  : prediction.unavailable_reason || risk.statusLine}
              </span>
            </div>
          </div>

          <div className="lg:text-right">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Backend Flood Probability
            </div>
            <div className={`mt-1 font-heading text-4xl sm:text-5xl font-bold tracking-tight tabular-nums ${risk.accentText}`}>
              {probability}
            </div>
          </div>
        </div>

        {hasPrediction && prediction.flood_probability !== null && (
          <div className="mt-7 pt-5 border-t border-[var(--border)]">
            <RiskThresholdMeter
              probability={prediction.flood_probability}
              riskLevel={prediction.risk_level === 'NO_DATA' ? 'LOW' : prediction.risk_level}
            />
          </div>
        )}

        <dl className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-recessed)] p-3.5">
            <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {hasPrediction ? 'Generated At' : 'Prediction Status'}
            </dt>
            <dd className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
              {hasPrediction ? formatDate(prediction.timestamp) : 'Unavailable'}
            </dd>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-recessed)] p-3.5">
            <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {hasPrediction ? 'Valid Until' : 'Reason'}
            </dt>
            <dd className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
              {hasPrediction
                ? formatDate(prediction.forecast_valid_until)
                : prediction.unavailable_reason || 'Awaiting observations'}
            </dd>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-recessed)] p-3.5">
            <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1">
              <Compass className="w-3 h-3" aria-hidden="true" />
              Coordinates
            </dt>
            <dd className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
              {prediction.coordinates[1].toFixed(4)}°N, {prediction.coordinates[0].toFixed(4)}°E
            </dd>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-recessed)] p-3.5">
            <dt className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1">
              <Mountain className="w-3 h-3" aria-hidden="true" />
              Elevation &amp; Model
            </dt>
            <dd className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
              {prediction.elevation_m !== null && prediction.elevation_m !== undefined
                ? `${Number(prediction.elevation_m).toFixed(1)} m`
                : 'N/A'}{' '}
              · {prediction.model_version ?? 'No model run'}
            </dd>
          </div>
        </dl>
      </section>

      {/* Secondary Row: District Peer Circles + Canonical Contract Notes */}
      <div className="mt-6 grid gap-5 lg:grid-cols-12">
        <section className="fg-bento-card rounded-2xl p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
              <h3 className="font-heading font-bold text-base text-[var(--text-primary)]">
                {prediction.district} District Circles ({districtPeers.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={onGoToMap}
              className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer min-h-[36px]"
            >
              <span>View on Map</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-3 space-y-2 max-h-80 overflow-y-auto pr-1">
            {districtPeers.map((peer) => {
              const peerValid = peer.has_prediction && peer.flood_probability !== null;
              const peerRisk = getRiskLevelConfig(peer.risk_level, peerValid);
              const PeerIcon = peerRisk.icon;
              const isCurrent = peer.region_id === prediction.region_id;
              const pct = peerValid ? Math.max(2, Math.min(100, (peer.flood_probability ?? 0) * 100)) : 0;
              return (
                <button
                  key={peer.region_id}
                  type="button"
                  onClick={() => onSelectLocation(peer.region_id)}
                  className={`w-full rounded-xl px-3.5 py-2.5 text-left border transition-colors cursor-pointer space-y-2 ${
                    isCurrent
                      ? 'bg-[var(--accent-muted)] border-[var(--border-strong)]'
                      : 'bg-[var(--surface-recessed)] border-[var(--border)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {peer.region_name}
                      </div>
                      <div className="font-mono text-[11px] text-[var(--text-muted)]">
                        {peer.region_id}
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 flex-shrink-0">
                      <span className="font-mono text-xs font-bold tabular-nums text-[var(--text-primary)]">
                        {peerValid ? `${((peer.flood_probability ?? 0) * 100).toFixed(1)}%` : 'No data'}
                      </span>
                      <span className={`inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2 py-0.5 rounded-md ${peerRisk.badgeBg}`}>
                        <PeerIcon className="w-3 h-3" aria-hidden="true" />
                        {peerValid ? peer.risk_level : 'NO DATA'}
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[var(--surface)] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${peerRisk.barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <div className="lg:col-span-5 space-y-4">
          <div className="fg-bento-card rounded-2xl p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <Database className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <span>Canonical Backend Contract</span>
            </div>
            <p className="mt-2.5 text-sm leading-6 text-[var(--text-secondary)]">
              Risk level, flood probability, forecast horizon, and elevation metadata are retrieved directly from <code className="font-mono text-xs text-[var(--accent)]">/api/v1/predictions</code> and <code className="font-mono text-xs text-[var(--accent)]">/api/v1/regions</code>.
            </p>
          </div>

          <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-recessed)] p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <Clock3 className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <span>Hydrograph &amp; SHAP Attribution Pending</span>
            </div>
            <p className="mt-2.5 text-sm leading-6 text-[var(--text-secondary)]">
              The backend does not yet expose a persisted river-stage hydrograph or per-feature attribution payload for this circle, so no synthetic curves are plotted.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-muted)] px-1">
            <ShieldCheck className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
            <span>Backend risk classification is authoritative.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
