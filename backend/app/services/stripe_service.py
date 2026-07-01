"""Stripe checkout — mock in DEV_MODE; live Stripe when production keys are set."""

from __future__ import annotations

import hashlib
import hmac
import json
import logging
import time
import uuid

import httpx

from app.config import settings
from app.schemas.billing import BillingStatusResponse, CheckoutRequest, CheckoutResponse

logger = logging.getLogger(__name__)

PLAN_PRICES = {
    "premium": {"amount": 2400, "label": "Premium", "price_id": settings.stripe_price_premium},
    "business": {"amount": 4900, "label": "Business", "price_id": settings.stripe_price_business},
}

WEBHOOK_TOLERANCE_SECONDS = 300


def _mock_checkout(plan: str) -> CheckoutResponse:
    session_id = f"mock_{uuid.uuid4().hex[:16]}"
    return CheckoutResponse(
        checkout_url=f"{settings.app_url}/settings?checkout=demo&plan={plan}&session={session_id}",
        session_id=session_id,
        mode="mock",
        message=f"DEV_MODE: mock checkout for {plan} — no Stripe key required.",
    )


async def create_checkout_session(body: CheckoutRequest) -> CheckoutResponse:
    plan = body.plan
    if plan not in PLAN_PRICES:
        raise ValueError(f"Unknown plan: {plan}")

    if settings.dev_mode:
        logger.debug("DEV_MODE: returning mock Stripe checkout for plan=%s", plan)
        return _mock_checkout(plan)

    if not settings.stripe_secret_key or not PLAN_PRICES[plan]["price_id"]:
        raise ValueError(
            "STRIPE_SECRET_KEY and STRIPE_PRICE_* must be set when DEV_MODE=false. "
            "Enable DEV_MODE=true for local development without Stripe."
        )

    price_id = PLAN_PRICES[plan]["price_id"]
    payload: dict[str, str] = {
        "mode": "subscription",
        "success_url": f"{settings.app_url}/settings?checkout=success&plan={plan}&session={{CHECKOUT_SESSION_ID}}",
        "cancel_url": f"{settings.app_url}/settings?checkout=cancel",
        "line_items[0][price]": price_id,
        "line_items[0][quantity]": "1",
        "metadata[plan]": plan,
    }
    if body.customer_email:
        payload["customer_email"] = body.customer_email
    if body.user_id:
        payload["metadata[user_id]"] = body.user_id

    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(
            "https://api.stripe.com/v1/checkout/sessions",
            auth=(settings.stripe_secret_key, ""),
            data=payload,
        )
        response.raise_for_status()
        data = response.json()
        return CheckoutResponse(
            checkout_url=data.get("url"),
            session_id=data.get("id", ""),
            mode="stripe",
        )


def get_billing_status(plan: str = "free") -> BillingStatusResponse:
    normalized = plan if plan in ("free", "premium", "business") else "free"
    if settings.dev_mode:
        mode = "mock"
    elif settings.stripe_secret_key:
        mode = "stripe"
    else:
        mode = "local"
    return BillingStatusResponse(
        plan=normalized,  # type: ignore[arg-type]
        active=normalized != "free",
        mode=mode,
    )


def verify_stripe_signature(payload: bytes, sig_header: str | None, secret: str) -> bool:
    if not sig_header or not secret:
        return False

    timestamp: str | None = None
    signatures: list[str] = []
    for part in sig_header.split(","):
        key, _, value = part.partition("=")
        if key == "t":
            timestamp = value
        elif key == "v1":
            signatures.append(value)

    if not timestamp or not signatures:
        return False

    try:
        ts = int(timestamp)
    except ValueError:
        return False

    if abs(time.time() - ts) > WEBHOOK_TOLERANCE_SECONDS:
        logger.warning("Stripe webhook timestamp outside tolerance")
        return False

    signed_payload = f"{timestamp}.{payload.decode('utf-8')}"
    expected = hmac.new(
        secret.encode("utf-8"),
        signed_payload.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    return any(hmac.compare_digest(expected, sig) for sig in signatures)


def parse_webhook_event(payload: bytes) -> dict | None:
    if not payload:
        return None
    try:
        return json.loads(payload)
    except json.JSONDecodeError:
        return None


def extract_plan_update(event: dict) -> tuple[str | None, str | None]:
    """Return (plan, user_id) from checkout.session.completed."""
    event_type = event.get("type")
    if event_type != "checkout.session.completed":
        return None, None

    obj = event.get("data", {}).get("object", {})
    metadata = obj.get("metadata") or {}
    plan = metadata.get("plan")
    user_id = metadata.get("user_id")

    if plan in ("premium", "business") and user_id:
        return plan, user_id
    return None, None


def parse_webhook_plan(payload: bytes) -> tuple[str | None, str | None]:
    """Legacy unsigned parse — used when webhook secret is not configured."""
    event = parse_webhook_event(payload)
    if not event:
        return None, None
    return extract_plan_update(event)
