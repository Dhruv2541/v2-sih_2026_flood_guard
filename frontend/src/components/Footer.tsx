import React from 'react';
import { Info, PhoneCall, ShieldCheck } from 'lucide-react';

interface FooterProps {
  onOpenMethodology: () => void;
  onOpenSafetyGuide: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenMethodology,
  onOpenSafetyGuide,
}) => {
  return (
    <footer className="mt-14 border-t border-[var(--border)] bg-[var(--surface)] transition-colors w-full max-w-full overflow-hidden min-w-0">
      {/* Operational Notice Strip */}
      <div className="bg-[var(--accent-muted)] border-b border-[var(--border)] py-3.5 px-3 sm:px-6 lg:px-8 min-w-0">
        <div className="max-w-[1536px] mx-auto flex items-start gap-3 text-xs text-[var(--text-secondary)] leading-relaxed min-w-0">
          <Info className="w-4 h-4 text-[var(--accent)] flex-shrink-0 mt-0.5" aria-hidden="true" />
          <p className="min-w-0">
            <strong className="font-semibold text-[var(--text-primary)]">Operational Notice:</strong>{' '}
            FloodGuard provides algorithmic ~6-hour flood probability estimates to support early preparedness. Model outputs aid situational awareness and do not replace official evacuation orders issued by ASDMA or local District Magistrates.
          </p>
        </div>
      </div>

      {/* Main Footer Columns */}
      <div className="max-w-[1536px] mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-10 min-w-0">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-xs min-w-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-2.5 font-mono font-bold tracking-wider text-[var(--text-primary)] uppercase">
              <ShieldCheck className="w-4 h-4 text-[var(--accent)] flex-shrink-0" aria-hidden="true" />
              <span>Hydrological Intelligence Mandate</span>
            </div>
            <p className="text-[var(--text-muted)] leading-relaxed">
              Canonical risk assessments are served from persisted backend predictions across 180 Assam revenue circles and 35 districts, paired with Open-Meteo precipitation telemetry.
            </p>
          </div>

          <div className="min-w-0">
            <div className="font-mono font-bold tracking-wider text-[var(--text-primary)] uppercase mb-3">
              Emergency Support Matrix
            </div>
            <ul className="space-y-2 text-[var(--text-secondary)]">
              <li className="flex items-center justify-between border-b border-[var(--border)] pb-1.5 gap-2">
                <span className="truncate">State EOC Assam (SEOC):</span>
                <a
                  href="tel:1070"
                  className="inline-flex items-center gap-1 font-mono font-bold text-red-600 dark:text-red-400 hover:underline flex-shrink-0 tabular-nums"
                >
                  <PhoneCall className="w-3 h-3" aria-hidden="true" />
                  1070 / 1079
                </a>
              </li>
              <li className="flex items-center justify-between border-b border-[var(--border)] pb-1.5 gap-2">
                <span className="truncate">NDRF 1st Bn Guwahati:</span>
                <a
                  href="tel:03612849033"
                  className="font-mono font-bold text-[var(--text-primary)] hover:underline flex-shrink-0 tabular-nums"
                >
                  0361-2849033
                </a>
              </li>
              <li className="flex items-center justify-between border-b border-[var(--border)] pb-1.5 gap-2">
                <span className="truncate">SDRF Assam Control:</span>
                <a
                  href="tel:03612237011"
                  className="font-mono font-bold text-[var(--text-primary)] hover:underline flex-shrink-0 tabular-nums"
                >
                  0361-2237011
                </a>
              </li>
            </ul>
          </div>

          <div className="min-w-0">
            <div className="font-mono font-bold tracking-wider text-[var(--text-primary)] uppercase mb-3">
              Operational Links
            </div>
            <ul className="space-y-1.5 text-[var(--text-muted)] font-medium">
              <li>
                <button
                  type="button"
                  onClick={onOpenMethodology}
                  className="hover:text-[var(--accent)] transition-colors py-1 text-left min-h-[36px] flex items-center cursor-pointer"
                >
                  How It Works (System Architecture)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenSafetyGuide}
                  className="hover:text-[var(--accent)] transition-colors py-1 text-left min-h-[36px] flex items-center cursor-pointer"
                >
                  Offline Multilingual Safety Protocols
                </button>
              </li>
              <li>
                <span className="text-[var(--text-faint)] block py-1">
                  Zero In-Browser Risk Fabrication Policy
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-3 text-[var(--text-muted)] text-[11px]">
          <div>
            © {new Date().getFullYear()} FloodGuard Assam Hydrological Intelligence Platform.
          </div>
          <div className="flex items-center gap-2 font-mono">
            <span className="w-2 h-2 rounded-full bg-teal-500" aria-hidden="true" />
            <span>WGS 84 · 180 Canonical Assam Revenue Circles</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
