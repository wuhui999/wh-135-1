from datetime import datetime, timedelta, timezone
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from jose import jwt, JWTError
from typing import List, Optional
import secrets

from database import get_db
from models import User

SECRET_KEY = "equestrian-club-secret-key-2024"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7

security = HTTPBearer(auto_error=False)

ROLE_PERMISSIONS = {
    "admin": {
        "users": ["list", "get", "create", "update", "delete"],
        "horses": ["list", "get", "create", "update", "delete"],
        "health": ["list", "get", "create", "update", "rest"],
        "courses": ["list", "get", "create"],
        "schedules": ["list", "get", "create", "update", "delete"],
        "bookings": ["list", "get", "create", "update", "delete"],
        "maintenance": ["list", "get", "create", "update", "due"],
    },
    "instructor": {
        "users": [],
        "horses": ["list", "get"],
        "health": ["list", "get", "create", "update", "rest"],
        "courses": ["list", "get"],
        "schedules": ["list", "get", "create", "update", "delete"],
        "bookings": ["list", "get"],
        "maintenance": ["list", "get"],
    },
    "groom": {
        "users": [],
        "horses": ["list", "get"],
        "health": ["list", "get", "create", "update", "rest"],
        "courses": ["list", "get"],
        "schedules": ["list", "get"],
        "bookings": [],
        "maintenance": ["list", "get", "create", "update", "due"],
    },
    "member": {
        "users": [],
        "horses": ["list", "get"],
        "health": [],
        "courses": ["list", "get"],
        "schedules": ["list", "get"],
        "bookings": ["list", "get", "create", "update", "delete"],
        "maintenance": [],
    },
}


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    now = datetime.now(timezone.utc)
    if expires_delta:
        expire = now + expires_delta
    else:
        expire = now + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def generate_token():
    return secrets.token_urlsafe(32)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="未提供认证凭证",
        )
    try:
        token = credentials.credentials
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM],
            options={"leeway": 60}
        )
        user_id_str = payload.get("sub")
        if user_id_str is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="无效的认证凭证",
            )
        user_id = int(user_id_str)
    except JWTError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"认证凭证已过期或无效: {str(e)}",
        )

    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="用户不存在",
        )
    return user


def require_permission(module: str, action: str):
    async def permission_checker(current_user: User = Depends(get_current_user)):
        role = current_user.role
        permissions = ROLE_PERMISSIONS.get(role, {})
        allowed_actions = permissions.get(module, [])
        if action not in allowed_actions:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"角色 {role} 无权限执行此操作: {module}.{action}",
            )
        return current_user
    return permission_checker


def require_roles(allowed_roles: List[str]):
    async def role_checker(current_user: User = Depends(get_current_user)):
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"此接口仅允许角色: {allowed_roles}",
            )
        return current_user
    return role_checker
