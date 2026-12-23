import React from 'react';
import { ArrowRight, Droplets, Phone, ShieldAlert } from 'lucide-react';
import * as m from 'motion/react-m';
import { EMERGENCY_CONTACTS } from '../data/emergencyGuides';
import { EMERGENCY_NUMBER } from '../copy/en';
import { useProgressiveReveal } from '../hooks/useProgressiveReveal';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

interface ActionCardsProps {
  onOpenGuideModal: () => void;
  onCallNumber: (number: string) => void;
}

export const ActionCards: React.FC<ActionCardsProps> = ({ onOpenGuideModal, onCallNumber }) => {
  const emergency = EMERGENCY_CONTACTS[0];
  const actionsReveal = useProgressiveReveal<HTMLElement>();
  const reduced = usePrefersReducedMotion();
  const hoverMotion = reduced
    ? undefined
    : {
        y: -3,
        scale: 1.015,
        transition: { type: 'spring' as const, stiffness: 360, damping: 26 },
      };

  return (
    <section
      ref={actionsReveal.ref}
      className={`${actionsReveal.revealClassName} max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 mt-16 sm:mt-24 w-full min-w-0`}
      aria-labelledby="actions-heading"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Editorial Preparedness Guide */}
        <div className="lg:col-span-8 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-[var(--border)]">
            <div>
              <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[var(--text-muted)] flex items-center gap-3 mb-2.5">
                <span aria-hidden="true" className="h-px w-6 bg-[var(--accent)]" />
                <span>Preparedness protocols</span>
              </p>
              <h2
                id="actions-heading"
                className="font-heading font-bold text-2xl sm:text-3xl text-[var(--text-primary)] tracking-[-0.03em]"
              >
                Preparedness and safety guidance
              </h2>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                Practical steps to protect households and livestock before floodwater reaches embankments.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenGuideModal}
              className="inline-flex min-h-[44px] items-center gap-1.5 px-3.5 rounded-xl text-sm font-semibold text-[var(--accent)] hover:bg-[var(--accent-muted)] transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
            >
              <span>Read Assamese, Bodo &amp; English guide</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] pt-6">
            <m.article whileHover={hoverMotion} className="pb-5 sm:pb-0 sm:pr-6 space-y-2 rounded-xl">
              <div className="flex items-center gap-2.5 text-[var(--accent)] font-semibold text-sm">
                <Droplets className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                <span>Prepare to move early</span>
              </div>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Keep identity documents in a waterproof sleeve along with 72 hours of drinking water, essential medicines, and charged power banks.
              </p>
            </m.article>

            <m.article whileHover={hoverMotion} className="pt-5 sm:pt-0 sm:pl-6 space-y-2 rounded-xl">
              <div className="flex items-center gap-2.5 text-red-600 dark:text-red-400 font-semibold text-sm">
                <ShieldAlert className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                <span>Avoid moving floodwater</span>
              </div>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Never walk, swim, or drive across flowing currents. Stay clear of submerged culverts and downed power lines, and follow District Magistrate notices.
              </p>
            </m.article>
          </div>
        </div>

        {/* Right High-Contrast Emergency Dispatch Panel */}
        <m.aside
          whileHover={hoverMotion}
          className="lg:col-span-4 rounded-[22px] border border-[var(--risk-critical-border)] bg-[var(--surface)] p-6 flex flex-col justify-between shadow-[var(--shadow-sm)]"
        >
          <div>
            <div className="font-mono text-[10.5px] uppercase tracking-[0.18em] font-semibold text-[var(--risk-critical)]">
              24/7 Assam emergency helpline
            </div>
            <h3 className="mt-2 font-heading text-xl font-bold tracking-tight text-[var(--text-primary)]">
              {emergency.name}
            </h3>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              {emergency.available} toll-free dispatch for rescue coordination and state emergency assistance.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onCallNumber(EMERGENCY_NUMBER)}
            className="fg-sheen mt-6 flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[var(--risk-critical)] hover:opacity-92 text-sm font-semibold text-[var(--text-inverse)] transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
          >
            <Phone className="w-4 h-4" aria-hidden="true" />
            <span>Call SEOC {EMERGENCY_NUMBER}</span>
          </button>
        </m.aside>
      </div>
    </section>
  );
};
