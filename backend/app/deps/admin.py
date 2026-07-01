from fastapi import Depends, HTTPException

from app.deps.auth import get_current_user
from app.models.tables import User


async def get_current_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user
