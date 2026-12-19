# FloodGuard Training Data Audit

Audit date: 2026-12-17  
Scope: `backend/data/processed/assam_flood_ml_ready_FINAL.csv`, `assam_flood_ml_ready_ground_truth.csv`, model metadata, and training configuration.

## Findings

| Check | Result | Meaning |
|---|---:|---|
| Canonical regions represented | 180 | Matches the Assam circle target |
| Rows in each processed dataset | 92,340 | 513 daily records per region |
| Date range | 2024-05-01 to 2025-09-25 | Matches the broad training period |
| Duplicate `(region_id, timestamp)` rows | 0 | Panel key is unique |
| Missing values | 0 | No nulls in the processed feature matrix |
| Positive labels | 329 / 92,340 (0.356%) | Extremely imbalanced target |
| Regions with positive labels | 21 / 180 | Positives are spatially concentrated |
| Positive dates | 62 | Positives occur in event clusters |
| FINAL vs ground-truth file | Identical | They are not independent datasets |
| Row-level evidence/source field | Missing | Label provenance cannot be audited from the matrix |
| Dataset generator | `src/ml/build_ground_truth_dataset.py`, `src/ml/data_pipeline.py` | Current CSV is generated, not imported from a raw evidence table |
| Rainfall generation | `np.random` synthetic values | Weather values are not historical observations from Open-Meteo/ERA5 |
| Future-feature check | `forecast_rainfall_6h` uses `shift(-1)` | It uses a future daily value during feature construction |

## Blocking concerns

### 1. Ground-truth provenance is not represented in the matrix

The label definition document requires empirical evidence tied to a revenue circle and date. The processed CSV contains only the binary label and feature columns. It does not include an evidence identifier, source type, bulletin/map reference, or label confidence. The label cannot therefore be independently audited row by row.

This does not prove the labels are false. It means the dataset is not yet sufficiently traceable for production ML claims.

### 2. The current "ground-truth" builder does not produce ground truth

The source code is decisive here. `src/ml/build_ground_truth_dataset.py` contains a hard-coded list of event intervals, then generates rainfall with `np.random`. For rows inside those intervals it samples rainfall around 85 mm; for other rows it samples a lower exponential distribution. It then writes the same generated frame to both `assam_flood_ml_ready_ground_truth.csv` and `assam_flood_ml_ready_FINAL.csv`.

The alternate `src/ml/data_pipeline.py` path also creates `flood_occurred` as `(rainfall_24h > 50)` and creates historical forecast values from `shift(-1) * 0.8`. It is therefore a prototype/weather-pipeline generator, not an evidence-labeling pipeline.

Therefore the current labels are synthetic event-window labels, and the rainfall features are generated partly from the label itself. The source names in the hard-coded list are comments/strings; there is no downloaded bulletin, gauge record, satellite scene, URL, report identifier, or row-level join proving those observations. The files must not be described as confirmed ASDMA/CWC/ISRO ground truth until that evidence register exists.

### 3. Metadata is inconsistent with the actual dataset

`models/model_version_metadata.yaml` describes the final dataset as 3,662 rows, while the current file contains 92,340 rows. The metadata and artifact lineage must be regenerated from the exact dataset used for the final model.

### 4. Extreme class imbalance makes accuracy unsuitable

Only 329 rows are positive. A model can achieve very high accuracy while missing useful flood events. Precision, recall, F1, PR-AUC, Brier score, calibration, false-alert rate, and event-level recall must be the primary evaluation measures.

### 5. Training code has a split mismatch and future-feature leakage

`backend/train_both_datasets.py` uses random train/validation/test splits. `src/ml/train_real_model.py` has a chronological split, but the generated `forecast_rainfall_6h` feature is built from `groupby(...).shift(-1)`, i.e. a future daily rainfall value. That feature cannot be used for a live nowcast unless it is replaced with a real forecast available at prediction time. Event windows also need grouping/embargo so the same flood wave is not represented across evaluation boundaries.

### 6. Current production inference is not this trained model

Production remains on `PREDICTION_MODE=baseline` and `baseline-v1`. The live baseline is deterministic and explicitly documented as a prototype, not a validated flood model. The trained artifacts have not been approved for production inference by this audit.

## Required gates before ML mode

1. Replace the generated panel with raw, versioned evidence tables: bulletin/gauge/satellite record ID, source URL/file hash, geometry mapping, observation time, and confidence.
2. Define the operational target precisely (for example, flood in the next 6 hours), then create labels strictly after the feature cutoff.
3. Recompute historical weather features from archived observations and use only forecasts that would have existed at each cutoff; remove the `shift(-1)` feature.
4. Rebuild with provenance and event-group identifiers; keep unresolved rows separate rather than silently treating them as dry.
5. Train with chronological, event-grouped validation and a held-out test period.
6. Recompute metadata, metrics, and SHA-256 hashes from the exact artifact and dataset.
7. Verify live feature parity, especially forecast rainfall, water level, and static region features.
8. Integrate behind shadow mode while retaining `baseline-v1` rollback; promote only after calibration and false-alert review.

## Current decision

`PREDICTION_MODE=ml` must remain disabled. The full 180-region baseline rollout can continue as a data-pipeline demonstration, but its probabilities must not be presented as validated real-world accuracy. The current generated CSVs are suitable only for pipeline smoke tests, not for claiming predictive accuracy.
