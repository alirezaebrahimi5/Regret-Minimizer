from fastapi import Depends, Header, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db
from app.models.tables import User
from app.services.auth_service import AuthError, get_current_user_from_token, parse_bearer_token


async def get_current_user(
    authorization: str | None = Header(default=None, alias="Authorization"),
    db: AsyncSession = Depends(get_db),
) -> User:
    try:
        token = parse_bearer_token(authorization)
        return await get_current_user_from_token(db, token)
    except AuthError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
