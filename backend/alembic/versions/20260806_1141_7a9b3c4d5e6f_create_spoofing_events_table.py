"""create_spoofing_events_table

Revision ID: 7a9b3c4d5e6f
Revises: 6889499667a1
Create Date: 2026-08-06 11:41:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '7a9b3c4d5e6f'
down_revision: Union[str, None] = '6889499667a1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create spoofing_events table
    op.create_table(
        'spoofing_events',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('attendance_id', sa.UUID(), nullable=True),
        sa.Column('event_id', sa.UUID(), nullable=True),
        sa.Column('user_id', sa.UUID(), nullable=False),
        sa.Column('detection_type', sa.String(length=100), nullable=False),
        sa.Column('confidence', sa.Numeric(precision=5, scale=2), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('device_information', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('location_snapshot', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['attendance_id'], ['attendance_records.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['event_id'], ['sessions.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    
    # Create indexes
    op.create_index('idx_spoofing_user', 'spoofing_events', ['user_id'])
    op.create_index('idx_spoofing_attendance', 'spoofing_events', ['attendance_id'])
    op.create_index('idx_spoofing_event', 'spoofing_events', ['event_id'])
    op.create_index('idx_spoofing_detection_type', 'spoofing_events', ['detection_type'])
    op.create_index('idx_spoofing_created_at', 'spoofing_events', ['created_at'])


def downgrade() -> None:
    # Drop indexes
    op.drop_index('idx_spoofing_created_at', table_name='spoofing_events')
    op.drop_index('idx_spoofing_detection_type', table_name='spoofing_events')
    op.drop_index('idx_spoofing_event', table_name='spoofing_events')
    op.drop_index('idx_spoofing_attendance', table_name='spoofing_events')
    op.drop_index('idx_spoofing_user', table_name='spoofing_events')
    
    # Drop table
    op.drop_table('spoofing_events')
