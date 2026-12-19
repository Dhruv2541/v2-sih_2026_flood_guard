"""Validate the reviewed raw evidence register before panel construction."""

from __future__ import annotations

import argparse
from pathlib import Path

import pandas as pd

from training_contract import TARGET_HORIZON_HOURS


REQUIRED = {
    "region_id", "feature_cutoff", "target_horizon_hours", "event_id",
    "evidence_id", "label", "source_type", "source_uri", "source_record",
    "spatial_match_method", "label_confidence", "review_status",
}
ALLOWED_LABELS = {0, 1, "0", "1", "unresolved"}
ALLOWED_STATUS = {"reviewed", "excluded"}


def validate(path: Path) -> list[str]:
    frame = pd.read_csv(path)
    errors: list[str] = []
    if frame.empty:
        errors.append("evidence register is empty")
    missing = sorted(REQUIRED - set(frame.columns))
    if missing:
        return ["missing columns: " + ", ".join(missing)]

    if frame[list(REQUIRED)].isna().any().any():
        errors.append("required evidence fields contain null values")
    if not frame["label"].isin(ALLOWED_LABELS).all():
        errors.append("label must be 0, 1, or unresolved")
    if not frame["target_horizon_hours"].eq(TARGET_HORIZON_HOURS).all():
        errors.append(f"target_horizon_hours must be {TARGET_HORIZON_HOURS}")
    if not frame["review_status"].isin(ALLOWED_STATUS).all():
        errors.append("only reviewed or excluded evidence rows may enter the register")
    if frame["label"].isin([1, "1"]).any():
        positives = frame[frame["label"].isin([1, "1"])]
        if (positives["event_id"].astype(str).str.strip() == "").any():
            errors.append("positive labels require event_id")
    if frame.duplicated(["region_id", "feature_cutoff", "target_horizon_hours"]).any():
        errors.append("duplicate region/cutoff/horizon keys")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("register", type=Path)
    args = parser.parse_args()
    errors = validate(args.register)
    if errors:
        print("EVIDENCE REGISTER REJECTED")
        for error in errors:
            print(f"- {error}")
        return 1
    print(f"EVIDENCE REGISTER ACCEPTED: {args.register}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

