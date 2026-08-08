"""JWT revocation service for administrator-controlled session termination."""

from datetime import datetime, timezone
from typing import Set
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models.user import User


class JWTRevocationService:
    """
    Service for managing JWT token revocation.
    
    Uses in-memory storage for revoked user IDs. When a user's sessions are revoked,
    their user_id is added to the blacklist. All subsequent authentication attempts
    using tokens issued before the revocation time will be rejected.
    """
    
    # In-memory storage for revoked user sessions
    # Maps user_id -> revocation timestamp
    _revoked_sessions: dict[str, datetime] = {}
    
    def __init__(self, db: AsyncSession):
        """Initialize JWT revocation service."""
        self.db = db
    
    async def revoke_user_sessions(self, user_id: str, revoked_by: str) -> None:
        """
        Revoke all active sessions for a user.
        
        Args:
            user_id: ID of user whose sessions should be revoked
            revoked_by: ID of administrator performing revocation
            
        Raises:
            ValueError: If user not found
        """
        # Verify user exists
        result = await self.db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        
        if not user:
            raise ValueError(f"User {user_id} not found")
        
        # Add to revocation list with current timestamp
        self._revoked_sessions[str(user_id)] = datetime.now(timezone.utc)
    
    def is_token_revoked(self, user_id: str, token_issued_at: datetime) -> bool:
        """
        Check if a token has been revoked.
        
        Args:
            user_id: User ID from token
            token_issued_at: When the token was issued (from 'iat' claim)
            
        Returns:
            True if token is revoked, False otherwise
        """
        if user_id not in self._revoked_sessions:
            return False
        
        revocation_time = self._revoked_sessions[user_id]
        
        # Token is revoked if it was issued before the revocation time
        return token_issued_at < revocation_time
    
    def clear_revocation(self, user_id: str) -> None:
        """
        Clear revocation for a user (allows new logins).
        
        Note: This does not restore previously revoked tokens.
        User must log in again to get a new token.
        
        Args:
            user_id: User ID to clear revocation for
        """
        if user_id in self._revoked_sessions:
            del self._revoked_sessions[user_id]
    
    def get_revoked_users(self) -> Set[str]:
        """
        Get set of all user IDs with revoked sessions.
        
        Returns:
            Set of user IDs
        """
        return set(self._revoked_sessions.keys())
    
    @classmethod
    def clear_all_revocations(cls) -> None:
        """
        Clear all revocations (for testing purposes).
        
        WARNING: Should only be used in test environments.
        """
        cls._revoked_sessions.clear()
