from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db
from app.deps.auth import get_current_user
from app.models.tables import User
from app.schemas.reminders import ReminderProcessResponse
from app.services.reminder_service import process_reminders_for_user

router = APIRouter(prefix="/reminders", tags=["reminders"])


@router.post("/process", response_model=ReminderProcessResponse)
async def process_reminders(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ReminderProcessResponse:
    result = await process_reminders_for_user(db, user)
    return ReminderProcessResponse(**result)
