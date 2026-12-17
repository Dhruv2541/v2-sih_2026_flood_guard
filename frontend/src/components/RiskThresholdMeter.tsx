import React from 'react';

interface RiskThresholdMeterProps {
  /** Backend probability ratio in [0, 1] */
  probability: number;
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
}

/**
 * Lightweight inline SVG + CSS telemetry gauge showing where the backend's
 * persisted probability sits relative to the 4 deterministic risk boundaries.
 * Never recalculates or overrides backend risk_level.
 */
export const RiskThresholdMeter: React.FC<RiskThresholdMeterProps> = ({
  probability,
  riskLevel,
}) => {
  const clampedPct = Math.max(0, Math.min(100, probability * 100));

  return (
    <div className="space-y-2" aria-label={`Probability ${clampedPct.toFixed(1)}% in ${riskLevel} band`}>
      <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
        <span className="uppercase tracking-wider font-semibold">Deterministic Threshold Scale</span>
        <span className="tabular-nums font-semibold text-[var(--text-primary)]">
          P = {probability.toFixed(3)}
        </span>
      </div>

      <div className="relative pt-1.5 pb-1">
        <svg
          viewBox="0 0 400 16"
          className="w-full h-3.5 overflow-visible block"
          role="img"
          aria-hidden="true"
        >
          {/* LOW: 0 - 25% */}
          <rect x="0" y="4" width="98" height="8" rx="4" className="fill-teal-500/25 dark:fill-teal-400/30" />
          {/* MODERATE: 25 - 50% */}
          <rect x="101" y="4" width="98" height="8" rx="4" className="fill-amber-500/30 dark:fill-amber-500/35" />
          {/* HIGH: 50 - 75% */}
          <rect x="202" y="4" width="98" height="8" rx="4" className="fill-orange-500/30 dark:fill-orange-500/35" />
          {/* CRITICAL: 75 - 100% */}
          <rect x="303" y="4" width="97" height="8" rx="4" className="fill-red-500/35 dark:fill-red-500/40" />

          {/* Active marker */}
          <circle
            cx={Math.max(6, Math.min(394, (clampedPct / 100) * 400))}
            cy="8"
            r="6"
            className="fill-[#0b1727] dark:fill-white stroke-white dark:stroke-[#0d1421]"
            strokeWidth="2.5"
          />
        </svg>

        <div className="mt-1.5 grid grid-cols-4 text-[10px] font-mono tabular-nums text-[var(--text-muted)]">
          <span className={riskLevel === 'LOW' ? 'font-bold text-teal-700 dark:text-teal-400' : ''}>
            0–25% LOW
          </span>
          <span className={`text-center ${riskLevel === 'MODERATE' ? 'font-bold text-amber-700 dark:text-amber-400' : ''}`}>
            25–50% MOD
          </span>
          <span className={`text-center ${riskLevel === 'HIGH' ? 'font-bold text-orange-700 dark:text-orange-400' : ''}`}>
            50–75% HIGH
          </span>
          <span className={`text-right ${riskLevel === 'CRITICAL' ? 'font-bold text-red-700 dark:text-red-400' : ''}`}>
            75–100% CRIT
          </span>
        </div>
      </div>
    </div>
  );
};
