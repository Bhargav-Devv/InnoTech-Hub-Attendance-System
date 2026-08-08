"""Authentication service."""

from datetime import timedelta
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException, status

from app.models.user import User
from app.core.security import verify_password, create_access_token
from app.core.config import settings
from app.services.rate_limiting_service import RateLimitingService


async def authenticate_user(email: str, password: str, db: AsyncSession) -> User:
    """
    Authenticate user with email and password.
    
    Args:
        email: User email
        password: Plain password
        db: Database session
        
    Returns:
        User object if authenticated
        
    Raises:
        HTTPException: If authentication fails
    """
    # Get user by email
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "code": "INVALID_CREDENTIALS",
                "message": "Incorrect email or password."
            }
        )
    
    # Verify password
    if not verify_password(password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "code": "INVALID_CREDENTIALS",
                "message": "Incorrect email or password."
            }
        )
    
    return user


async def login(email: str, password: str, db: AsyncSession) -> dict:
    """
    Login user and create JWT token with rate limiting.
    
    Args:
        email: User email
        password: Plain password
        db: Database session
        
    Returns:
        Dict with access_token, token_type, expires_in_minutes, user
        
    Raises:
        HTTPException: If authentication fails, account locked, or rate limited
    """
    rate_limiter = RateLimitingService(db)
    
    # Get user by email first
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "code": "INVALID_CREDENTIALS",
                "message": "Incorrect email or password."
            }
        )
    
    # Check if account is locked
    if await rate_limiter.check_account_locked(user):
        raise HTTPException(
            status_code=status.HTTP_423_LOCKED,
            detail={
                "code": "ACCOUNT_LOCKED",
                "message": "Account temporarily locked due to too many failed login attempts. Please try again later."
            }
        )
    
    # Verify password
    if not verify_password(password, user.password_hash):
        # Record failed attempt
        await rate_limiter.record_failed_attempt(user)
        
        # Check if this attempt caused account lock
        if user.failed_login_attempts >= RateLimitingService.MAX_FAILED_ATTEMPTS:
            raise HTTPException(
                status_code=status.HTTP_423_LOCKED,
                detail={
                    "code": "ACCOUNT_LOCKED",
                    "message": "Account temporarily locked due to too many failed login attempts. Please try again later."
                }
            )
        
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "code": "INVALID_CREDENTIALS",
                "message": "Incorrect email or password."
            }
        )
    
    # Reset failed attempts on successful login
    await rate_limiter.reset_attempts(user)
    
    # Create access token
    access_token = create_access_token(
        data={"sub": str(user.id)},
        expires_delta=timedelta(minutes=settings.JWT_EXPIRATION_MINUTES)
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in_minutes": settings.JWT_EXPIRATION_MINUTES,
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role.value
        }
    }
