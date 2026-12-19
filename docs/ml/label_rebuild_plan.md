# ML Label Rebuild Plan

Status: contract selected; six-hour target; no production model change

## Objective

Build a traceable panel for the 180 Assam Revenue Circles where each feature cutoff predicts whether flooding will occur in the following **6 hours**. Every positive label must be reproducible from an evidence record. Every negative label must be marked as observed dry, not merely “no report found”.

## Evidence register required for each label

| Field | Requirement |
|---|---|
| `region_id` | Canonical `object_id` from `backend/data/assam_circles.json` |
| `observation_time` | UTC timestamp or date and original timezone |
| `target_horizon_hours` | Must be `6` |
| `label` | `1`, `0`, or `unresolved` |
| `event_id` | Stable ID shared by all rows in one flood wave |
| `source_type` | `ASDMA`, `CWC`, `ISRO/Bhuvan`, `Sentinel-1`, or other approved source |
| `source_uri` | Direct bulletin, dataset, or scene URL |
| `source_hash` | SHA-256 of downloaded source file where applicable |
| `source_record` | Page/table/row/gauge identifier inside the source |
| `spatial_match_method` | Exact circle, polygon intersection, or documented nearest-gauge rule |
| `label_confidence` | `high`, `medium`, or `low` |
| `review_status` | `unreviewed`, `reviewed`, or `excluded` |

## Source starting points

- ASDMA publishes daily Assam flood situation reports through its official flood-report page and PDF archive.
- CWC publishes river-gauge and extreme-flood reports; a gauge breach must be mapped to a circle using a documented influence rule, not copied as a circle label automatically.
- ISRO/Bhuvan/Sentinel-1 products require scene date, footprint, processing version, and polygon-to-circle intersection evidence.

## Feature cutoff rule

For a prediction issued at time `t`, features may use data available at or before `t`. A label for the next `H` hours may use evidence in `(t, t + H]`. The current generator violates this rule because `forecast_rainfall_6h` is created from the next daily row with `shift(-1)`; that feature must be removed or replaced with an archived forecast issued at `t`.

## Split rule

Split by time first, then keep all rows belonging to the same `event_id` in one split. Apply an event-duration embargo around split boundaries. Report row-level and event-level precision, recall, PR-AUC, Brier score, calibration, false-alert rate, and lead-time distribution. Accuracy alone is not an acceptance criterion.

## Acceptance gates

1. No positive row without a valid evidence register reference.
2. No negative row labeled solely because a report was absent.
3. No future-derived feature at the prediction cutoff.
4. No event overlap across train, validation, and test.
5. Exact dataset/artifact hashes recorded in model metadata.
6. Shadow evaluation against the current `baseline-v1` before any production switch.

