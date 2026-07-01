import bcrypt
import jwt
from jwt.exceptions import PyJWTError
from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models.tables import User
from app.util.roles import resolve_role_for_email


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def create_access_token(user_id: str, email: str) -> str:
    expire = datetime.now(UTC) + timedelta(minutes=settings.jwt_expire_minutes)
    payload = {"sub": user_id, "email": email, "exp": expire}
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> dict[str, Any]:
    return jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])


async def register_user(db: AsyncSession, email: str, password: str, display_name: str = "") -> User:
    existing = await db.scalar(select(User).where(User.email == email.lower()))
    if existing:
        raise ValueError("Email already registered")

    user = User(
        id=str(uuid4()),
        email=email.lower().strip(),
        password_hash=hash_password(password),
        display_name=display_name.strip() or email.split("@")[0],
        role=resolve_role_for_email(email),
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


async def authenticate_user(db: AsyncSession, email: str, password: str) -> User | None:
    user = await db.scalar(select(User).where(User.email == email.lower().strip()))
    if not user or not verify_password(password, user.password_hash):
        return None
    return user


async def get_user_by_id(db: AsyncSession, user_id: str) -> User | None:
    return await db.scalar(select(User).where(User.id == user_id))


async def update_user_plan(db: AsyncSession, user_id: str, plan: str) -> User | None:
    user = await get_user_by_id(db, user_id)
    if not user:
        return None
    user.plan = plan
    await db.commit()
    await db.refresh(user)
    return user


def user_public(user: User) -> dict[str, str | bool]:
    return {
        "id": user.id,
        "email": user.email,
        "display_name": user.display_name,
        "plan": user.plan,
        "role": getattr(user, "role", "user") or "user",
        "created_at": user.created_at.isoformat(),
        "email_reminders_enabled": getattr(user, "email_reminders_enabled", True),
    }


async def update_user_preferences(
    db: AsyncSession, user_id: str, email_reminders_enabled: bool
) -> User | None:
    user = await get_user_by_id(db, user_id)
    if not user:
        return None
    user.email_reminders_enabled = email_reminders_enabled
    await db.commit()
    await db.refresh(user)
    return user


class AuthError(Exception):
    pass


def parse_bearer_token(authorization: str | None) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise AuthError("Missing bearer token")
    return authorization.removeprefix("Bearer ").strip()


async def get_current_user_from_token(db: AsyncSession, token: str) -> User:
    try:
        payload = decode_access_token(token)
        user_id = payload.get("sub")
        if not user_id:
            raise AuthError("Invalid token")
    except PyJWTError as exc:
        raise AuthError("Invalid token") from exc

    user = await get_user_by_id(db, user_id)
    if not user:
        raise AuthError("User not found")
    return user
