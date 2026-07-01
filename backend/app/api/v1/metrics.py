from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db
from app.deps.auth import get_current_user
from app.models.tables import User
from app.schemas.metrics import MetricsIngestRequest, MetricsSummaryResponse
from app.services.metrics_service import ingest_events, summarize_events

router = APIRouter(prefix="/metrics", tags=["metrics"])


@router.post("/events")
async def ingest_metrics(
    body: MetricsIngestRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    payload = [e.model_dump() for e in body.events]
    count = await ingest_events(db, user.id, payload)
    return {"ingested": count}


@router.get("/summary", response_model=MetricsSummaryResponse)
async def metrics_summary(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> MetricsSummaryResponse:
    data = await summarize_events(db, user.id)
    return MetricsSummaryResponse(**data)
