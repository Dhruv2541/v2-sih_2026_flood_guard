"""Run one explicit, single-region live ingestion and prediction cycle.

This operational helper is intentionally not imported by FastAPI or APScheduler.
It exists for controlled validation before enabling the full 180-region cycle.
It performs real Open-Meteo ingestion, persists the observation, and generates
one baseline prediction for the selected canonical region.
"""

import argparse
import asyncio
from sqlalchemy import select

from app.database.connection import get_sessionmaker
from app.ml import create_model
from app.models.region import Region
from app.services.ingestion import IngestionService
from app.services.prediction import PredictionService


DEFAULT_REGION_ID = "18-300-00101"


async def run(region_id: str) -> None:
    session_factory = get_sessionmaker()
    if session_factory is None:
        raise RuntimeError("DATABASE_URL is not configured or the database is unavailable.")

    session = session_factory()
    try:
        region = session.scalar(select(Region).where(Region.region_id == region_id))
        if region is None:
            raise RuntimeError(f"Canonical region '{region_id}' was not found.")

        ingestion = IngestionService()
        result = await ingestion.run_live_ingestion(
            regions=[region],
            session=session,
            persist=True,
        )

        print(f"region_id={region_id}")
        print(f"observations_fetched={len(result.successful_observations)}")
        print(f"observations_persisted={result.persisted_count}")
        print(f"provider_failures={len(result.failed_regions)}")
        if result.failed_regions:
            print(result.failed_regions[0].model_dump_json())
            return

        prediction_service = PredictionService(
            model=create_model("baseline"),
            session=session,
        )
        prediction = prediction_service.generate_prediction(region_id)
        print(f"prediction_region_id={prediction.region_id}")
        print(f"flood_probability={prediction.flood_probability}")
        print(f"model_version={prediction.model_version}")
        print("risk_level=classified_by_backend")
    finally:
        session.close()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--region-id", default=DEFAULT_REGION_ID)
    args = parser.parse_args()
    asyncio.run(run(args.region_id))


if __name__ == "__main__":
    main()
