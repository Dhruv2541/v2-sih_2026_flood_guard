import React, { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Copy, Check, Phone, Terminal } from 'lucide-react';
import { ErrorStateProps } from './types';
import { RetryButton } from './RetryButton';

function sanitizeErrorMessage(error: unknown): string {
  if (!error) return '';
  if (typeof error === 'string') return error.split('\n')[0].slice(0, 220);
  if (error instanceof Error) return error.message.split('\n')[0].slice(0, 220);
  return 'Unexpected telemetry response error';
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Unable to load flood data.',
  message = 'An unexpected error occurred while communicating with the telemetry service. Please verify your connection and try again.',
  error,
  onRetry,
  isRetrying = false,
  retryLabel = 'Try Again',
  compact = false,
  showDiagnostics = true,
  showEmergencyFallback = true,
  className = '',
}) => {
  const [isDiagnosticsOpen, setIsDiagnosticsOpen] = useState(false);
  const [hasCopied, setHasCopied] = useState(false);

  const errorSummary = sanitizeErrorMessage(error);
  const copyTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, []);

  const handleCopyDiagnostics = () => {
    const report = [
      'FloodGuard Telemetry Notice',
      `Timestamp: ${new Date().toISOString()}`,
      `Title: ${title}`,
      `Summary: ${errorSummary || message}`,
    ].join('\n');

    navigator.clipboard?.writeText(report);
    setHasCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setHasCopied(false);
      copyTimerRef.current = null;
    }, 2000);
  };

  if (compact) {
    return (
      <div
        role="alert"
        aria-live="assertive"
        className={`fg-data-state flex items-center justify-between gap-3 p-3 bg-red-500/10 border border-red-500/35 rounded-xl text-xs w-full ${className}`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0" aria-hidden="true" />
          <div className="min-w-0 truncate">
            <span className="font-bold text-[var(--text-primary)]">{title} </span>
            <span className="text-[var(--text-secondary)]">{message}</span>
          </div>
        </div>
        {onRetry && (
          <RetryButton
            onRetry={onRetry}
            isRetrying={isRetrying}
            label={retryLabel}
            variant="danger"
            size="sm"
          />
        )}
      </div>
    );
  }

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`fg-data-state fg-bento-card border-red-400/60 dark:border-red-500/45 rounded-3xl p-5 sm:p-7 text-left w-full ${className}`}
    >
      <div className="flex flex-col sm:flex-row items-start gap-4">
        <div
          className="w-12 h-12 rounded-2xl bg-red-500/12 border border-red-500/30 text-red-600 dark:text-red-400 flex items-center justify-center flex-shrink-0"
          aria-hidden="true"
        >
          <AlertTriangle className="w-6 h-6" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="inline-block w-2 h-2 rounded-full bg-red-600 dark:bg-red-500" aria-hidden="true" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
              Telemetry Error
            </span>
          </div>

          <h3 className="font-heading font-bold text-base sm:text-lg text-[var(--text-primary)] leading-snug">
            {title}
          </h3>

          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1.5 leading-relaxed max-w-2xl">
            {message}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            {onRetry && (
              <RetryButton
                onRetry={onRetry}
                isRetrying={isRetrying}
                label={retryLabel}
                variant="primary"
                size="md"
              />
            )}

            {showEmergencyFallback && (
              <a
                href="tel:1070"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] text-xs font-semibold text-[var(--text-primary)] transition"
              >
                <Phone className="w-3.5 h-3.5 text-red-600 dark:text-red-400" aria-hidden="true" />
                <span>Call SEOC (1070)</span>
              </a>
            )}

            {showDiagnostics && errorSummary && (
              <button
                type="button"
                onClick={() => setIsDiagnosticsOpen(!isDiagnosticsOpen)}
                aria-expanded={isDiagnosticsOpen}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-xl text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] transition cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Error Summary</span>
                {isDiagnosticsOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>

          {showDiagnostics && isDiagnosticsOpen && errorSummary && (
            <div className="mt-4 pt-4 border-t border-[var(--border)] fg-details-enter">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-mono font-bold text-[var(--text-muted)] uppercase">
                  Status Detail
                </span>
                <button
                  type="button"
                  onClick={handleCopyDiagnostics}
                  className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                >
                  {hasCopied ? (
                    <>
                      <Check className="w-3 h-3 text-teal-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <div className="p-3 rounded-xl bg-[var(--surface-recessed)] text-[var(--text-secondary)] font-mono text-[11px] border border-[var(--border)]">
                {errorSummary}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
