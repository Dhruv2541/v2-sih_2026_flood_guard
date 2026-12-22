import React, { useEffect, useState } from 'react';

interface MapLoaderProps {
  height?: string;
  label?: string;
  overlay?: boolean;
  compact?: boolean;
  className?: string;
}

const BOX_INDICES = [0, 1, 2, 3, 4, 5, 6, 7] as const;

export const MapLoader: React.FC<MapLoaderProps> = ({
  height,
  label = 'Loading Assam flood map…',
  overlay = false,
  compact = false,
  className = '',
}) => {
  const [coldStart, setColdStart] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setColdStart(true), 8000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      style={height && !overlay ? { minHeight: height } : undefined}
      className={[
        'fg-map-loader-wrap flex flex-col items-center justify-center gap-4 text-center px-4 select-none',
        overlay
          ? 'absolute inset-0 z-30 rounded-[inherit] bg-[var(--surface-recessed)]/92 backdrop-blur-sm'
          : 'w-full rounded-[20px] border border-[var(--border)] bg-[var(--surface-recessed)] min-h-[260px]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        className={`fg-cube-stage flex items-center justify-center ${
          compact ? 'scale-[0.78]' : 'scale-95 sm:scale-100'
        }`}
        aria-hidden="true"
      >
        <div className="fg-cube-loader">
          {BOX_INDICES.map((index) => (
            <div key={index} className={`fg-box fg-box${index}`}>
              <div />
            </div>
          ))}
          <div className="fg-ground">
            <div />
          </div>
        </div>
      </div>

      <div className="space-y-1 max-w-xs">
        <p className="font-heading text-sm font-semibold text-[var(--text-primary)] tracking-tight">
          {label}
        </p>
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
          {coldStart
            ? 'Waking server, please wait…'
            : 'Syncing backend predictions'}
        </p>
      </div>
    </div>
  );
};

