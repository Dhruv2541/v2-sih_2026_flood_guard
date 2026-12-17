import React from 'react';

interface BasinRadarVisualProps {
  status: 'online' | 'loading' | 'offline';
}

/**
 * Lightweight inline SVG hydrological radar graphic for the telemetry command card.
 * Uses a single CSS transform rotation (GPU-composited, zero JS timers).
 */
export const BasinRadarVisual: React.FC<BasinRadarVisualProps> = ({ status }) => {
  const accentColor =
    status === 'offline'
      ? '#f59e0b'
      : status === 'loading'
      ? '#38bdf8'
      : '#10b981';

  return (
    <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 select-none" aria-hidden="true">
      <svg viewBox="0 0 100 100" className="w-full h-full">
        {/* Outer & inner telemetry rings */}
        <circle
          cx="50"
          cy="50"
          r="46"
          fill="none"
          stroke="currentColor"
          className="text-slate-300 dark:text-slate-700"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        <circle
          cx="50"
          cy="50"
          r="31"
          fill="none"
          stroke="currentColor"
          className="text-slate-200 dark:text-slate-800"
          strokeWidth="1"
        />
        <circle
          cx="50"
          cy="50"
          r="16"
          fill="none"
          stroke="currentColor"
          className="text-slate-200 dark:text-slate-800"
          strokeWidth="1"
        />

        {/* Crosshair */}
        <line
          x1="50"
          y1="4"
          x2="50"
          y2="96"
          stroke="currentColor"
          className="text-slate-200 dark:text-slate-800"
          strokeWidth="0.8"
        />
        <line
          x1="4"
          y1="50"
          x2="96"
          y2="50"
          stroke="currentColor"
          className="text-slate-200 dark:text-slate-800"
          strokeWidth="0.8"
        />

        {/* Rotating radar sweep */}
        <g className="fg-radar-sweep">
          <path
            d="M50 50 L50 5 A45 45 0 0 1 89 28 Z"
            fill={accentColor}
            fillOpacity="0.16"
          />
          <line
            x1="50"
            y1="50"
            x2="50"
            y2="5"
            stroke={accentColor}
            strokeWidth="1.5"
            strokeOpacity="0.75"
          />
        </g>

        {/* Reference circle blips */}
        <circle cx="66" cy="34" r="2.5" fill={accentColor} fillOpacity="0.9" />
        <circle cx="34" cy="61" r="2" fill="#38bdf8" fillOpacity="0.7" />
        <circle cx="50" cy="50" r="3" fill={accentColor} />
      </svg>
    </div>
  );
};

