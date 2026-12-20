import React from 'react';
import { ArrowRight, Database, Map, PhoneCall, Radio, ShieldCheck } from 'lucide-react';
import { EMERGENCY_NUMBER, EMERGENCY_TEL } from '../copy/en';

interface CanonicalUnavailableViewProps {
  title: string;
  description: string;
  moduleTag?: string;
  expectedEndpoint?: string;
  onGoToMap?: () => void;
}

/**
 * Explicitly marks UI modules whose canonical backend contract is not available.
 * Zero fabricated metrics or synthetic fallback charts.
 */
export const CanonicalUnavailableView: React.FC<CanonicalUnavailableViewProps> = ({
  title,
  description,
  moduleTag = 'Module Pending Backend Feed',
  expectedEndpoint,
  onGoToMap,
}) => (
  <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-12 fg-page-enter">
    <section
      role="status"
      aria-live="polite"
      className="fg-bento-card rounded-3xl p-6 sm:p-10 relative overflow-hidden"
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/50 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-300">
            <Radio className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{moduleTag}</span>
          </div>
          <h1 className="mt-4 font-heading text-2xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
            {title}
          </h1>
          <p className="mt-3 text-sm sm:text-base leading-relaxed text-[var(--text-secondary)]">
            {description}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {onGoToMap && (
              <button
                type="button"
                onClick={onGoToMap}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-bright)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] transition-colors cursor-pointer"
              >
                <Map className="w-4 h-4" aria-hidden="true" />
                <span>Open live risk map</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
            <a
              href={EMERGENCY_TEL}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors"
            >
              <PhoneCall className="w-4 h-4 text-red-600 dark:text-red-400" aria-hidden="true" />
              <span>Emergency Helpline: {EMERGENCY_NUMBER}</span>
            </a>
          </div>
        </div>

        <div className="lg:w-96 flex-shrink-0 space-y-3">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-recessed)] p-4 flex items-start gap-3">
            <Database className="w-4 h-4 text-[var(--accent)] flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs space-y-1">
              <div className="font-mono font-semibold text-[var(--text-primary)]">
                Zero-Fabrication Telemetry Policy
              </div>
              <p className="text-[var(--text-muted)] leading-relaxed">
                Legacy sample fixtures are disabled so unverified numbers never pose as live data.
              </p>
            </div>
          </div>

          {expectedEndpoint && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-recessed)] p-4 flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs space-y-1 min-w-0">
                <div className="font-mono font-semibold text-[var(--text-primary)]">
                  Required Integration
                </div>
                <p className="font-mono text-[11px] text-[var(--text-muted)] break-words">
                  {expectedEndpoint}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  </div>
);
