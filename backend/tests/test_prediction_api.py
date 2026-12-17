"""Tests for the read-only single-region prediction endpoint."""

from datetime import datetime, timezone, timedelta
from decimal import Decimal
from unittest.mock import MagicMock

from fastapi.testclient import TestClient

from app.database.connection import get_db
from app.main import app
from app.models.prediction import Prediction
from app.models.region import Region

client = TestClient(app)


def _region(region_id="R1"):
    return Region(region_id=region_id, name=region_id, district="Test", latitude=26.0, longitude=91.0)


def _prediction(region_id="R1"):
    generated = datetime(2026, 12, 17, 7, tzinfo=timezone.utc)
    return Prediction(region_id=region_id, generated_at=generated, forecast_valid_until=generated + timedelta(hours=6), flood_probability=Decimal("0.001"), risk_level="low", model_version="baseline-v1", is_fallback=False)


def teardown_function():
    app.dependency_overrides.clear()


def test_single_region_returns_latest_persisted_prediction_only():
    session = MagicMock()
    session.get.return_value = _region()
    session.scalar.return_value = _prediction()
    app.dependency_overrides[get_db] = lambda: session

    response = client.get("/api/v1/predictions/R1")

    assert response.status_code == 200
    assert response.json()["region_id"] == "R1"
    assert response.json()["risk_level"] == "LOW"
    session.commit.assert_not_called()


def test_single_region_without_persisted_prediction_is_404():
    session = MagicMock()
    session.get.return_value = _region()
    session.scalar.return_value = None
    app.dependency_overrides[get_db] = lambda: session

    response = client.get("/api/v1/predictions/R1")

    assert response.status_code == 404
    assert "No persisted prediction" in response.json()["detail"]
    session.commit.assert_not_called()


def test_single_region_unknown_region_is_404():
    session = MagicMock()
    session.get.return_value = None
    app.dependency_overrides[get_db] = lambda: session

    response = client.get("/api/v1/predictions/UNKNOWN")

    assert response.status_code == 404
    assert "not found" in response.json()["detail"].lower()
    session.commit.assert_not_called()
