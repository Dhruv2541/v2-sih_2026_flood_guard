"""Run one explicit, bounded live ingestion and prediction cycle.

This operational helper is intentionally not imported by FastAPI or APScheduler.
It exists for controlled validation before enabling the full 180-region cycle.
It performs real Open-Meteo ingestion, persists observations, and generates
baseline predictions for an explicitly bounded region batch.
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


async def run(region_ids: list[str], persist: bool, generate_prediction: bool) -> None:
    if not region_ids:
        raise ValueError("At least one --region-id is required.")
    if len(region_ids) > 180:
        raise ValueError("Controlled validation is limited to the 180 canonical regions.")
    if generate_prediction and not persist:
        raise ValueError("--generate-prediction requires --persist.")

    if not persist:
        print(f"dry_run=true region_ids={','.join(region_ids)}")
        return

    session_factory = get_sessionmaker()
    if session_factory is None:
        raise RuntimeError("DATABASE_URL is not configured or the database is unavailable.")

    session = session_factory()
    try:
        regions = list(session.scalars(select(Region).where(Region.region_id.in_(region_ids))).all())
        found_ids = {region.region_id for region in regions}
        missing_ids = [region_id for region_id in region_ids if region_id not in found_ids]
        if missing_ids:
            raise RuntimeError(f"Canonical region(s) not found: {', '.join(missing_ids)}")
        regions.sort(key=lambda region: region_ids.index(region.region_id))

        ingestion = IngestionService()
        result = await ingestion.run_live_ingestion(
            regions=regions,
            session=session,
            persist=True,
        )

        print(f"region_ids={','.join(region_ids)}")
        print(f"observations_fetched={len(result.successful_observations)}")
        print(f"observations_persisted={result.persisted_count}")
        print(f"provider_failures={len(result.failed_regions)}")
        if result.failed_regions:
            print("provider_failure_regions=" + ",".join(f.region_id for f in result.failed_regions))
            for failure in result.failed_regions:
                print(failure.model_dump_json())

        prediction_service = PredictionService(
            model=create_model("baseline"),
            session=session,
        )
        successful_region_ids = [observation.region_id for observation in result.successful_observations]
        predictions = [
            prediction_service.generate_prediction(region_id)
            for region_id in successful_region_ids
        ]
        print(f"predictions_generated={len(predictions)}")
        print(f"prediction_region_ids={','.join(prediction.region_id for prediction in predictions)}")
        if predictions:
            print(f"model_version={predictions[0].model_version}")
        print("risk_levels=classified_by_backend")
    finally:
        session.close()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--region-id", action="append", dest="region_ids", default=[DEFAULT_REGION_ID])
    parser.add_argument("--persist", action="store_true", help="Persist fetched observations.")
    parser.add_argument("--generate-prediction", action="store_true", help="Generate baseline predictions after persistence.")
    args = parser.parse_args()
    # Supplying --region-id replaces the default single-region smoke test.
    region_ids = args.region_ids
    if len(region_ids) > 1 and region_ids[0] == DEFAULT_REGION_ID:
        region_ids = region_ids[1:]
    asyncio.run(run(region_ids, args.persist, args.generate_prediction))


if __name__ == "__main__":
    main()
