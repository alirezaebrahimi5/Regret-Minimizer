import logging

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.db.database import get_db
from app.deps.auth import get_current_user
from app.models.tables import User
from app.schemas.billing import (
    BillingStatusResponse,
    CheckoutRequest,
    CheckoutResponse,
    ConfirmCheckoutRequest,
    PlanLimitsResponse,
)
from app.services.auth_service import update_user_plan, user_public
from app.services.plan_limits import get_plan_limits
from app.services.stripe_service import (
    create_checkout_session,
    extract_plan_update,
    get_billing_status,
    parse_webhook_event,
    verify_stripe_signature,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/billing", tags=["billing"])


@router.post("/checkout", response_model=CheckoutResponse)
async def checkout(body: CheckoutRequest) -> CheckoutResponse:
    try:
        return await create_checkout_session(body)
    except Exception as exc:
        logger.exception("Checkout failed")
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.post("/confirm-checkout")
async def confirm_checkout(
    body: ConfirmCheckoutRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Persist plan to user account after demo/mock or client-side checkout success."""
    updated = await update_user_plan(db, user.id, body.plan)
    if not updated:
        raise HTTPException(status_code=404, detail="User not found")
    logger.info("Plan updated for user %s -> %s (session=%s)", user.id, body.plan, body.session_id)
    return {"status": "ok", "user": user_public(updated)}


@router.get("/status", response_model=BillingStatusResponse)
async def billing_status(plan: str = "free") -> BillingStatusResponse:
    return get_billing_status(plan)


@router.get("/limits", response_model=PlanLimitsResponse)
async def billing_limits(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PlanLimitsResponse:
    data = await get_plan_limits(db, user)
    return PlanLimitsResponse(**data)


@router.post("/webhook")
async def stripe_webhook(request: Request, db: AsyncSession = Depends(get_db)) -> dict[str, str]:
    payload = await request.body()
    sig_header = request.headers.get("Stripe-Signature")

    if settings.stripe_webhook_secret:
        if not verify_stripe_signature(payload, sig_header, settings.stripe_webhook_secret):
            logger.warning("Stripe webhook signature verification failed")
            raise HTTPException(status_code=400, detail="Invalid webhook signature")
        event = parse_webhook_event(payload)
    else:
        if not settings.dev_mode:
            logger.error("STRIPE_WEBHOOK_SECRET required when DEV_MODE=false")
            raise HTTPException(status_code=503, detail="Webhook verification not configured")
        event = parse_webhook_event(payload)

    if not event:
        raise HTTPException(status_code=400, detail="Invalid webhook payload")

    logger.info("Stripe webhook received type=%s (%d bytes)", event.get("type"), len(payload))

    plan, user_id = extract_plan_update(event)
    if plan and user_id:
        await update_user_plan(db, user_id, plan)
        return {"status": "plan_updated"}

    return {"status": "received"}
