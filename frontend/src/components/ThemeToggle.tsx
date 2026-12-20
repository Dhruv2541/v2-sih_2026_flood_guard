import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export const ThemeToggle: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const handleToggle = () => {
    const nextTheme = isDark ? 'light' : 'dark';
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const transitionDocument = document as Document & { startViewTransition?: (update: () => void) => unknown };
    if (!reduced && transitionDocument.startViewTransition) {
      transitionDocument.startViewTransition(() => setTheme(nextTheme));
    } else {
      setTheme(nextTheme);
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      id="theme-toggle-btn"
      className="inline-flex items-center justify-center gap-2 px-2.5 sm:px-3 min-w-[44px] min-h-[44px] rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] border border-[var(--border)] transition-colors text-xs font-medium touch-manipulation cursor-pointer"
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-pressed={isDark}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-amber-400 flex-shrink-0" aria-hidden="true" />
      ) : (
        <Moon className="w-4 h-4 text-sky-700 flex-shrink-0" aria-hidden="true" />
      )}
      {!compact && (
        <span className="hidden xl:inline font-mono text-[11px] font-semibold uppercase tracking-wider">
          {isDark ? 'Dark' : 'Light'}
        </span>
      )}
    </button>
  );
};
