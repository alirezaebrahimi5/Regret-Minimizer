from fastapi import APIRouter

from app.api.v1.advisor import router as advisor_router
from app.api.v1.auth_sync import router as auth_sync_router
from app.api.v1.billing import router as billing_router
from app.api.v1.admin import router as admin_router
from app.api.v1.community import router as community_router
from app.api.v1.metrics import router as metrics_router
from app.api.v1.reminders import router as reminders_router
from app.api.v1.shares import router as shares_router
from app.api.v1.simulations import router as simulations_router

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(simulations_router)
api_router.include_router(advisor_router)
api_router.include_router(billing_router)
api_router.include_router(auth_sync_router)
api_router.include_router(metrics_router)
api_router.include_router(community_router)
api_router.include_router(shares_router)
api_router.include_router(reminders_router)
api_router.include_router(admin_router)
