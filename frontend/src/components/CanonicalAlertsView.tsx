import React from 'react';
import {
  ArrowRight,
  Bell,
  Map,
  MapPin,
  MessageSquareText,
  PhoneCall,
  Radio,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import { CanonicalMapPrediction } from '../api/canonical';
import { getRiskLevelConfig } from '../lib/riskLevelConfig';

interface CanonicalAlertsViewProps {
  predictions: CanonicalMapPrediction[];
  dataState: 'LOADING' | 'SUCCESS' | 'EMPTY' | 'ERROR' | 'BACKEND_UNAVAILABLE';
  onSelectRegion: (regionId: string) => void;
  onGoToMap: () => void;
  onGoToPredictions: () => void;
}

/**
 * Operational Alerts Workspace:
 * - Never fabricates official ASDMA bulletins or SMS dispatches.
 * - Surfaces live backend-confirmed HIGH / CRITICAL model circles transparently.
 * - Provides clean architectural slots for future SMS subscription, district monitoring,
 *   and severity threshold preferences without implementing fake auth/SMS.
 */
export const CanonicalAlertsView: React.FC<CanonicalAlertsViewProps> = ({
  predictions,
  dataState,
  onSelectRegion,
  onGoToMap,
  onGoToPredictions,
}) => {
  const elevatedCircles = predictions
    .filter(
      (item) =>
        item.has_prediction &&
        (item.risk_level === 'CRITICAL' || item.risk_level === 'HIGH'),
    )
    .sort((a, b) => (b.flood_probability ?? 0) - (a.flood_probability ?? 0));

  return (
    <div className="w-full max-w-[1536px] mx-auto px-3 sm:px-6 lg:px-8 py-7 sm:py-9 space-y-6 fg-page-enter">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            <Bell className="w-4 h-4" aria-hidden="true" />
            <span>Alert &amp; Advisory Telemetry</span>
          </div>
          <h1 className="mt-2 font-heading text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
            Flood advisories &amp; alert feed
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--text-secondary)]">
            Official ASDMA emergency broadcast and SMS dispatch feeds are not connected yet. Elevated circles from the live prediction model are listed below for situational awareness.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onGoToMap}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0b1727] dark:bg-sky-600 hover:bg-[#152944] dark:hover:bg-sky-500 px-4 py-2 text-sm font-semibold text-white transition-colors cursor-pointer"
          >
            <Map className="w-4 h-4" aria-hidden="true" />
            <span>Open Live Risk Map</span>
          </button>
          <a
            href="tel:1070"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-300/80 dark:border-red-500/35 bg-red-50/80 dark:bg-red-950/30 px-4 py-2 text-sm font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/50 transition-colors"
          >
            <PhoneCall className="w-4 h-4" aria-hidden="true" />
            <span>SEOC Helpline: 1070</span>
          </a>
        </div>
      </div>

      {/* Official Dispatch Feed Status */}
      <section
        role="status"
        aria-live="polite"
        className="fg-bento-card rounded-3xl p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
      >
        <div className="flex items-start gap-4 max-w-2xl">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/12 border border-amber-500/30 text-amber-700 dark:text-amber-400 flex items-center justify-center flex-shrink-0">
            <Radio className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Official Broadcast Feed Not Connected
            </span>
            <h2 className="mt-1 font-heading text-lg sm:text-xl font-bold text-[var(--text-primary)]">
              No external ASDMA directive or SMS dispatch feed is wired yet
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
              FloodGuard strictly refuses to synthesize mock alerts or claim notifications were dispatched. Until a canonical alert endpoint is connected, rely on model estimates below and official state broadcasts.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-recessed)] px-4 py-3 text-xs font-mono text-[var(--text-muted)] lg:w-72 flex-shrink-0">
          <div className="font-semibold text-[var(--text-primary)] mb-1">Feed Contract Status</div>
          <div>Canonical Predictions: {dataState === 'SUCCESS' ? 'Online' : dataState}</div>
          <div>SMS / Alert Broadcast: Pending</div>
        </div>
      </section>

      {/* Live Model-Estimated Elevated Circles (Strictly from /api/v1/predictions) */}
      <section className="fg-bento-card rounded-3xl p-5 sm:p-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
          <div>
            <h2 className="font-heading text-lg sm:text-xl font-bold text-[var(--text-primary)]">
              Model-estimated elevated circles ({elevatedCircles.length})
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Filtered directly from persisted HIGH &amp; CRITICAL records in /api/v1/predictions (not official evacuation orders).
            </p>
          </div>
          <span className="font-mono text-[11px] font-semibold text-[var(--text-muted)]">
            {dataState === 'SUCCESS' ? `${predictions.length} circles monitored` : 'Feed unavailable'}
          </span>
        </div>

        {dataState !== 'SUCCESS' ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface-recessed)] p-6 text-center text-sm text-[var(--text-muted)]">
            Connect to the backend prediction service to inspect live elevated circles.
          </div>
        ) : elevatedCircles.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-recessed)] p-6 text-center text-sm text-[var(--text-secondary)]">
            No revenue circles are currently classified as HIGH or CRITICAL by the backend prediction model.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {elevatedCircles.slice(0, 12).map((item) => {
              const risk = getRiskLevelConfig(item.risk_level);
              const RiskIcon = risk.icon;
              return (
                <button
                  key={item.region_id}
                  type="button"
                  onClick={() => {
                    onSelectRegion(item.region_id);
                    onGoToPredictions();
                  }}
                  className="text-left rounded-2xl border border-[var(--border)] bg-[var(--surface-recessed)] hover:border-[var(--border-strong)] p-4 transition-colors flex flex-col justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-muted)]">
                        <MapPin className="w-3.5 h-3.5 text-[var(--accent)] flex-shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.district}</span>
                      </div>
                      <h3 className="mt-1 font-heading font-bold text-base text-[var(--text-primary)] truncate">
                        {item.region_name}
                      </h3>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${risk.badgeBg}`}
                    >
                      <RiskIcon className="w-3 h-3" aria-hidden="true" />
                      {item.risk_level}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[var(--border)] text-xs">
                    <span className={`font-mono font-bold tabular-nums ${risk.accentText}`}>
                      {item.flood_probability !== null
                        ? `${(item.flood_probability * 100).toFixed(1)}% probability`
                        : 'No data'}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent)]">
                      <span>Record</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Future SMS & Notification Architecture Zone (Structural Extension Slots Only) */}
      <section
        aria-label="Planned alert subscription architecture"
        className="rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)]/70 p-5 sm:p-7 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Planned Capability Extension · Inactive
            </span>
            <h2 className="mt-0.5 font-heading text-lg font-bold text-[var(--text-primary)]">
              Alert subscription &amp; SMS preferences architecture
            </h2>
          </div>
          <span className="px-2.5 py-1 rounded-md bg-[var(--surface-elevated)] border border-[var(--border)] font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Future Release
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-recessed)] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
              <MapPin className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
              <span>District &amp; Circle Watchlists</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
              Structural slot for subscribed revenue circles and saved home/family locations.
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-recessed)] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
              <SlidersHorizontal className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
              <span>Severity Threshold Rules</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
              Configurable alert triggers for HIGH or CRITICAL backend tier transitions.
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-recessed)] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
              <MessageSquareText className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
              <span>Verified SMS Delivery</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
              Reserved for phone verification and multilingual SMS alerts once dispatch backend launches.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

