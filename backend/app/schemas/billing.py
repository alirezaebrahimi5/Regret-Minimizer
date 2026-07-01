from typing import Literal

from pydantic import BaseModel, Field


class CheckoutRequest(BaseModel):
    plan: Literal["premium", "business"]
    customer_email: str = Field(default="", max_length=320)
    user_id: str | None = Field(default=None, max_length=36)


class PlanLimitsResponse(BaseModel):
    plan: Literal["free", "premium", "business"]
    decision_count: int
    decision_limit: int | None
    can_create: bool


class CheckoutResponse(BaseModel):
    checkout_url: str | None = None
    session_id: str
    mode: Literal["demo", "stripe", "local", "mock"]
    message: str = ""


class BillingStatusResponse(BaseModel):
    plan: Literal["free", "premium", "business"]
    active: bool
    mode: Literal["demo", "stripe", "local", "mock"]
    customer_email: str | None = None


class ConfirmCheckoutRequest(BaseModel):
    plan: Literal["premium", "business"]
    session_id: str = Field(default="", max_length=120)
