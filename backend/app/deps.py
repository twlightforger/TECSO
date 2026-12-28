from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from .database import get_db
from .models import User
from .security import decode_token

bearer = HTTPBearer(auto_error=False)


def get_current_user(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db),
) -> User:
    unauthorized = HTTPException(
        status.HTTP_401_UNAUTHORIZED, "Please sign in.", headers={"WWW-Authenticate": "Bearer"}
    )
    if creds is None:
        raise unauthorized
    payload = decode_token(creds.credentials)
    if not payload:
        raise unauthorized
    try:
        user = db.get(User, int(payload["sub"]))
    except (KeyError, ValueError):
        raise unauthorized
    # Always re-check the database so disabling an account takes effect immediately.
    if user is None or not user.login_enabled or user.role != payload.get("role"):
        raise unauthorized
    return user


def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Admin access only.")
    return user


def require_seller(user: User = Depends(get_current_user)) -> User:
    if user.role != "seller" or user.shop is None:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Seller access only.")
    if user.shop.status != "active":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "This shop is deactivated. Contact TECSO admin.")
    return user
