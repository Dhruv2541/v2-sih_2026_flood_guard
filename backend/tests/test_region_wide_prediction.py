"""Tests for read-only persisted prediction collection endpoint."""

from datetime import datetime, timezone, timedelta
from decimal import Decimal
from unittest.mock import MagicMock

from fastapi.testclient import TestClient

from app.database.connection import get_db
from app.main import app
from app.models.prediction import Prediction
from app.models.region import Region

client = TestClient(app)


def _region(region_id: str) -> Region:
    return Region(region_id=region_id, name=region_id, district="Test", latitude=26.0, longitude=91.0)


def _prediction(region_id: str, probability: str, generated_at: datetime) -> Prediction:
    return Prediction(
        region_id=region_id,
        generated_at=generated_at,
        forecast_valid_until=generated_at + timedelta(hours=6),
        flood_probability=Decimal(probability),
        risk_level="low",
        model_version="baseline-v1",
        is_fallback=False,
    )


def _override(session):
    app.dependency_overrides[get_db] = lambda: session


def teardown_function():
    app.dependency_overrides.clear()


def test_collection_reads_persisted_predictions_without_generation():
    session = MagicMock()
    region = _region("R1")
    prediction = _prediction("R1", "0.001", datetime(2026, 12, 17, 7, tzinfo=timezone.utc))
    session.scalars.side_effect = [MagicMock(all=MagicMock(return_value=[region])), MagicMock(all=MagicMock(return_value=[prediction]))]
    _override(session)

    response = client.get("/api/v1/predictions")

    assert response.status_code == 200
    assert response.json()["predictions_available"] == 1
    assert response.json()["predictions"][0]["risk_level"] == "LOW"
    session.commit.assert_not_called()


def test_collection_reports_regions_without_persisted_prediction():
    session = MagicMock()
    session.scalars.side_effect = [MagicMock(all=MagicMock(return_value=[_region("R1")])), MagicMock(all=MagicMock(return_value=[]))]
    _override(session)

    response = client.get("/api/v1/predictions")

    assert response.status_code == 200
    data = response.json()
    assert data["predictions_available"] == 0
    assert data["predictions_unavailable"] == 1
    assert data["unavailable_regions"][0]["error_type"] == "NoPersistedPredictionError"
    session.commit.assert_not_called()


def test_collection_does_not_call_model_factory(monkeypatch):
    session = MagicMock()
    session.scalars.side_effect = [MagicMock(all=MagicMock(return_value=[])), MagicMock(all=MagicMock(return_value=[]))]
    _override(session)
    called = MagicMock()
    monkeypatch.setattr("app.api.endpoints.predictions.get_model_info", called)

    response = client.get("/api/v1/predictions")

    assert response.status_code == 200
    called.assert_not_called()
