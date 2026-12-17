/** Canonical backend API used by the production dashboard. */

import { request } from './client';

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

export interface CanonicalMapPrediction {
  region_id: string;
  region_name: string;
  district: string;
  elevation_m?: number | null;
  risk_level: CanonicalPrediction['risk_level'];
  flood_probability: number;
  timestamp: string;
  forecast_valid_until: string;
  coordinates: [number, number];
  model_version: string;
  is_mock: false;
}

export async function getCanonicalRegions(signal?: AbortSignal) {
  return request<CanonicalRegionListResponse>('/api/v1/regions', { signal });
}

export async function getCanonicalPredictions(signal?: AbortSignal) {
  return request<CanonicalPredictionResponse>('/api/v1/predictions', { signal });
}

/**
 * Joins backend predictions with backend region metadata for map rendering.
 * No marker is created for a region without a backend prediction.
 */
export async function getCanonicalMapPredictions(signal?: AbortSignal): Promise<CanonicalMapPrediction[]> {
  const [regionResponse, predictionResponse] = await Promise.all([
    getCanonicalRegions(signal),
    getCanonicalPredictions(signal),
  ]);

  const regionsById = new Map(regionResponse.regions.map((region) => [region.region_id, region]));

  return predictionResponse.predictions.flatMap((prediction) => {
    const region = regionsById.get(prediction.region_id);
    if (!region) return [];

    return [{
      region_id: region.region_id,
      region_name: region.name,
      district: region.district,
      elevation_m: region.elevation_m,
      risk_level: prediction.risk_level,
      flood_probability: Number(prediction.flood_probability),
      timestamp: prediction.generated_at,
      forecast_valid_until: prediction.forecast_valid_until,
      coordinates: [region.longitude, region.latitude] as [number, number],
      model_version: prediction.model_version,
      is_mock: false as const,
    }];
  });
}
