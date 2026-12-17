"""Tests that production exposes only the canonical API surface."""

from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_legacy_prediction_aliases_are_not_exposed():
    """Legacy /predict aliases must not be mounted in the production app."""
    assert client.get("/api/v1/predict").status_code == 404
    assert client.get("/api/v1/predict/18-300-00101").status_code == 404
    assert client.get("/api/v1/model/info").status_code == 404


def test_canonical_model_info_remains_available():
    """The canonical model metadata endpoint remains available."""
    response = client.get("/api/v1/predict/model/info")
    assert response.status_code == 200
    assert response.json()["model_version"] == "baseline-v1"
