import React, { Suspense, lazy } from 'react';
import type { CanonicalMapPrediction } from '../api/canonical';
import { useDeviceCapability } from '../hooks/useDeviceCapability';
import { useTheme } from '../context/ThemeContext';
import { getMapRiskPresentation } from '../lib/mapRegionAdapter';
import { MARKER_Z_PRIORITY } from '../lib/riskLevelConfig';

const AssamBasinCanvas3D = lazy(() =>
  import('./AssamBasinCanvas3D').then((m) => ({ default: m.AssamBasinCanvas3D })),
);

interface AssamBasinTerrainProps {
  predictions: CanonicalMapPrediction[];
  selectedRegionId: string | null;
  onSelectRegion: (regionId: string) => void;
}

const LON_MIN = 89.65;
const LON_MAX = 96.05;
const LAT_MIN = 24.1;
const LAT_MAX = 28.05;

function toSvgPoint(lon: number, lat: number): { x: number; y: number } {
  const x = 24 + ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * 352;
  const y = 18 + (1 - (lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * 184;
  return {
    x: Math.max(20, Math.min(380, x)),
    y: Math.max(16, Math.min(204, y)),
  };
}

/**
 * Capability-adaptive Assam Basin Visual:
 * - HIGH: Lazy-loaded projected 3D wireframe terrain + river flow + live nodes
 * - STANDARD: Pseudo-3D perspective CSS plane + SVG topographic contours + live nodes
 * - LOW / Reduced Motion: Crisp static SVG topographic basin + live nodes
 */
export const AssamBasinTerrain: React.FC<AssamBasinTerrainProps> = ({
  predictions,
  selectedRegionId,
  onSelectRegion,
}) => {
  const { tier, isPageVisible } = useDeviceCapability();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const svgFallback = (
    <div
      className={`w-full h-full flex items-center justify-center ${
        tier === 'standard' ? 'fg-pseudo3d-stage' : ''
      }`}
    >
      <svg
        viewBox="0 0 400 220"
        className={`w-full h-full ${
          tier === 'standard' ? 'fg-pseudo3d-plane [transform:rotateX(14deg)]' : ''
        }`}
        role="img"
        aria-label="Topographic basin contour view of Assam monitoring circles"
      >
        {/* Topographic basin elevation contours */}
        <g
          fill="none"
          stroke={isDark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(3, 105, 161, 0.13)'}
          strokeWidth="1"
        >
          <path d="M18 46 Q 130 22, 245 36 T 386 24" />
          <path d="M14 78 Q 140 52, 255 68 T 388 50" />
          <path d="M12 114 Q 145 86, 268 102 T 388 84" />
          <path d="M18 152 Q 150 128, 260 144 T 384 128" />
          <path d="M40 188 Q 160 168, 275 182 T 376 168" />
        </g>

        {/* Brahmaputra & Barak hydrological axes */}
        <path
          d="M 372 44 C 310 62, 240 76, 168 94 C 110 108, 66 116, 28 134"
          fill="none"
          stroke={isDark ? 'rgba(34, 211, 238, 0.55)' : 'rgba(2, 132, 199, 0.5)'}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M 318 164 C 280 154, 246 162, 206 176"
          fill="none"
          stroke={isDark ? 'rgba(45, 212, 191, 0.4)' : 'rgba(13, 148, 136, 0.4)'}
          strokeWidth="1.75"
          strokeLinecap="round"
        />

        {/* Real backend circle pins */}
        {[...predictions]
          .sort((a, b) => {
            if (a.region_id === selectedRegionId) return 1;
            if (b.region_id === selectedRegionId) return -1;
            return (MARKER_Z_PRIORITY[a.risk_level] ?? 0) - (MARKER_Z_PRIORITY[b.risk_level] ?? 0);
          })
          .map((pred) => {
            const { x, y } = toSvgPoint(pred.coordinates[0], pred.coordinates[1]);
            const isSelected = pred.region_id === selectedRegionId;
            const isElevated =
              pred.has_prediction && (pred.risk_level === 'HIGH' || pred.risk_level === 'CRITICAL');
            const pres = getMapRiskPresentation(pred.risk_level, pred.has_prediction, isDark);

            return (
              <g
                key={pred.region_id}
                onClick={() => onSelectRegion(pred.region_id)}
                className="cursor-pointer"
              >
                {isSelected && (
                  <circle
                    cx={x}
                    cy={y}
                    r="9"
                    fill="none"
                    stroke={isDark ? '#38bdf8' : '#0369a1'}
                    strokeWidth="1.5"
                  />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? 4.8 : isElevated ? 3.5 : pred.has_prediction ? 2.4 : 2.0}
                  fill={pres.color}
                  fillOpacity={isSelected ? 1 : pres.fillOpacity}
                  stroke={pres.strokeColor}
                  strokeDasharray={pres.dashArray}
                  strokeWidth="1"
                />
              </g>
            );
          })}
      </svg>
    </div>
  );

  return (
    <div className="relative w-full h-[215px] sm:h-[240px] rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--surface-recessed)]">
      {/* Subtle coordinate corner markers */}
      <div className="pointer-events-none absolute top-2.5 left-3 z-10 flex items-center gap-2 font-mono text-[10px] text-[var(--text-muted)]">
        <span className="uppercase tracking-wider font-semibold">Brahmaputra · Barak Relief</span>
      </div>
      <div className="pointer-events-none absolute top-2.5 right-3 z-10 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
        {tier === 'high' ? '3D Mesh' : tier === 'standard' ? '2.5D Contour' : 'Static Vector'}
      </div>

      {tier === 'high' ? (
        <Suspense fallback={svgFallback}>
          <AssamBasinCanvas3D
            predictions={predictions}
            selectedRegionId={selectedRegionId}
            onSelectRegion={onSelectRegion}
            isDark={isDark}
            active={isPageVisible}
          />
        </Suspense>
      ) : (
        svgFallback
      )}

      <div className="pointer-events-none absolute bottom-2 left-3 right-3 flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
        <span>24.1°–28.0°N · 89.7°–96.0°E</span>
        <span>
          {predictions.length > 0
            ? `${predictions.filter((p) => p.has_prediction).length} predicted · ${predictions.filter((p) => !p.has_prediction).length} no data`
            : 'Awaiting feed'}
        </span>
      </div>
    </div>
  );
};

