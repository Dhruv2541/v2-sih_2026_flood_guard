import React, { useState } from 'react';
import { ServerCrash, Phone, Terminal, ChevronDown, ChevronUp, Copy, Check } from 'lucide-react';
import { BackendUnavailableProps } from './types';
import { RetryButton } from './RetryButton';

function sanitizeErrorSummary(error: unknown): string {
  if (!error) return '';
  if (typeof error === 'string') return error.split('\n')[0].slice(0, 220);
  if (error instanceof Error) return error.message.split('\n')[0].slice(0, 220);
  return 'Service connection unavailable';
}

export const BackendUnavailable: React.FC<BackendUnavailableProps> = ({
  title = 'FloodGuard backend is currently unavailable.',
  message = 'The backend predictive modeling service is temporarily offline or unreachable. Real-time predictions are paused until the API responds.',
  error,
  onRetry,
  isRetrying = false,
  showDiagnostics = true,
  className = '',
  compact = false,
}) => {
  const [isDiagnosticsOpen, setIsDiagnosticsOpen] = useState(false);
  const [hasCopied, setHasCopied] = useState(false);

  const errorSummary = sanitizeErrorSummary(error);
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
      'FloodGuard Service Status Report',
      `Timestamp: ${new Date().toISOString()}`,
      `Title: ${title}`,
      `Summary: ${errorSummary || 'Connection unavailable'}`,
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
        className={`fg-data-state flex items-center justify-between gap-3 p-3 bg-amber-500/10 border border-amber-500/35 rounded-xl text-xs w-full ${className}`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <ServerCrash className="w-4 h-4 text-amber-700 dark:text-amber-400 flex-shrink-0" aria-hidden="true" />
          <div className="min-w-0 truncate">
            <span className="font-bold text-[var(--text-primary)]">{title} </span>
            <span className="text-[var(--text-secondary)]">{message}</span>
          </div>
        </div>
        {onRetry && (
          <RetryButton
            onRetry={onRetry}
            isRetrying={isRetrying}
            label="Reconnect"
            retryingLabel="Connecting..."
            variant="secondary"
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
      className={`fg-data-state relative overflow-hidden fg-bento-card border-amber-400/70 dark:border-amber-500/45 rounded-3xl p-5 sm:p-7 text-left w-full ${className}`}
    >
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500" />

      <div className="flex flex-col sm:flex-row items-start gap-4">
        <div
          className="w-12 h-12 rounded-2xl bg-amber-500/12 border border-amber-500/30 text-amber-700 dark:text-amber-400 flex items-center justify-center flex-shrink-0"
          aria-hidden="true"
        >
          <ServerCrash className="w-6 h-6" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="inline-block w-2 h-2 rounded-full bg-amber-500" aria-hidden="true" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Service Standby · Telemetry Paused
            </span>
          </div>

          <h3 className="font-heading font-bold text-base sm:text-xl text-[var(--text-primary)] leading-snug">
            {title}
          </h3>

          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-2 leading-relaxed max-w-2xl">
            {message}
          </p>

          <div className="mt-3.5 p-3 rounded-xl bg-amber-500/8 border border-amber-500/25 flex items-start gap-2.5">
            <Phone className="w-4 h-4 text-amber-700 dark:text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs text-[var(--text-secondary)]">
              <span className="font-bold text-[var(--text-primary)]">Life-Safety Notice:</span> Official Assam State Emergency Operation Centre phone lines remain active 24/7. Call{' '}
              <a href="tel:1070" className="font-bold underline text-[var(--text-primary)]">
                1070
              </a>{' '}
              or ASDMA at{' '}
              <a href="tel:1079" className="font-bold underline text-[var(--text-primary)]">
                1079
              </a>
              .
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {onRetry && (
              <RetryButton
                onRetry={onRetry}
                isRetrying={isRetrying}
                label="Reconnect to Backend"
                retryingLabel="Connecting..."
                variant="primary"
                size="md"
              />
            )}

            <a
              href="tel:1070"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] text-xs font-semibold text-[var(--text-primary)] transition"
            >
              <Phone className="w-3.5 h-3.5 text-red-600 dark:text-red-400" aria-hidden="true" />
              <span>Call SEOC (1070)</span>
            </a>

            {showDiagnostics && errorSummary && (
              <button
                type="button"
                onClick={() => setIsDiagnosticsOpen(!isDiagnosticsOpen)}
                aria-expanded={isDiagnosticsOpen}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-xl text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] transition cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Connection Status</span>
                {isDiagnosticsOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>

          {showDiagnostics && isDiagnosticsOpen && errorSummary && (
            <div className="mt-4 pt-4 border-t border-[var(--border)] fg-details-enter">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-mono font-bold text-[var(--text-muted)] uppercase">
                  Connection Summary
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
                      <span>Copy Status</span>
                    </>
                  )}
                </button>
              </div>

              <div className="p-3 rounded-xl bg-[var(--surface-recessed)] text-[var(--text-secondary)] font-mono text-[11px] space-y-1 border border-[var(--border)]">
                <div>Status: OFFLINE / STANDBY</div>
                <div>Detail: {errorSummary}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
