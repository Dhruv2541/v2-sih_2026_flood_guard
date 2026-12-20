import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useProgressiveReveal } from '../hooks/useProgressiveReveal';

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
  const pipelineReveal = useProgressiveReveal<HTMLElement>();
  return (
    <section
      className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 mt-16 sm:mt-24 w-full min-w-0"
      aria-labelledby="pipeline-coverage-heading"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border)]">
        <div className="max-w-2xl">
          <h2
            id="pipeline-coverage-heading"
            className="font-heading text-2xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]"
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
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--surface-elevated)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <span>Explore system architecture</span>
          <ArrowRight className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
        </button>
      </div>

      {/* Hairline-Separated 4-Stage Sequence (Zero Nested Card Grid) */}
      <div className="fg-pipeline-line" aria-hidden="true" />
      <ol ref={pipelineReveal.ref} className={`${pipelineReveal.revealClassName} grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] border-b border-[var(--border)]`}>
        {PIPELINE_STEPS.map((item) => (
          <li key={item.step} className="py-6 sm:px-6 first:sm:pl-0 last:sm:pr-0 space-y-2">
            <div className="font-mono text-xs font-semibold text-[var(--accent)] tabular-nums">
              Step {item.step}
            </div>
            <h3 className="font-heading text-lg font-bold text-[var(--text-primary)]">
              {item.title}
            </h3>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {item.detail}
            </p>
          </li>
        ))}
      </ol>

      {/* Clean Coverage Summary Row */}
      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-8">
        <div>
          <dt className="text-xs font-medium text-[var(--text-muted)]">Predicted circles live</dt>
          <dd className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tabular-nums">
            {activeCircleCount > 0 ? `${activeCircleCount} / ${totalCircleCount || '—'}` : (totalCircleCount || '—')}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-[var(--text-muted)]">Districts covered</dt>
          <dd className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tabular-nums">
            {districtCount || '—'}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-[var(--text-muted)]">Forecast horizon</dt>
          <dd className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[var(--accent)] tabular-nums">
            6 hours
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-[var(--text-muted)]">Risk authority</dt>
          <dd className="mt-1 font-heading text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
            Backend verified
          </dd>
        </div>
      </dl>
    </section>
  );
};
