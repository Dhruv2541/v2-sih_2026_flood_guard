# Historical Evidence Source Readiness

Audit status: 2026-12-17

## Local files inspected

| File | Available information | Suitable for six-hour circle labels? |
|---|---|---|
| `data/assam_flood_events_2018_2025_verified.csv` | Yearly statewide totals: population, crop area, deaths, villages, districts | No; no circle, event timestamp, or inundation geometry |
| `data/assam_flood_proof_sources.csv` | URLs and descriptions for official reports/maps | No; it is an index, not the underlying evidence |
| `backend/data/historical_flood_data.csv` | Synthetic city-level demo rows | No; wrong geography and no verified event label |
| `backend/data/processed/assam_flood_ml_ready_ground_truth.csv` | Generated daily panel | No; synthetic labels/features and no provenance |
| `data/raw/real_weather_panel_raw.csv` | 92,340 rows, 180 regions, 513 dates, `timestamp`/`rainfall_24h` | Yes for historical rainfall features; no for flood labels, source metadata, or forecast reconstruction |
| `data/raw/historical_forecast_records.csv` | Schema exists but currently 0 rows | No; forecast history still missing |

## Consequence

The repository now has a usable historical rainfall panel, but it is **daily** (`YYYY-MM-DD`). Daily rainfall cannot by itself support a defensible six-hour target. The repository also still lacks the source records required to create `evidence_id`, `source_record`, and `event_id` for every label. The yearly totals must remain contextual documentation; they must not be expanded into circle-level or six-hour labels.

## Required acquisition package

For the six-hour target, add a versioned raw package outside the processed CSV directory containing:

1. ASDMA daily reports for the selected historical period, preferably with affected revenue-circle names and report dates.
2. CWC gauge observations with UTC timestamps, station IDs, danger levels, and a reviewed station-to-circle influence mapping.
3. Satellite inundation products with acquisition timestamps and geospatial footprints, where available.
4. Historical weather/forecast snapshots that existed at each feature cutoff.
5. A reviewed circle-name-to-`region_id` mapping and an event-wave ID register.

The currently supplied `historical_forecast_records.csv` has the right column shape but zero rows, so it does not yet provide archived six-hour forecasts.

Until that package exists, the only defensible actions are pipeline validation, baseline comparison, and shadow instrumentation—not ML promotion.

