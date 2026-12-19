"""Fail-closed validation for a candidate FloodGuard training panel.

Usage:
    python src/ml/validate_training_dataset.py path/to/panel.csv

The current legacy CSV is expected to fail because it lacks evidence
provenance and uses the old same-day target. That failure is intentional.
"""

from __future__ import annotations

import argparse
from pathlib import Path

import pandas as pd

from training_contract import CONTRACT


def validate(path: Path) -> list[str]:
    errors: list[str] = []
    frame = pd.read_csv(path)

    missing = [column for column in CONTRACT.required_provenance_columns if column not in frame]
    if missing:
        errors.append("missing required provenance/target columns: " + ", ".join(missing))

    if {"region_id", "feature_cutoff"}.issubset(frame.columns):
        duplicate_count = int(frame.duplicated(["region_id", "feature_cutoff"]).sum())
        if duplicate_count:
            errors.append(f"duplicate region_id/feature_cutoff keys: {duplicate_count}")

    if frame.isna().any().any():
        errors.append("null values are present; resolve them explicitly before training")

    if "target_horizon_hours" in frame.columns:
        horizons = sorted(frame["target_horizon_hours"].dropna().unique().tolist())
        if horizons != [CONTRACT.target_horizon_hours]:
            errors.append(f"target_horizon_hours must be [{CONTRACT.target_horizon_hours}], found {horizons}")

    if CONTRACT.target_column in frame.columns:
        values = set(frame[CONTRACT.target_column].dropna().unique().tolist())
        if not values.issubset({0, 1}):
            errors.append(f"{CONTRACT.target_column} must contain only 0/1, found {sorted(values)}")

    return errors


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("dataset", type=Path)
    args = parser.parse_args()
    errors = validate(args.dataset)
    if errors:
        print("TRAINING DATASET REJECTED")
        for error in errors:
            print(f"- {error}")
        return 1
    print(f"TRAINING DATASET ACCEPTED: {args.dataset}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

