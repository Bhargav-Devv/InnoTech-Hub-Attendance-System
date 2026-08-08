"""create_audit_logs_table

Revision ID: 6889499667a1
Revises: 86cd2c84a220
Create Date: 2026-08-06 11:20:07.835108

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '6889499667a1'
down_revision: Union[str, None] = '86cd2c84a220'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create audit_action_type enum if it doesn't exist
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE audit_action_type AS ENUM (
                'CREATE',
                'UPDATE',
                'DELETE',
                'APPROVE',
                'REJECT',
                'CHECK_IN',
                'CHECK_OUT',
                'BLOCK',
                'UNBLOCK',
                'LOGIN',
                'LOGOUT'
            );
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)
    
    # Create audit_logs table
    op.create_table(
        'audit_logs',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('actor_id', sa.UUID(), nullable=True),
        sa.Column('action_type', postgresql.ENUM(
            'CREATE', 'UPDATE', 'DELETE', 'APPROVE', 'REJECT',
            'CHECK_IN', 'CHECK_OUT', 'BLOCK', 'UNBLOCK', 'LOGIN', 'LOGOUT',
            name='audit_action_type',
            create_type=False  # Don't try to create the enum since we already did it
        ), nullable=False),
        sa.Column('entity_type', sa.String(length=100), nullable=False),
        sa.Column('entity_id', sa.UUID(), nullable=True),
        sa.Column('event_id', sa.UUID(), nullable=True),
        sa.Column('attendance_id', sa.UUID(), nullable=True),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('previous_values', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('new_values', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('metadata', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('ip_address', sa.String(length=45), nullable=True),  # Changed from INET to String for wider compatibility
        sa.Column('user_agent', sa.Text(), nullable=True),
        sa.Column('retention_until', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['actor_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['event_id'], ['sessions.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['attendance_id'], ['attendance_records.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    
    # Create indexes
    op.create_index('idx_audit_actor', 'audit_logs', ['actor_id'])
    op.create_index('idx_audit_action', 'audit_logs', ['action_type'])
    op.create_index('idx_audit_entity', 'audit_logs', ['entity_type', 'entity_id'])
    op.create_index('idx_audit_event', 'audit_logs', ['event_id'])
    op.create_index('idx_audit_created_at', 'audit_logs', ['created_at'])


def downgrade() -> None:
    # Drop indexes
    op.drop_index('idx_audit_created_at', table_name='audit_logs')
    op.drop_index('idx_audit_event', table_name='audit_logs')
    op.drop_index('idx_audit_entity', table_name='audit_logs')
    op.drop_index('idx_audit_action', table_name='audit_logs')
    op.drop_index('idx_audit_actor', table_name='audit_logs')
    
    # Drop table
    op.drop_table('audit_logs')
    
    # Drop enum
    op.execute('DROP TYPE audit_action_type')
