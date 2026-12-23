import React from 'react';
import { ArrowRight } from 'lucide-react';
import * as m from 'motion/react-m';
import { useProgressiveReveal } from '../hooks/useProgressiveReveal';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

interface BasinOverviewSectionsProps {
  onOpenMethodology: () => void;
  activeCircleCount: number;
  totalCircleCount: number;
  districtCount: number;
}

const PIPELINE_STEPS = [
  {
    step: '1',
    title: 'Weather observations',
    detail: 'Gridded rainfall and forecast precipitation pulled from Open-Meteo across Assam catchment coordinates.',
  },
  {
    step: '2',
    title: 'Watershed topography',
    detail: 'Each of the 180 revenue circles maps to Brahmaputra and Barak river basins with 30 m elevation profiles.',
  },
  {
    step: '3',
    title: 'Server-side prediction',
detail: 'The FastAPI rule-based hydrological baseline computes flood probability for the next six hours.',
  },
  {
    step: '4',
    title: 'Authoritative risk tiers',
    detail: 'Backend business rules assign Low, Moderate, High, or Critical risk. Unpredicted circles stay marked No Data.',
  },
];

export const BasinOverviewSections: React.FC<BasinOverviewSectionsProps> = ({
  onOpenMethodology,
  activeCircleCount,
  totalCircleCount,
  districtCount,
}) => {
  const sectionReveal = useProgressiveReveal<HTMLElement>();
  const pipelineReveal = useProgressiveReveal<HTMLOListElement>();
  const statsReveal = useProgressiveReveal<HTMLDListElement>();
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
      ref={sectionReveal.ref}
      className={`${sectionReveal.revealClassName} max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 mt-16 sm:mt-24 w-full min-w-0`}
      aria-labelledby="pipeline-coverage-heading"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border)]">
        <div className="max-w-2xl">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[var(--text-muted)] flex items-center gap-3 mb-3">
            <span aria-hidden="true" className="h-px w-6 bg-[var(--accent)]" />
            <span>Forecast pipeline</span>
          </p>
          <h2
            id="pipeline-coverage-heading"
            className="font-heading text-2xl sm:text-4xl font-bold tracking-[-0.03em] text-[var(--text-primary)]"
          >
            How every flood forecast is produced
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[var(--text-secondary)]">
            Every probability and risk tier comes directly from the server pipeline, with missing observations surfaced openly rather than guessed.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenMethodology}
          className="group inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--surface-elevated)] px-5 py-2 text-sm font-semibold text-[var(--text-primary)] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <span>Explore system architecture</span>
          <ArrowRight className="w-4 h-4 text-[var(--accent)] transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
        </button>
      </div>

      {/* Hairline-Separated 4-Stage Sequence (Zero Nested Card Grid) */}
      <div className="fg-pipeline-line" aria-hidden="true" />
      <ol
        ref={pipelineReveal.ref}
        className={`${pipelineReveal.revealClassName} grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] border-b border-[var(--border)]`}
      >
        {PIPELINE_STEPS.map((item) => (
          <m.li
            key={item.step}
            whileHover={hoverMotion}
            className="group py-6 sm:px-6 first:sm:pl-0 last:sm:pr-0 space-y-2 transition-colors rounded-xl"
          >
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] font-semibold text-[var(--accent)] tabular-nums">
              0{item.step} / Stage
            </div>
            <h3 className="font-heading text-lg font-bold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
              {item.title}
            </h3>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {item.detail}
            </p>
          </m.li>
        ))}
      </ol>

      {/* Clean Coverage Summary Row */}
      <dl
        ref={statsReveal.ref}
        className={`${statsReveal.revealClassName} grid grid-cols-2 lg:grid-cols-4 gap-6 pt-8`}
      >
        <m.div whileHover={hoverMotion} className="rounded-xl p-2 -m-2">
          <dt className="text-xs font-medium text-[var(--text-muted)]">Predicted circles live</dt>
          <dd className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tabular-nums">
            {activeCircleCount > 0 ? `${activeCircleCount} / ${totalCircleCount || '—'}` : (totalCircleCount || '—')}
          </dd>
        </m.div>
        <m.div whileHover={hoverMotion} className="rounded-xl p-2 -m-2">
          <dt className="text-xs font-medium text-[var(--text-muted)]">Districts covered</dt>
          <dd className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tabular-nums">
            {districtCount || '—'}
          </dd>
        </m.div>
        <m.div whileHover={hoverMotion} className="rounded-xl p-2 -m-2">
          <dt className="text-xs font-medium text-[var(--text-muted)]">Forecast horizon</dt>
          <dd className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[var(--accent)] tabular-nums">
            6 hours
          </dd>
        </m.div>
        <m.div whileHover={hoverMotion} className="rounded-xl p-2 -m-2">
          <dt className="text-xs font-medium text-[var(--text-muted)]">Risk authority</dt>
          <dd className="mt-1 font-heading text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
            Backend verified
          </dd>
        </m.div>
      </dl>
    </section>
  );
};
