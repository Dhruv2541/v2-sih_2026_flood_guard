"""Shared contract for the six-hour FloodGuard training target.

This module is deliberately independent of the production prediction mode. It
defines what a dataset must contain before a trained model can be considered
for shadow evaluation.
"""

from __future__ import annotations

from dataclasses import dataclass


TARGET_HORIZON_HOURS = 6
TARGET_COLUMN = "flood_occurred_next_6h"

REQUIRED_PROVENANCE_COLUMNS = (
    "region_id",
    "feature_cutoff",
    "target_horizon_hours",
    "event_id",
    "evidence_id",
    "source_type",
    "source_uri",
    "source_record",
    "label_confidence",
    "review_status",
    TARGET_COLUMN,
)

# This feature was generated from a future row in the legacy builder. A live
# model may use it only when it comes from an archived forecast issued at the
# feature cutoff, never from an observed future value.
PROHIBITED_LEGACY_FEATURES = ("future_shift_derived",)


@dataclass(frozen=True)
class TrainingContract:
    target_column: str = TARGET_COLUMN
    target_horizon_hours: int = TARGET_HORIZON_HOURS
    required_provenance_columns: tuple[str, ...] = REQUIRED_PROVENANCE_COLUMNS


CONTRACT = TrainingContract()

