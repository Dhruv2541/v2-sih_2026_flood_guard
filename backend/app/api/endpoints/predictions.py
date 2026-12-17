"""Read-only prediction API endpoints."""

from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.config import settings
from app.database.connection import get_db
from app.ml import get_model_info
from app.ml.exceptions import MLModelUnavailableError
from app.models.prediction import Prediction
from app.schemas.prediction import FailedRegionPrediction, ModelInfoResponse, PredictionResponse, RegionWidePredictionResponse
from app.services.prediction import PredictionService, RegionNotFoundError
from app.services.risk import InvalidProbabilityError, classify_risk_level

router = APIRouter()


def get_prediction_service(session: Session = Depends(get_db)) -> PredictionService:
    """Provide a read-only prediction service for GET endpoints."""
    return PredictionService(model=None, session=session)


@router.get("/predict/model/info", response_model=ModelInfoResponse)
def get_model_info_endpoint() -> ModelInfoResponse:
    try:
        return ModelInfoResponse(**get_model_info(settings.PREDICTION_MODE))
    except MLModelUnavailableError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Prediction model is currently unavailable") from exc


@router.get("/predictions", response_model=RegionWidePredictionResponse)
def get_region_wide_predictions(service: PredictionService = Depends(get_prediction_service)) -> RegionWidePredictionResponse:
    """Return the newest persisted prediction for each configured region."""
    regions, persisted = service.get_latest_region_wide_predictions()
    predictions = sorted((_prediction_response(p) for p in persisted.values()), key=lambda item: item.region_id)
    unavailable = [
        FailedRegionPrediction(
            region_id=region.region_id,
            error_type="NoPersistedPredictionError",
            message=f"No persisted prediction available for region '{region.region_id}'",
        )
        for region in regions if region.region_id not in persisted
    ]
    generated_at = max((p.generated_at for p in predictions), default=datetime.now(timezone.utc))
    return RegionWidePredictionResponse(
        generated_at=generated_at,
        total_regions=len(regions),
        predictions_available=len(predictions),
        predictions_unavailable=len(unavailable),
        predictions=predictions,
        unavailable_regions=unavailable,
    )


@router.get("/predictions/{region_id}", response_model=PredictionResponse)
def get_prediction(region_id: str, service: PredictionService = Depends(get_prediction_service)) -> PredictionResponse:
    """Return the newest persisted prediction; never invoke the model."""
    try:
        prediction = service.get_latest_prediction(region_id)
    except RegionNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Region '{exc.region_id}' not found") from exc
    if prediction is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"No persisted prediction available for region '{region_id}'")
    return _prediction_response(prediction)


def _prediction_response(prediction: Prediction) -> PredictionResponse:
    try:
        risk_level = classify_risk_level(prediction.flood_probability)
    except InvalidProbabilityError as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Stored prediction contains an invalid flood probability") from exc
    return PredictionResponse(
        region_id=prediction.region_id,
        generated_at=prediction.generated_at,
        forecast_valid_until=prediction.forecast_valid_until,
        flood_probability=prediction.flood_probability,
        risk_level=risk_level.value,
        model_version=prediction.model_version,
    )
