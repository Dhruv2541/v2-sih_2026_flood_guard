import React, { useEffect, useState } from 'react';
import { X, Copy, Printer, Languages, Check, ShieldAlert, AlertTriangle } from 'lucide-react';
import { REGIONAL_GUIDES } from '../data/emergencyGuides';
import { EMERGENCY_ALTERNATE_NUMBER, EMERGENCY_ALTERNATE_TEL, EMERGENCY_DISTRICT_LABEL, EMERGENCY_DISTRICT_NUMBER, EMERGENCY_DISTRICT_TEL, EMERGENCY_NATIONAL_LABEL, EMERGENCY_NATIONAL_NUMBER, EMERGENCY_NATIONAL_TEL, EMERGENCY_NUMBER, EMERGENCY_TEL } from '../copy/en';

interface GuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ isOpen, onClose }) => {
  const [lang, setLang] = useState<'assamese' | 'bodo' | 'english'>('assamese');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentGuide = REGIONAL_GUIDES[lang];

  const handlePrint = () => {
    window.print();
  };

  const handleCopyChecklist = async () => {
    const text = [
      currentGuide.title,
      currentGuide.sub,
      '',
      'BEFORE FLOOD:',
      ...currentGuide.before.map((item, idx) => `${idx + 1}. ${item}`),
      '',
      'DURING FLOOD:',
      ...currentGuide.during.map((item, idx) => `${idx + 1}. ${item}`),
      '',
      `Assam SEOC 24/7 Helpline: ${EMERGENCY_NUMBER} / ${EMERGENCY_ALTERNATE_NUMBER}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[var(--background)]/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[calc(100vw-16px)] sm:max-w-2xl bg-[var(--surface)] rounded-2xl border border-[var(--border-strong)] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col fg-details-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-[var(--border)] bg-[var(--surface-elevated)] gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] flex items-center justify-center flex-shrink-0">
              <Languages className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3
                id="guide-modal-title"
                className="font-heading font-bold text-base sm:text-lg text-[var(--text-primary)] leading-tight truncate"
              >
                Offline Flood Survival Guide
              </h3>
              <div className="text-xs text-[var(--text-muted)] font-mono truncate">
                Multilingual ASDMA Disaster Directives
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] p-2 rounded-xl hover:bg-[var(--surface-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center justify-center transition-colors flex-shrink-0 cursor-pointer"
            aria-label="Close safety guide modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Language Switcher Tabs */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-[var(--border)] flex flex-wrap items-center gap-2 bg-[var(--surface-recessed)]">
          <span className="text-xs font-semibold text-[var(--text-muted)] mr-1">Language:</span>
          {(['assamese', 'bodo', 'english'] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLang(l)}
              aria-pressed={lang === l}
              className={`px-3.5 py-2 min-h-[44px] text-xs font-semibold rounded-xl transition-colors flex items-center justify-center cursor-pointer ${
                lang === l
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] border border-[var(--border)]'
              }`}
            >
              {REGIONAL_GUIDES[l].language}
            </button>
          ))}
        </div>

        {/* Modal Printable Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 text-[var(--text-secondary)] min-w-0">
          <div>
            <h4 className="font-heading font-bold text-lg sm:text-xl text-[var(--text-primary)]">
              {currentGuide.title}
            </h4>
            <p className="text-xs text-[var(--text-muted)] mt-1 font-medium">{currentGuide.sub}</p>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--accent-muted)] border border-[var(--border-strong)] space-y-3">
            <div className="flex items-center gap-2 text-[var(--accent)] font-bold text-xs sm:text-sm uppercase tracking-wide">
              <ShieldAlert className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
              <span>
                {lang === 'assamese'
                  ? 'বানপানীৰ পূৰ্বে ল’বলগীয়া পদক্ষেপ (Before Inundation)'
                  : lang === 'bodo'
                  ? 'दैबाना जाथाय सिगांनि राहा (Before Flood)'
                  : 'Action Protocol: Before Inundation Hits'}
              </span>
            </div>
            <ul className="space-y-2 text-xs sm:text-sm text-[var(--text-primary)]">
              {currentGuide.before.map((point, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[var(--accent)] flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--risk-critical-bg)] border border-[var(--risk-critical-border)] space-y-3">
            <div className="flex items-center gap-2 text-[var(--risk-critical)] font-bold text-xs sm:text-sm uppercase tracking-wide">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
              <span>
                {lang === 'assamese'
                  ? 'বানপানীৰ সময়ত জীৱন ৰক্ষাৰ কৌশল (During Active Flood)'
                  : lang === 'bodo'
                  ? 'दैबाना समाव जिउ बासायनाय (During Spate)'
                  : 'Active Survival During Flood Spate'}
              </span>
            </div>
            <ul className="space-y-2 text-xs sm:text-sm text-[var(--text-primary)]">
              {currentGuide.during.map((point, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--risk-critical)] flex-shrink-0 mt-2" aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-3.5 bg-[var(--surface-recessed)] rounded-xl border border-[var(--border)] text-xs flex flex-wrap items-center justify-between font-mono gap-2">
            <span className="font-bold text-[var(--text-primary)]">Assam SEOC 24/7 Helpline:</span>
            <div className="flex flex-wrap items-center justify-end gap-2 text-sm">
              <a href={EMERGENCY_TEL} className="min-h-[44px] inline-flex items-center font-extrabold text-[var(--risk-critical)] hover:underline">{EMERGENCY_NUMBER}</a>
              <a href={EMERGENCY_ALTERNATE_TEL} className="min-h-[44px] inline-flex items-center font-semibold text-[var(--text-secondary)] hover:underline">Alternate state line {EMERGENCY_ALTERNATE_NUMBER}</a>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <a href={EMERGENCY_DISTRICT_TEL} className="min-h-[44px] inline-flex items-center rounded-lg border border-[var(--border)] px-3 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]">{EMERGENCY_DISTRICT_LABEL}: {EMERGENCY_DISTRICT_NUMBER}</a>
            <a href={EMERGENCY_NATIONAL_TEL} className="min-h-[44px] inline-flex items-center rounded-lg border border-[var(--border)] px-3 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]">{EMERGENCY_NATIONAL_LABEL}: {EMERGENCY_NATIONAL_NUMBER}</a>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-[var(--border)] bg-[var(--surface-elevated)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 text-xs">
          <span className="text-[var(--text-muted)] text-center sm:text-left">
            Bundled offline for zero-connectivity emergency access
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="flex-1 sm:flex-none justify-center flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] font-semibold hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Print Card</span>
            </button>
            <button
              type="button"
              onClick={handleCopyChecklist}
              className="flex-1 sm:flex-none justify-center flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold hover:bg-[var(--accent-bright)] transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copied Checklist</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Checklist</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
