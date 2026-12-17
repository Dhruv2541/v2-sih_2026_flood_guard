import React from 'react';
import { ArrowRight, CloudRain, Cpu, Layers, Mountain, ShieldCheck } from 'lucide-react';

interface BasinOverviewSectionsProps {
  onOpenMethodology: () => void;
  activeCircleCount: number;
}

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Meteorological Ingestion',
    detail: 'Gridded rainfall & forecast precipitation queried via Open-Meteo across Assam catchment coordinates.',
    icon: CloudRain,
  },
  {
    step: '02',
    title: 'Basin & Elevation Alignment',
    detail: '180 revenue circles mapped to Brahmaputra & Barak watershed geometry and 30m SRTM elevation.',
    icon: Mountain,
  },
  {
    step: '03',
    title: 'Server-Side ML Inference',
    detail: 'Calibrated flood probability computed on the FastAPI backend—never approximated in the browser.',
    icon: Cpu,
  },
  {
    step: '04',
    title: 'Deterministic 4-Tier Risk',
    detail: 'Authoritative LOW, MODERATE, HIGH, and CRITICAL classification served via /api/v1/predictions.',
    icon: ShieldCheck,
  },
];

export const BasinOverviewSections: React.FC<BasinOverviewSectionsProps> = ({
  onOpenMethodology,
  activeCircleCount,
}) => {
  return (
    <section
      className="max-w-[1536px] mx-auto px-3 sm:px-6 lg:px-8 mt-10 w-full min-w-0"
      aria-labelledby="pipeline-coverage-heading"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: How Prediction Works */}
        <div className="lg:col-span-7 fg-bento-card rounded-3xl p-5 sm:p-7 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--border)]">
              <div>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                  Operational Intelligence Flow
                </span>
                <h2
                  id="pipeline-coverage-heading"
                  className="mt-1 font-heading text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]"
                >
                  How flood prediction works
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenMethodology}
                className="inline-flex min-h-[44px] items-center gap-1.5 px-3 rounded-xl text-xs sm:text-sm font-semibold text-[var(--accent)] hover:bg-[var(--accent-muted)] transition-colors cursor-pointer"
              >
                <span>System Architecture</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <ol className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {PIPELINE_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <li
                    key={item.step}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface-recessed)] p-4 flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--accent)]">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-[11px] font-bold text-[var(--text-muted)]">
                        STAGE {item.step}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-heading text-sm sm:text-base font-bold text-[var(--text-primary)]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                        {item.detail}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        {/* Right: Monitoring Coverage & System Integrity */}
        <aside className="lg:col-span-5 fg-bento-card rounded-3xl p-5 sm:p-7 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
              <Layers className="w-4 h-4" aria-hidden="true" />
              <span>Monitoring Coverage</span>
            </div>
            <h2 className="mt-1 font-heading text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Assam basin telemetry scope
            </h2>
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
              Structured around administrative revenue circles so district disaster cells and citizens inspect localized risk without fabricated interpolations.
            </p>

            <dl className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-recessed)] p-3.5">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Revenue Circles
                </dt>
                <dd className="mt-1 font-heading text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                  {activeCircleCount > 0 ? `${activeCircleCount}/180` : '180'}
                </dd>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-recessed)] p-3.5">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Assam Districts
                </dt>
                <dd className="mt-1 font-heading text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                  35
                </dd>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-recessed)] p-3.5">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Forecast Horizon
                </dt>
                <dd className="mt-1 font-heading text-2xl font-bold text-[var(--accent)] tabular-nums">
                  ~6 hrs
                </dd>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-recessed)] p-3.5">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Risk Authority
                </dt>
                <dd className="mt-1 font-mono text-xs font-bold text-[var(--text-primary)] pt-1.5">
                  Backend Canonical
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-recessed)] p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
            <span className="font-mono font-bold text-[var(--text-primary)] uppercase tracking-wider block mb-1">
              Data Integrity Standard
            </span>
            Missing or offline upstream telemetry is surfaced explicitly rather than filled with synthetic numbers or simulated flood polygons.
          </div>
        </aside>
      </div>
    </section>
  );
};

