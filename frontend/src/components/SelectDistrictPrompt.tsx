import React from 'react';
import { MapPin, Search } from 'lucide-react';

interface SelectDistrictPromptProps {
  onGoToSearch: () => void;
}

export const SelectDistrictPrompt: React.FC<SelectDistrictPromptProps> = ({ onGoToSearch }) => {
  return (
    <div className="max-w-[1536px] mx-auto px-3 sm:px-6 lg:px-8 py-12 w-full min-w-0 fg-page-enter">
      <div className="fg-bento-card rounded-3xl p-8 sm:p-12 flex flex-col items-center text-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-[var(--accent-muted)] border border-[var(--border-strong)] text-[var(--accent)] flex items-center justify-center">
          <MapPin className="w-6 h-6" aria-hidden="true" />
        </div>
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
          No Circle Selected
        </span>
        <h2 className="font-heading font-bold text-xl sm:text-2xl text-[var(--text-primary)] tracking-tight">
          Select a revenue circle to inspect its prediction
        </h2>
        <p className="text-sm text-[var(--text-muted)] max-w-md leading-relaxed">
          Search or pick any of the 180 monitored circles on the command overview or risk map to inspect persisted probabilities and terrain metadata.
        </p>
        <button
          type="button"
          onClick={onGoToSearch}
          className="mt-1 inline-flex min-h-[44px] items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0b1727] dark:bg-sky-600 hover:bg-[#152944] dark:hover:bg-sky-500 text-white font-semibold text-sm transition-colors cursor-pointer"
        >
          <Search className="w-4 h-4" aria-hidden="true" />
          <span>Go to Circle Search</span>
        </button>
      </div>
    </div>
  );
};
