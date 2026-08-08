"""Rate limiting service for login attempts."""

from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models.user import User


class RateLimitingService:
    """Service for managing login rate limiting."""
    
    MAX_FAILED_ATTEMPTS = 5
    LOCKOUT_DURATION_MINUTES = 15
    
    def __init__(self, db: AsyncSession):
        """Initialize rate limiting service."""
        self.db = db
    
    async def check_account_locked(self, user: User) -> bool:
        """
        Check if account is currently locked.
        
        Args:
            user: User to check
            
        Returns:
            True if account is locked, False otherwise
        """
        return user.is_locked()
    
    async def record_failed_attempt(self, user: User) -> None:
        """
        Record a failed login attempt and lock account if threshold reached.
        
        Args:
            user: User who had failed login
        """
        user.increment_failed_attempts()
        
        # Lock account if max attempts reached
        if user.failed_login_attempts >= self.MAX_FAILED_ATTEMPTS:
            user.lock_account(self.LOCKOUT_DURATION_MINUTES)
        
        await self.db.commit()
    
    async def reset_attempts(self, user: User) -> None:
        """
        Reset failed login attempts on successful login.
        
        Args:
            user: User who successfully logged in
        """
        user.reset_failed_attempts()
        await self.db.commit()
    
    async def unlock_account(self, user_id: str) -> User:
        """
        Administrator unlock of a locked account.
        
        Args:
            user_id: ID of user to unlock
            
        Returns:
            Unlocked user
            
        Raises:
            ValueError: If user not found
        """
        result = await self.db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        
        if not user:
            raise ValueError(f"User {user_id} not found")
        
        user.reset_failed_attempts()
        await self.db.commit()
        
        return user
    
    def get_lockout_info(self, user: User) -> dict:
        """
        Get lockout information for a user.
        
        Args:
            user: User to check
            
        Returns:
            Dict with locked status and lockout details
        """
        if not user.is_locked():
            return {
                "locked": False,
                "failed_attempts": user.failed_login_attempts,
                "locked_until": None
            }
        
        return {
            "locked": True,
            "failed_attempts": user.failed_login_attempts,
            "locked_until": user.locked_until.isoformat() if user.locked_until else None
        }
