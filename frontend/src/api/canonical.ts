/** Canonical backend API used by the production dashboard. */

import { request } from './client';
import { CanonicalRiskTier, parseBackendRiskLevel } from '../lib/riskLevelConfig';

export interface CanonicalRegion {
  region_id: string;
  name: string;
  district: string;
  latitude: number;
  longitude: number;
  elevation_m?: number | null;
}

export interface CanonicalPrediction {
  region_id: string;
  generated_at: string;
  forecast_valid_until: string;
  flood_probability: number;
  risk_level: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  model_version: string;
}

export interface CanonicalRegionListResponse {
  regions: CanonicalRegion[];
  total_regions: number;
}

export interface CanonicalPredictionResponse {
  generated_at: string;
  total_regions: number;
  predictions_available: number;
  predictions_unavailable: number;
  predictions: CanonicalPrediction[];
  unavailable_regions: Array<{
    region_id: string;
    error_type: string;
    message: string;
  }>;
}

export interface ModelInfoResponse {
  prediction_mode: 'baseline' | 'ml';
  model_type: string;
  model_version: string;
  status: 'available' | 'unavailable';
}

export interface CanonicalMapPrediction {
  region_id: string;
  region_name: string;
  district: string;
  elevation_m?: number | null;
  risk_level: CanonicalRiskTier;
  has_prediction: boolean;
  flood_probability: number | null;
  timestamp: string | null;
  forecast_valid_until: string | null;
  coordinates: [number, number];
  model_version: string | null;
  unavailable_reason: string | null;
  freshness: 'current' | 'expired';
  device_clock_skew_minutes: number | null;
  server_now_ms?: number | null;
  server_received_at_ms?: number | null;
  is_mock: false;
}

export interface FreshnessResult {
  freshness: 'current' | 'expired';
  device_clock_skew_minutes: number | null;
}

/** Pure server-time freshness derivation. Invalid or missing expiry stays current and is never guessed as expired. */
export function deriveFreshness(
  forecastValidUntil: string | null | undefined,
  serverNowMs: number,
  deviceNowMs: number | null = null,
): FreshnessResult {
  const expiresAt = forecastValidUntil ? Date.parse(forecastValidUntil) : Number.NaN;
  return {
    freshness: Number.isFinite(expiresAt) && expiresAt <= serverNowMs ? 'expired' : 'current',
    device_clock_skew_minutes:
      deviceNowMs === null ? null : Math.abs(deviceNowMs - serverNowMs) / 60_000,
  };
}

/** Returns the forecast validity fraction using a server-time reference. */
export function forecastValidityProgress(
  generatedAt: string | null | undefined,
  validUntil: string | null | undefined,
  serverNowMs: number,
): number | null {
  const start = generatedAt ? Date.parse(generatedAt) : Number.NaN;
  const end = validUntil ? Date.parse(validUntil) : Number.NaN;
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  return Math.max(0, Math.min(1, (serverNowMs - start) / (end - start)));
}

/** Advances the server clock by elapsed monotonic client time; it never trusts a device clock timestamp as the server time. */
export function estimateServerNow(serverAtFetchMs: number, clientAtFetchMs: number, clientNowMs: number): number {
  return serverAtFetchMs + Math.max(0, clientNowMs - clientAtFetchMs);
}

export async function getCanonicalRegions(signal?: AbortSignal) {
  return request<CanonicalRegionListResponse>('/api/v1/regions', { signal });
}

export async function getCanonicalPredictions(
  signal?: AbortSignal,
  onServerDate?: (serverDateMs: number | null) => void,
) {
  return request<CanonicalPredictionResponse>('/api/v1/predictions', {
    signal,
    onResponseHeaders: (headers) => {
      const value = headers.get('date');
      const parsed = value ? Date.parse(value) : Number.NaN;
      onServerDate?.(Number.isFinite(parsed) ? parsed : null);
    },
  });
}

export interface DatabaseHealthResponse {
  status: 'ok' | 'error';
  database: 'connected' | 'disconnected';
  message?: string;
}

export function getDatabaseHealth(signal?: AbortSignal) {
  return request<DatabaseHealthResponse>('/api/v1/health/db', { signal, timeoutMs: 8_000 });
}

export async function getModelInfo(signal?: AbortSignal) {
  return request<ModelInfoResponse>('/api/v1/predict/model/info', { signal });
}

/**
 * Joins ALL canonical backend regions from `/api/v1/regions` with available predictions
 * and unavailable entries from `/api/v1/predictions` using normalized `region_id`.
 *
 * Regions without an available prediction receive an explicit neutral `NO_DATA` state
 * (`has_prediction: false`, `flood_probability: null`) and are NEVER treated as `LOW`.
 */
export async function getCanonicalMapPredictions(signal?: AbortSignal): Promise<CanonicalMapPrediction[]> {
  let serverDateMs: number | null = null;
  const [regionResponse, predictionResponse] = await Promise.all([
    getCanonicalRegions(signal),
    getCanonicalPredictions(signal, (value) => {
      serverDateMs = value;
    }),
  ]);
  const referenceNow = serverDateMs ?? Date.now();
  const deviceNowMs = Date.now();
  const serverReceivedAtMs = serverDateMs === null ? null : deviceNowMs;

  const predictionsById = new Map<string, CanonicalPrediction>();
  for (const prediction of predictionResponse.predictions) {
    const key = prediction.region_id.trim();
    if (key) predictionsById.set(key, prediction);
  }

  const unavailableById = new Map<string, { error_type: string; message: string }>();
  for (const item of predictionResponse.unavailable_regions ?? []) {
    const key = item.region_id.trim();
    if (key) unavailableById.set(key, item);
  }

  return regionResponse.regions.map((region) => {
    const key = region.region_id.trim();
    const prediction = predictionsById.get(key);
    const unavailable = unavailableById.get(key);

    if (prediction) {
      const tier = parseBackendRiskLevel(prediction.risk_level, true);
      const hasPrediction = tier !== 'NO_DATA';
      const prob = Number(prediction.flood_probability);
      const freshness = deriveFreshness(prediction.forecast_valid_until, referenceNow, serverDateMs === null ? null : deviceNowMs);

      return {
        region_id: region.region_id,
        region_name: region.name,
        district: region.district,
        elevation_m: region.elevation_m,
        risk_level: tier,
        has_prediction: hasPrediction,
        flood_probability: hasPrediction && !Number.isNaN(prob) ? prob : null,
        timestamp: prediction.generated_at,
        forecast_valid_until: prediction.forecast_valid_until,
        coordinates: [region.longitude, region.latitude] as [number, number],
        model_version: prediction.model_version,
        unavailable_reason: hasPrediction ? null : 'Invalid backend risk level',
        freshness: freshness.freshness,
        device_clock_skew_minutes: freshness.device_clock_skew_minutes,
        server_now_ms: serverDateMs,
        server_received_at_ms: serverReceivedAtMs,
        is_mock: false as const,
      };
    }

    return {
      region_id: region.region_id,
      region_name: region.name,
      district: region.district,
      elevation_m: region.elevation_m,
      risk_level: 'NO_DATA' as const,
      has_prediction: false,
      flood_probability: null,
      timestamp: null,
      forecast_valid_until: null,
      coordinates: [region.longitude, region.latitude] as [number, number],
      model_version: null,
      unavailable_reason:
        unavailable?.message || 'No persisted prediction available for this region',
      freshness: 'current',
      device_clock_skew_minutes: serverDateMs === null ? null : Math.abs(deviceNowMs - serverDateMs) / 60_000,
      server_now_ms: serverDateMs,
      server_received_at_ms: serverReceivedAtMs,
      is_mock: false as const,
    };
  });
}
