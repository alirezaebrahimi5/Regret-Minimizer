from pydantic import BaseModel, Field


class SyncPushRequest(BaseModel):
    decisions: list[dict] = Field(default_factory=list)


class SyncPullResponse(BaseModel):
    decisions: list[dict]
    server_time: str


class SyncPushResponse(BaseModel):
    created: int
    updated: int
    skipped: int


class ProfileSyncPayload(BaseModel):
    payload: dict = Field(default_factory=dict)
    updated_at: str
