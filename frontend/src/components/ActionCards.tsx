import React from 'react';
import { ArrowRight, Droplets, Phone, ShieldAlert } from 'lucide-react';
import { EMERGENCY_CONTACTS } from '../data/emergencyGuides';

interface ActionCardsProps {
  onOpenGuideModal: () => void;
  onCallNumber: (number: string) => void;
}

export const ActionCards: React.FC<ActionCardsProps> = ({ onOpenGuideModal, onCallNumber }) => {
  const emergency = EMERGENCY_CONTACTS[0];

  return (
    <section
      className="max-w-[1536px] mx-auto px-3 sm:px-6 lg:px-8 mt-10 w-full min-w-0"
      aria-labelledby="actions-heading"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4">
        <div>
          <span className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[var(--accent)] uppercase">
            Preparedness Protocols
          </span>
          <h2
            id="actions-heading"
            className="mt-1 font-heading font-bold text-xl sm:text-2xl text-[var(--text-primary)] tracking-tight"
          >
            Field readiness &amp; emergency response
          </h2>
        </div>
        <button
          type="button"
          onClick={onOpenGuideModal}
          className="inline-flex min-h-[44px] items-center gap-1.5 px-3 rounded-xl text-sm font-semibold text-[var(--accent)] hover:bg-[var(--accent-muted)] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <span>Open multilingual safety guide</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr_340px] gap-4">
        <article className="fg-bento-card fg-bento-interactive rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-muted)] border border-[var(--border-strong)] text-[var(--accent)] flex-shrink-0">
              <Droplets className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                Protocol 01 · Early Readiness
              </span>
              <h3 className="font-heading text-lg font-bold text-[var(--text-primary)]">
                Prepare to move early
              </h3>
            </div>
          </div>
          <p className="mt-3.5 text-sm leading-6 text-[var(--text-secondary)]">
            Keep identity documents in a waterproof sleeve along with 72 hours of potable water, essential medications, and charged power banks before water levels reach embankments.
          </p>
        </article>

        <article className="fg-bento-card fg-bento-interactive rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-400 flex-shrink-0">
              <ShieldAlert className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-red-600 dark:text-red-400">
                Protocol 02 · Transit Safety
              </span>
              <h3 className="font-heading text-lg font-bold text-[var(--text-primary)]">
                Avoid moving floodwater
              </h3>
            </div>
          </div>
          <p className="mt-3.5 text-sm leading-6 text-[var(--text-secondary)]">
            Never walk, swim, or drive through flowing currents. Stay clear of submerged culverts or downed power lines and follow District Magistrate evacuation notices.
          </p>
        </article>

        <aside className="rounded-2xl border border-red-300/70 dark:border-red-500/35 bg-gradient-to-br from-red-50/90 to-white dark:from-[#1b0e14] dark:to-[#0d1421] p-5 sm:p-6 flex flex-col justify-between shadow-sm">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
              24/7 Emergency Dispatch
            </span>
            <h3 className="mt-1.5 font-heading text-lg font-bold text-[var(--text-primary)]">
              {emergency.name}
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)]">
              {emergency.available} · Assam Emergency Helpline
            </p>
          </div>
          <button
            type="button"
            onClick={() => onCallNumber('1070')}
            className="mt-5 flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-sm font-semibold text-white transition-colors cursor-pointer shadow-xs"
          >
            <Phone className="w-4 h-4" aria-hidden="true" />
            <span>Call SEOC 1070</span>
          </button>
        </aside>
      </div>
    </section>
  );
};
