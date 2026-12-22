import React from 'react';
import { Info, PhoneCall, ShieldCheck } from 'lucide-react';
import { EMERGENCY_NUMBER, EMERGENCY_TEL, EMERGENCY_LABEL } from '../copy/en';

interface FooterProps {
  onOpenMethodology: () => void;
  onOpenSafetyGuide: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenMethodology,
  onOpenSafetyGuide,
}) => {
  return (
    <footer className="mt-16 border-t border-[var(--border)] bg-[var(--surface)] transition-colors w-full max-w-full overflow-hidden min-w-0">
      {/* Operational Notice Strip */}
      <div className="bg-[var(--accent-muted)] border-b border-[var(--border)] py-3.5 px-4 sm:px-6 lg:px-10 min-w-0">
        <div className="max-w-[1440px] mx-auto flex items-start gap-3 text-xs text-[var(--text-secondary)] leading-relaxed min-w-0">
          <Info className="w-4 h-4 text-[var(--accent)] flex-shrink-0 mt-0.5" aria-hidden="true" />
          <p className="min-w-0">
            <strong className="font-semibold text-[var(--text-primary)]">Operational Notice:</strong>{' '}
            FloodGuard provides algorithmic ~6-hour flood probability estimates to support early preparedness. Model outputs aid situational awareness and do not replace official evacuation orders issued by ASDMA or local District Magistrates.
          </p>
        </div>
      </div>

      {/* Main Footer Columns */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 min-w-0">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-xs min-w-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-2.5 font-heading font-extrabold tracking-[-0.03em] text-[var(--text-primary)] text-base">
              <ShieldCheck className="w-4 h-4 text-[var(--accent)] flex-shrink-0" aria-hidden="true" />
              <span>
                FloodGuard<span className="text-[var(--accent)]">.</span>
              </span>
            </div>
            <p className="text-[var(--text-muted)] leading-relaxed">
              Canonical risk assessments are served from persisted backend predictions across 180 Assam revenue circles and 35 districts, paired with Open-Meteo precipitation telemetry.
            </p>
          </div>

          <div className="min-w-0">
            <div className="font-semibold text-[var(--text-primary)] text-sm mb-3">
              Emergency support lines
            </div>
            <ul className="space-y-2 text-[var(--text-secondary)]">
              <li className="flex items-center justify-between border-b border-[var(--border)] pb-1.5 gap-2">
                <span className="truncate">{EMERGENCY_LABEL}:</span>
                <a
                  href={EMERGENCY_TEL}
                  className="inline-flex items-center gap-1 font-mono font-bold text-[var(--risk-critical)] hover:underline flex-shrink-0 tabular-nums"
                >
                  <PhoneCall className="w-3 h-3" aria-hidden="true" />
                  {EMERGENCY_NUMBER}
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
            <div className="font-semibold text-[var(--text-primary)] text-sm mb-3">
              Operational resources
            </div>
            <ul className="space-y-1.5 text-[var(--text-muted)] font-medium">
              <li>
                <button
                  type="button"
                  onClick={onOpenMethodology}
                  className="fg-nav-underline hover:text-[var(--accent)] transition-colors py-1 px-2 -ml-2 text-left min-h-[36px] flex items-center cursor-pointer"
                >
                  How It Works (System Architecture)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenSafetyGuide}
                  className="fg-nav-underline hover:text-[var(--accent)] transition-colors py-1 px-2 -ml-2 text-left min-h-[36px] flex items-center cursor-pointer"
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
            <span>WGS 84 · 180 Canonical Assam Revenue Circles</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
