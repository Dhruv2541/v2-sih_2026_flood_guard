/**
 * FloodGuard Map Region Adapter & Presentation Layer
 *
 * Delegates all risk-level parsing and presentation tokens to the single
 * centralized registry in `riskLevelConfig.ts`.
 *
 * CRITICAL BUSINESS RULES:
 * 1. The frontend must NOT calculate risk levels (e.g. probability > 0.7 -> HIGH).
 * 2. Risk level comes authoritatively from the backend (`risk_level` field).
 * 3. Regions without an available prediction resolve strictly to `NO_DATA`
 *    and are NEVER treated as `LOW`.
 */

import { BackendRegionPrediction } from '../types';
import {
  CanonicalRiskTier,
  getRiskLevelConfig,
  parseBackendRiskLevel,
} from './riskLevelConfig';

export const ASSAM_DISTRICT_COORDINATES: Record<string, [number, number]> = {
  dhemaji: [94.5822, 27.4812],
  majuli: [94.2238, 26.9634],
  lakhimpur: [94.1044, 27.2346],
  dibrugarh: [94.912, 27.4728],
  tinsukia: [95.3468, 27.4922],
  barpeta: [91.0044, 26.3216],
  cachar: [92.7789, 24.8333],
  kamrup: [91.7362, 26.1445],
  'kamrup metropolitan': [91.7362, 26.1445],
  morigaon: [92.3432, 26.2574],
  nagaon: [92.6841, 26.3464],
  goalpara: [90.6247, 26.1772],
  dhubri: [89.9723, 26.0207],
  sivasagar: [94.6318, 26.9826],
  jorhat: [94.2167, 26.7509],
  golaghat: [93.9667, 26.5167],
  sonitpur: [92.7936, 26.6528],
  biswanath: [93.1539, 26.7323],
  nalbari: [91.4429, 26.4445],
  baksa: [91.3547, 26.6432],
  chirang: [90.4853, 26.5417],
  kokrajhar: [90.2714, 26.4014],
  bongaigaon: [90.5562, 26.4788],
  darrang: [92.0289, 26.4526],
  udalguri: [92.0967, 26.7452],
  hojai: [92.8622, 26.0022],
  'karbi anglong': [93.3667, 26.0],
  'west karbi anglong': [92.5186, 25.8647],
  'dima hasao': [93.0333, 25.1667],
  karimganj: [92.3592, 24.8649],
  hailakandi: [92.5647, 24.6833],
  'south salmara-mankachar': [89.8732, 25.6881],
  charaideo: [94.8622, 26.9389],
  bajali: [91.1738, 26.5878],
  tamulpur: [91.5647, 26.6342],
};

export function resolveRegionCoordinates(nameOrId?: string): [number, number] {
  if (!nameOrId) return [92.94, 26.2];
  const normalized = nameOrId.toLowerCase().trim().replace(/district|island/gi, '').trim();

  for (const [key, coords] of Object.entries(ASSAM_DISTRICT_COORDINATES)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return coords;
    }
  }

  return [92.94, 26.2];
}

export interface MapRiskPresentation {
  tier: CanonicalRiskTier;
  color: string;
  strokeColor: string;
  strokeWidth: number;
  dashArray?: string;
  fillOpacity: number;
  radius: number;
  markerClassName: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  dotColor: string;
  label: string;
  shortLabel: string;
  hasPulse: boolean;
}

/**
 * Pure presentation styling resolver backed by the centralized `riskLevelConfig` tokens.
 */
export function getMapRiskPresentation(
  riskLevel?: string | null,
  hasPrediction = true,
  isDark = false,
): MapRiskPresentation {
  const config = getRiskLevelConfig(riskLevel, hasPrediction);
  const { map } = config;

  return {
    tier: config.tier,
    color: isDark ? map.fillDark : map.fillLight,
    strokeColor: isDark ? map.strokeDark : map.strokeLight,
    strokeWidth: map.strokeWidth,
    dashArray: map.dashArray,
    fillOpacity: map.fillOpacity,
    radius: map.radius,
    markerClassName: map.markerClassName,
    badgeBg: map.badgeBg,
    badgeBorder: map.badgeBorder,
    badgeText: isDark ? map.badgeTextDark : map.badgeTextLight,
    dotColor: map.dotColor,
    label: config.tier === 'NO_DATA' ? 'NO DATA' : config.tier,
    shortLabel: config.shortLabel,
    hasPulse: map.hasPulse,
  };
}

/**
 * Normalizes an incoming raw backend prediction/region record into a validated
 * `BackendRegionPrediction`. Missing predictions become `NO_DATA` with `null`
 * probability—never coerced to `LOW` or `0.0%`.
 */
export function normalizeBackendPrediction(raw: Record<string, unknown>): BackendRegionPrediction {
  const region_name = String(
    raw.region_name || raw.name || raw.district || raw.location || 'Unknown Region',
  ).trim();

  const rawRisk = raw.risk_level ?? raw.hazard_level ?? raw.hazardLevel;
  const explicitNoPrediction =
    raw.has_prediction === false ||
    rawRisk === null ||
    rawRisk === undefined ||
    String(rawRisk).trim() === '' ||
    String(rawRisk).trim().toUpperCase() === 'NO_DATA';

  const tier = parseBackendRiskLevel(
    rawRisk ? String(rawRisk) : null,
    !explicitNoPrediction,
  );
  const has_prediction = tier !== 'NO_DATA';

  const flood_prob_raw = raw.flood_probability ?? raw.flood_prob ?? raw.floodProb;
  let flood_probability: number | null = null;
  if (has_prediction && flood_prob_raw !== null && flood_prob_raw !== undefined) {
    const numeric = Number(flood_prob_raw);
    if (!Number.isNaN(numeric)) {
      if (numeric <= 1 && numeric >= 0) {
        flood_probability = Number((numeric * 100).toFixed(1));
      } else {
        flood_probability = Number(numeric.toFixed(1));
      }
    }
  }

  const rainfall_24h =
    raw.rainfall_24h !== undefined && raw.rainfall_24h !== null
      ? Number(raw.rainfall_24h)
      : raw.rainfall_24h_mm !== undefined && raw.rainfall_24h_mm !== null
      ? Number(raw.rainfall_24h_mm)
      : undefined;

  const timestamp = raw.timestamp ? String(raw.timestamp) : null;
  const region_id = String(raw.region_id || raw.id || raw.sector_id || region_name.toLowerCase()).trim();

  let coordinates: [number, number] | undefined = undefined;
  if (Array.isArray(raw.coordinates) && raw.coordinates.length >= 2) {
    coordinates = [Number(raw.coordinates[0]), Number(raw.coordinates[1])];
  } else if (
    raw.coordinates &&
    typeof raw.coordinates === 'object' &&
    'lng' in raw.coordinates &&
    'lat' in raw.coordinates
  ) {
    const c = raw.coordinates as { lng: number; lat: number };
    coordinates = [Number(c.lng), Number(c.lat)];
  } else if (
    typeof raw.longitude === 'number' &&
    typeof raw.latitude === 'number'
  ) {
    coordinates = [raw.longitude, raw.latitude];
  } else {
    coordinates = resolveRegionCoordinates(region_name || region_id);
  }

  return {
    region_id,
    region_name,
    district: raw.district ? String(raw.district) : undefined,
    model_version: raw.model_version ? String(raw.model_version) : undefined,
    risk_level: tier,
    flood_probability,
    has_prediction,
    unavailable_reason: raw.unavailable_reason ? String(raw.unavailable_reason) : null,
    rainfall_24h,
    timestamp,
    coordinates,
    is_mock: Boolean(raw.is_mock || raw._isDevelopmentMock),
  };
}

/**
 * Isolated development mock prediction data for offline UI testing.
 */
export const DEFAULT_MOCK_MAP_PREDICTIONS: BackendRegionPrediction[] = [
  {
    region_id: 'dhemaji',
    region_name: 'Dhemaji',
    risk_level: 'HIGH',
    has_prediction: true,
    flood_probability: 87.6,
    rainfall_24h: 142.5,
    timestamp: new Date().toISOString(),
    coordinates: [94.5822, 27.4812],
    is_mock: true,
  },
  {
    region_id: 'majuli',
    region_name: 'Majuli Island',
    risk_level: 'HIGH',
    has_prediction: true,
    flood_probability: 81.2,
    rainfall_24h: 118.0,
    timestamp: new Date().toISOString(),
    coordinates: [94.2238, 26.9634],
    is_mock: true,
  },
  {
    region_id: 'lakhimpur',
    region_name: 'Lakhimpur',
    risk_level: 'MODERATE',
    has_prediction: true,
    flood_probability: 64.8,
    rainfall_24h: 88.5,
    timestamp: new Date().toISOString(),
    coordinates: [94.1044, 27.2346],
    is_mock: true,
  },
  {
    region_id: 'dibrugarh',
    region_name: 'Dibrugarh',
    risk_level: 'MODERATE',
    has_prediction: true,
    flood_probability: 52.4,
    rainfall_24h: 64.2,
    timestamp: new Date().toISOString(),
    coordinates: [94.912, 27.4728],
    is_mock: true,
  },
  {
    region_id: 'tinsukia',
    region_name: 'Tinsukia',
    risk_level: 'LOW',
    has_prediction: true,
    flood_probability: 24.1,
    rainfall_24h: 32.0,
    timestamp: new Date().toISOString(),
    coordinates: [95.3468, 27.4922],
    is_mock: true,
  },
  {
    region_id: 'barpeta',
    region_name: 'Barpeta',
    risk_level: 'CRITICAL',
    has_prediction: true,
    flood_probability: 94.2,
    rainfall_24h: 185.0,
    timestamp: new Date().toISOString(),
    coordinates: [91.0044, 26.3216],
    is_mock: true,
  },
  {
    region_id: 'cachar',
    region_name: 'Cachar',
    risk_level: 'LOW',
    has_prediction: true,
    flood_probability: 18.5,
    rainfall_24h: 22.4,
    timestamp: new Date().toISOString(),
    coordinates: [92.7789, 24.8333],
    is_mock: true,
  },
];
