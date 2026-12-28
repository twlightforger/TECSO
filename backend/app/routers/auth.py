from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import ratelimit
from ..database import get_db
from ..deps import get_current_user
from ..models import User, utcnow
from ..schemas import LoginIn
from ..security import create_access_token, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])


def user_dict(user: User) -> dict:
    shop = user.shop
    return {
        "id": user.id,
        "username": user.username,
        "role": user.role,
        "shop": (
            {"id": shop.id, "name": shop.name, "slug": shop.slug, "primary_color": shop.primary_color}
            if shop else None
        ),
    }


@router.post("/login")
def login(body: LoginIn, request: Request, db: Session = Depends(get_db)):
    username = body.username.strip().lower()
    key = f"login:{request.client.host if request.client else '-'}:{username}"
    # Only failed attempts count: 8 failures per 5 minutes per IP + username, even for correct passwords.
    ratelimit.ensure_not_blocked(key, 8, 300, "Too many failed sign-ins. Wait a few minutes and try again.")
    user = db.scalar(select(User).where(User.username == username))
    ok = verify_password(body.password, user.password_hash if user else None)
    if not (user and ok):
        ratelimit.record(key)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong username or password.")
    if not user.login_enabled:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "This account is disabled. Contact TECSO admin.")
    if user.role == "seller" and (user.shop is None or user.shop.status != "active"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "This shop is deactivated. Contact TECSO admin.")
    ratelimit.clear(key)
    user.last_login = utcnow()
    db.commit()
    return {"access_token": create_access_token(user.id, user.role), "token_type": "bearer", "user": user_dict(user)}


@router.get("/me")
def me(user: User = Depends(get_current_user)):
    return user_dict(user)
