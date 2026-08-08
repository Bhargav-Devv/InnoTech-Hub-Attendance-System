"""create_backup_metadata_table

Revision ID: 8b0c4d6e7f8a
Revises: 7a9b3c4d5e6f
Create Date: 2026-08-06 11:51:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = '8b0c4d6e7f8a'
down_revision: Union[str, None] = '7a9b3c4d5e6f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create backup_metadata table
    op.create_table(
        'backup_metadata',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('backup_type', sa.String(length=50), nullable=False),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('status', sa.String(length=50), nullable=False),
        sa.Column('verification_status', sa.String(length=50), nullable=True),
        sa.Column('retention_until', sa.DateTime(timezone=True), nullable=True),
        sa.Column('initiated_by', sa.UUID(), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('size_bytes', sa.BigInteger(), nullable=True),
        sa.Column('checksum', sa.String(length=64), nullable=True),
        sa.Column('storage_location', sa.String(length=500), nullable=True),
        sa.Column('verified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('restore_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('last_restored_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['initiated_by'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    
    # Create indexes
    op.create_index('idx_backup_type', 'backup_metadata', ['backup_type'])
    op.create_index('idx_backup_status', 'backup_metadata', ['status'])
    op.create_index('idx_backup_created_at', 'backup_metadata', ['created_at'])
    op.create_index('idx_backup_initiated_by', 'backup_metadata', ['initiated_by'])


def downgrade() -> None:
    # Drop indexes
    op.drop_index('idx_backup_initiated_by', table_name='backup_metadata')
    op.drop_index('idx_backup_created_at', table_name='backup_metadata')
    op.drop_index('idx_backup_status', table_name='backup_metadata')
    op.drop_index('idx_backup_type', table_name='backup_metadata')
    
    # Drop table
    op.drop_table('backup_metadata')
