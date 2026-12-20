import React from 'react';
import { AlertOctagon, BookOpen, PhoneCall, TriangleAlert } from 'lucide-react';
import { CanonicalMapPrediction } from '../api/canonical';
import { EMERGENCY_NUMBER } from '../copy/en';

interface AlertDirectiveBannerProps {
  prediction: CanonicalMapPrediction;
  onCallSeoc: () => void;
  onOpenGuide: () => void;
}

/**
 * Renders an elevated-risk advisory strip strictly for a backend-confirmed
 * HIGH or CRITICAL circle prediction. Never claims SMS or official alert dispatch.
 */
export const AlertDirectiveBanner: React.FC<AlertDirectiveBannerProps> = ({
  prediction,
  onCallSeoc,
  onOpenGuide,
}) => {
  if (!prediction.has_prediction || (prediction.risk_level !== 'HIGH' && prediction.risk_level !== 'CRITICAL')) {
    return null;
  }

  const isCritical = prediction.risk_level === 'CRITICAL';
  const Icon = isCritical ? AlertOctagon : TriangleAlert;
  const probPct =
    prediction.flood_probability !== null
      ? `${(prediction.flood_probability * 100).toFixed(1)}%`
      : '—';

  return (
    <section
      className="max-w-[1536px] mx-auto px-3 sm:px-6 lg:px-8 pt-4 w-full min-w-0"
      aria-label="Elevated flood risk advisory"
    >
      <div
        role="alert"
        className={`rounded-2xl border p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 min-w-0 transition-colors ${
          isCritical
            ? 'bg-red-50/95 border-red-300 dark:bg-[#190d14] dark:border-red-500/45'
            : 'bg-orange-50/95 border-orange-300 dark:bg-[#1a130b] dark:border-orange-500/45'
        }`}
      >
        <div className="flex items-start gap-3.5 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-white shadow-xs ${
              isCritical ? 'bg-red-600' : 'bg-orange-600'
            }`}
          >
            <Icon aria-hidden="true" className="w-5 h-5" />
          </div>

          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                  isCritical ? 'bg-red-600 text-white' : 'bg-orange-600 text-white'
                }`}
              >
                <Icon className="w-3 h-3" aria-hidden="true" />
                {prediction.risk_level} · {probPct}
              </span>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                {prediction.region_id}
              </span>
            </div>

            <h2
              className={`font-heading font-bold text-base sm:text-lg leading-snug break-words ${
                isCritical
                  ? 'text-red-950 dark:text-red-200'
                  : 'text-orange-950 dark:text-orange-200'
              }`}
            >
              Elevated flood probability detected for {prediction.region_name} ({prediction.district})
            </h2>

            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed max-w-3xl">
              Based on the latest backend model estimate. Automated SMS or official alert dispatch is not connected - verify local ASDMA advisories and contact State EOC ({EMERGENCY_NUMBER}) if assistance is needed.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 flex-shrink-0 w-full lg:w-auto">
          <button
            type="button"
            onClick={onCallSeoc}
            id="directive-call-seoc-btn"
            className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap touch-manipulation cursor-pointer ${
              isCritical ? 'bg-red-600 hover:bg-red-700' : 'bg-orange-600 hover:bg-orange-700'
            }`}
          >
            <PhoneCall aria-hidden="true" className="w-4 h-4" />
            <span>Call SEOC {EMERGENCY_NUMBER}</span>
          </button>

          <button
            type="button"
            onClick={onOpenGuide}
            id="directive-safety-guide-btn"
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[var(--surface)] hover:bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap touch-manipulation cursor-pointer"
          >
            <BookOpen aria-hidden="true" className="w-4 h-4 text-[var(--accent)]" />
            <span>Safety Guide</span>
          </button>
        </div>
      </div>
    </section>
  );
};
