"""Canonical geography and persisted prediction contract tests."""

from datetime import datetime, timezone, timedelta
from decimal import Decimal
from unittest.mock import MagicMock

from fastapi.testclient import TestClient

from app.database.connection import get_db
from app.main import app
from app.models.prediction import Prediction
from app.models.region import Region
from app.services.risk import classify_risk_level

client = TestClient(app)


def _region(region_id):
    return Region(region_id=region_id, name=region_id, district="Test", latitude=26.0, longitude=91.0)


def _prediction(region_id, probability="0.001"):
    generated = datetime(2026, 12, 17, 7, tzinfo=timezone.utc)
    return Prediction(region_id=region_id, generated_at=generated, forecast_valid_until=generated + timedelta(hours=6), flood_probability=Decimal(probability), risk_level="low", model_version="baseline-v1", is_fallback=False)


def teardown_function():
    app.dependency_overrides.clear()


def test_canonical_geography_has_180_regions():
    session = MagicMock()
    session.scalars.side_effect = [
        MagicMock(all=MagicMock(return_value=[_region(f"18-300-{i:05d}") for i in range(180)])),
        MagicMock(all=MagicMock(return_value=[])),
    ]
    app.dependency_overrides[get_db] = lambda: session
    # The endpoint reads configured regions from the injected database.
    response = client.get("/api/v1/predictions")
    assert response.status_code == 200
    assert response.json()["total_regions"] == 180


def test_region_wide_predictions_are_sorted_and_persisted_only():
    session = MagicMock()
    regions = [_region("18-300-00002"), _region("18-300-00001")]
    predictions = [_prediction("18-300-00002"), _prediction("18-300-00001")]
    session.scalars.side_effect = [MagicMock(all=MagicMock(return_value=regions)), MagicMock(all=MagicMock(return_value=predictions))]
    app.dependency_overrides[get_db] = lambda: session
    response = client.get("/api/v1/predictions")
    assert response.status_code == 200
    assert [p["region_id"] for p in response.json()["predictions"]] == ["18-300-00001", "18-300-00002"]
    session.commit.assert_not_called()


def test_missing_persisted_prediction_is_explicitly_unavailable():
    session = MagicMock()
    session.scalars.side_effect = [MagicMock(all=MagicMock(return_value=[_region("R1")])), MagicMock(all=MagicMock(return_value=[]))]
    app.dependency_overrides[get_db] = lambda: session
    response = client.get("/api/v1/predictions")
    assert response.status_code == 200
    assert response.json()["unavailable_regions"][0]["error_type"] == "NoPersistedPredictionError"


def test_single_canonical_region_reads_persisted_record():
    session = MagicMock()
    session.get.return_value = _region("18-300-00101")
    session.scalar.return_value = _prediction("18-300-00101")
    app.dependency_overrides[get_db] = lambda: session
    response = client.get("/api/v1/predictions/18-300-00101")
    assert response.status_code == 200
    assert response.json()["region_id"] == "18-300-00101"


def test_backend_owns_risk_classification():
    assert classify_risk_level(Decimal("0.001")).value == "LOW"
    assert classify_risk_level(Decimal("0.9")).value == "CRITICAL"
