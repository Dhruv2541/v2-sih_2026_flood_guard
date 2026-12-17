import {
  CircleAlert,
  MinusCircle,
  ShieldCheck,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import type { AlertSeverity } from '../types';

export type CanonicalRiskTier = 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW' | 'NO_DATA';
export type RiskAnimationVariant = 'critical' | 'high' | 'moderate' | 'low' | 'none';

export const CANONICAL_RISK_TIERS: readonly CanonicalRiskTier[] = [
  'CRITICAL',
  'HIGH',
  'MODERATE',
  'LOW',
  'NO_DATA',
] as const;

export const MARKER_Z_PRIORITY: Record<CanonicalRiskTier, number> = {
  NO_DATA: 0,
  LOW: 1,
  MODERATE: 2,
  HIGH: 3,
  CRITICAL: 4,
};

export interface RiskMapVisualTokens {
  fillLight: string;
  fillDark: string;
  strokeLight: string;
  strokeDark: string;
  strokeWidth: number;
  dashArray?: string;
  fillOpacity: number;
  radius: number;
  markerClassName: string;
  badgeBg: string;
  badgeBorder: string;
  badgeTextLight: string;
  badgeTextDark: string;
  dotColor: string;
  hasPulse: boolean;
}

export interface RiskLevelConfig {
  tier: CanonicalRiskTier;
  label: string;
  shortLabel: string;
  legendLabel: string;
  statusLine: string;
  badgeBg: string;
  borderClass: string;
  glowClass: string;
  accentText: string;
  barColor: string;
  cardBg: string;
  icon: LucideIcon;
  animationVariant: RiskAnimationVariant;
  map: RiskMapVisualTokens;
}

/**
 * Strictly normalizes a backend risk_level string into a CanonicalRiskTier.
 * Never defaults missing/unknown/unavailable regions to 'LOW'.
 */
export function parseBackendRiskLevel(
  level?: AlertSeverity | string | null,
  hasPrediction = true,
): CanonicalRiskTier {
  if (!hasPrediction || level === null || level === undefined) {
    return 'NO_DATA';
  }
  const norm = String(level).trim().toUpperCase();
  if (norm === 'CRITICAL' || norm === 'SEVERE') return 'CRITICAL';
  if (norm === 'HIGH') return 'HIGH';
  if (norm === 'MODERATE') return 'MODERATE';
  if (norm === 'LOW') return 'LOW';
  return 'NO_DATA';
}

const RISK_TOKEN_TABLE: Record<CanonicalRiskTier, RiskLevelConfig> = {
  CRITICAL: {
    tier: 'CRITICAL',
    label: 'CRITICAL FLOOD RISK',
    shortLabel: 'Critical',
    legendLabel: 'CRIT',
    statusLine: 'Severe probability tier — immediate preparedness recommended',
    badgeBg: 'bg-red-600 text-white',
    borderClass: 'border-red-300 dark:border-red-500/45',
    glowClass: 'shadow-[0_12px_32px_-12px_rgba(220,38,38,0.26)]',
    accentText: 'text-red-600 dark:text-red-400',
    barColor: 'bg-red-600 dark:bg-red-500',
    cardBg: 'bg-white dark:bg-[#0d1421]',
    icon: CircleAlert,
    animationVariant: 'critical',
    map: {
      fillLight: '#dc2626',
      fillDark: '#ef4444',
      strokeLight: '#7f1d1d',
      strokeDark: '#fecaca',
      strokeWidth: 2.5,
      fillOpacity: 0.96,
      radius: 9.5,
      markerClassName: 'fg-map-marker fg-marker-critical',
      badgeBg: 'rgba(220, 38, 38, 0.14)',
      badgeBorder: 'rgba(220, 38, 38, 0.45)',
      badgeTextLight: '#b91c1c',
      badgeTextDark: '#fca5a5',
      dotColor: '#ef4444',
      hasPulse: true,
    },
  },
  HIGH: {
    tier: 'HIGH',
    label: 'HIGH FLOOD RISK',
    shortLabel: 'High',
    legendLabel: 'HIGH',
    statusLine: 'Elevated probability tier — monitor official ASDMA bulletins closely',
    badgeBg: 'bg-orange-600 text-white',
    borderClass: 'border-orange-300 dark:border-orange-500/45',
    glowClass: 'shadow-[0_12px_32px_-12px_rgba(234,88,12,0.22)]',
    accentText: 'text-orange-600 dark:text-orange-400',
    barColor: 'bg-orange-600 dark:bg-orange-500',
    cardBg: 'bg-white dark:bg-[#0d1421]',
    icon: TriangleAlert,
    animationVariant: 'high',
    map: {
      fillLight: '#ea580c',
      fillDark: '#f97316',
      strokeLight: '#7c2d12',
      strokeDark: '#fed7aa',
      strokeWidth: 2.25,
      fillOpacity: 0.93,
      radius: 8,
      markerClassName: 'fg-map-marker fg-marker-high',
      badgeBg: 'rgba(234, 88, 12, 0.14)',
      badgeBorder: 'rgba(234, 88, 12, 0.44)',
      badgeTextLight: '#c2410c',
      badgeTextDark: '#fdba74',
      dotColor: '#f97316',
      hasPulse: true,
    },
  },
  MODERATE: {
    tier: 'MODERATE',
    label: 'MODERATE FLOOD WATCH',
    shortLabel: 'Moderate',
    legendLabel: 'MOD',
    statusLine: 'Advisory watch — keep local drainage and river levels in view',
    badgeBg: 'bg-amber-500 text-slate-950',
    borderClass: 'border-amber-300 dark:border-amber-500/40',
    glowClass: 'shadow-[0_12px_30px_-14px_rgba(217,119,6,0.2)]',
    accentText: 'text-amber-700 dark:text-amber-400',
    barColor: 'bg-amber-500 dark:bg-amber-400',
    cardBg: 'bg-white dark:bg-[#0d1421]',
    icon: TriangleAlert,
    animationVariant: 'moderate',
    map: {
      fillLight: '#d97706',
      fillDark: '#fbbf24',
      strokeLight: '#78350f',
      strokeDark: '#fef08a',
      strokeWidth: 1.75,
      fillOpacity: 0.9,
      radius: 6.75,
      markerClassName: 'fg-map-marker fg-marker-moderate',
      badgeBg: 'rgba(217, 119, 6, 0.14)',
      badgeBorder: 'rgba(217, 119, 6, 0.42)',
      badgeTextLight: '#b45309',
      badgeTextDark: '#fde047',
      dotColor: '#f59e0b',
      hasPulse: false,
    },
  },
  LOW: {
    tier: 'LOW',
    label: 'LOW FLOOD RISK',
    shortLabel: 'Low',
    legendLabel: 'LOW',
    statusLine: 'Baseline conditions — routine hydrological telemetry active',
    badgeBg: 'bg-teal-600 text-white',
    borderClass: 'border-teal-300/90 dark:border-teal-500/35',
    glowClass: 'shadow-[0_12px_30px_-14px_rgba(13,148,136,0.18)]',
    accentText: 'text-teal-700 dark:text-teal-400',
    barColor: 'bg-teal-600 dark:bg-teal-400',
    cardBg: 'bg-white dark:bg-[#0d1421]',
    icon: ShieldCheck,
    animationVariant: 'low',
    map: {
      fillLight: '#0d9488',
      fillDark: '#2dd4bf',
      strokeLight: '#115e59',
      strokeDark: '#99f6e4',
      strokeWidth: 1.5,
      fillOpacity: 0.86,
      radius: 5.75,
      markerClassName: 'fg-map-marker fg-marker-low',
      badgeBg: 'rgba(13, 148, 136, 0.13)',
      badgeBorder: 'rgba(13, 148, 136, 0.4)',
      badgeTextLight: '#0f766e',
      badgeTextDark: '#5eead4',
      dotColor: '#14b8a6',
      hasPulse: false,
    },
  },
  NO_DATA: {
    tier: 'NO_DATA',
    label: 'NO PREDICTION DATA',
    shortLabel: 'No Data',
    legendLabel: 'NO DATA',
    statusLine: 'Prediction unavailable — awaiting usable observations',
    badgeBg: 'bg-slate-600 text-white dark:bg-slate-700 dark:text-slate-100',
    borderClass: 'border-slate-300 dark:border-slate-700',
    glowClass: 'shadow-xs',
    accentText: 'text-slate-600 dark:text-slate-400',
    barColor: 'bg-slate-500 dark:bg-slate-400',
    cardBg: 'bg-white dark:bg-[#0d1421]',
    icon: MinusCircle,
    animationVariant: 'none',
    map: {
      fillLight: '#94a3b8',
      fillDark: '#475569',
      strokeLight: '#475569',
      strokeDark: '#94a3b8',
      strokeWidth: 1.5,
      dashArray: '3 2',
      fillOpacity: 0.42,
      radius: 5,
      markerClassName: 'fg-map-marker fg-marker-nodata',
      badgeBg: 'rgba(100, 116, 139, 0.13)',
      badgeBorder: 'rgba(100, 116, 139, 0.38)',
      badgeTextLight: '#475569',
      badgeTextDark: '#cbd5e1',
      dotColor: '#64748b',
      hasPulse: false,
    },
  },
};

/**
 * Single centralized semantic risk-token lookup.
 * Returns NO_DATA tokens whenever prediction data is absent or unrecognized.
 */
export function getRiskLevelConfig(
  level?: AlertSeverity | string | null,
  hasPrediction = true,
): RiskLevelConfig {
  const tier = parseBackendRiskLevel(level, hasPrediction);
  return RISK_TOKEN_TABLE[tier];
}
