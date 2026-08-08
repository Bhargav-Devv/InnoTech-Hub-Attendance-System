"""add_rate_limiting_fields_to_users

Revision ID: 8da423283569
Revises: 8b0c4d6e7f8a
Create Date: 2026-08-06 20:16:31.774112

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '8da423283569'
down_revision: Union[str, None] = '8b0c4d6e7f8a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add rate limiting fields to users table."""
    # Add failed_login_attempts column (default 0)
    op.add_column('users', sa.Column('failed_login_attempts', sa.Integer(), nullable=False, server_default='0'))
    
    # Add locked_until column (nullable, no default)
    op.add_column('users', sa.Column('locked_until', sa.DateTime(timezone=True), nullable=True))
    
    # Add last_failed_login column (nullable, no default)
    op.add_column('users', sa.Column('last_failed_login', sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    """Remove rate limiting fields from users table."""
    op.drop_column('users', 'last_failed_login')
    op.drop_column('users', 'locked_until')
    op.drop_column('users', 'failed_login_attempts')
