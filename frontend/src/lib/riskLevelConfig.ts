import { CircleAlert, TriangleAlert, ShieldCheck, type LucideIcon } from 'lucide-react';
import type { AlertSeverity } from '../types';

export type RiskAnimationVariant = 'critical' | 'high' | 'moderate' | 'low';

export interface RiskLevelConfig {
  tier: AlertSeverity;
  label: string;
  shortLabel: string;
  statusLine: string;
  badgeBg: string;
  borderClass: string;
  glowClass: string;
  accentText: string;
  barColor: string;
  cardBg: string;
  icon: LucideIcon;
  animationVariant: RiskAnimationVariant;
}

/**
 * Pure presentation mapper for backend-authoritative risk_level values.
 * Never calculates or overrides risk classifications.
 */
export function getRiskLevelConfig(level?: AlertSeverity | string | null): RiskLevelConfig {
  const norm = level?.toUpperCase();

  if (norm === 'CRITICAL' || norm === 'SEVERE') {
    return {
      tier: 'CRITICAL',
      label: 'CRITICAL FLOOD RISK',
      shortLabel: 'Critical',
      statusLine: 'Severe probability tier — immediate preparedness recommended',
      badgeBg: 'bg-red-600 text-white',
      borderClass: 'border-red-300 dark:border-red-500/45',
      glowClass: 'shadow-[0_12px_32px_-12px_rgba(220,38,38,0.26)]',
      accentText: 'text-red-600 dark:text-red-400',
      barColor: 'bg-red-600 dark:bg-red-500',
      cardBg: 'bg-white dark:bg-[#0d1421]',
      icon: CircleAlert,
      animationVariant: 'critical',
    };
  }

  if (norm === 'HIGH') {
    return {
      tier: 'HIGH',
      label: 'HIGH FLOOD RISK',
      shortLabel: 'High',
      statusLine: 'Elevated probability tier — monitor official ASDMA bulletins closely',
      badgeBg: 'bg-orange-600 text-white',
      borderClass: 'border-orange-300 dark:border-orange-500/45',
      glowClass: 'shadow-[0_12px_32px_-12px_rgba(234,88,12,0.22)]',
      accentText: 'text-orange-600 dark:text-orange-400',
      barColor: 'bg-orange-600 dark:bg-orange-500',
      cardBg: 'bg-white dark:bg-[#0d1421]',
      icon: TriangleAlert,
      animationVariant: 'high',
    };
  }

  if (norm === 'MODERATE') {
    return {
      tier: 'MODERATE',
      label: 'MODERATE FLOOD WATCH',
      shortLabel: 'Moderate',
      statusLine: 'Advisory watch — keep local drainage and river levels in view',
      badgeBg: 'bg-amber-500 text-slate-950',
      borderClass: 'border-amber-300 dark:border-amber-500/40',
      glowClass: 'shadow-[0_12px_30px_-14px_rgba(217,119,6,0.2)]',
      accentText: 'text-amber-700 dark:text-amber-400',
      barColor: 'bg-amber-500 dark:bg-amber-400',
      cardBg: 'bg-white dark:bg-[#0d1421]',
      icon: TriangleAlert,
      animationVariant: 'moderate',
    };
  }

  return {
    tier: 'LOW',
    label: 'LOW FLOOD RISK',
    shortLabel: 'Low',
    statusLine: 'Baseline conditions — routine 60-minute hydrological telemetry',
    badgeBg: 'bg-teal-600 text-white',
    borderClass: 'border-teal-300/90 dark:border-teal-500/35',
    glowClass: 'shadow-[0_12px_30px_-14px_rgba(13,148,136,0.18)]',
    accentText: 'text-teal-700 dark:text-teal-400',
    barColor: 'bg-teal-600 dark:bg-teal-400',
    cardBg: 'bg-white dark:bg-[#0d1421]',
    icon: ShieldCheck,
    animationVariant: 'low',
  };
}
