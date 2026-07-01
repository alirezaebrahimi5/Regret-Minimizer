from pydantic import BaseModel, Field


class ShareCreateRequest(BaseModel):
    decision_id: str = Field(max_length=64)
    title: str = Field(max_length=200)
    payload: dict
    expires_days: int = Field(default=30, ge=1, le=365)


class ShareLinkPublic(BaseModel):
    token: str
    decision_id: str
    title: str
    payload: dict
    created_at: str
    expires_at: str


class ShareLinkSummary(BaseModel):
    token: str
    decision_id: str
    title: str
    created_at: str
    expires_at: str
    revoked: bool
    share_url: str


class ShareListResponse(BaseModel):
    shares: list[ShareLinkSummary]
