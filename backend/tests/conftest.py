"""Shared test fixtures for backend tests."""

import pytest
from uuid import uuid4
from datetime import datetime, timezone, timedelta
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.dialects.sqlite.base import SQLiteTypeCompiler
from app.core.database import Base
from app.core.security import hash_password
from app.models.user import User
from app.models.session import Session, SessionStatus, BoundaryType


# Allow SQLite test DB to compile PostgreSQL-specific column types.
SQLiteTypeCompiler.visit_JSONB = lambda self, type_, **kw: self.visit_JSON(type_, **kw)


TEST_BOUNDARY = {
    "type": "Polygon",
    "coordinates": [[
        [78.486571, 17.385144],
        [78.486771, 17.385144],
        [78.486771, 17.384944],
        [78.486571, 17.384944],
        [78.486571, 17.385144],
    ]],
}


@pytest.fixture(scope="function")
async def test_db():
    """Create in-memory SQLite database for testing."""
    engine = create_async_engine(
        "sqlite+aiosqlite:///:memory:",
        echo=False
    )
    
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    
    async_session_maker = async_sessionmaker(
        engine,
        class_=AsyncSession,
        expire_on_commit=False
    )
    
    async with async_session_maker() as session:
        yield session
        await session.close()
    
    await engine.dispose()


@pytest.fixture(scope="function")
async def test_admin_user(test_db):
    """Create a test admin user."""
    user = User(
        id=uuid4(),
        full_name="Test Admin",
        email="admin@test.com",
        password_hash=hash_password("TestPass123!"),
        role="admin"
    )
    test_db.add(user)
    await test_db.commit()
    await test_db.refresh(user)
    return user


@pytest.fixture(scope="function")
async def test_member_user(test_db):
    """Create a test member user."""
    user = User(
        id=uuid4(),
        full_name="Test Member",
        email="member@test.com",
        password_hash=hash_password("MemberPass123!"),
        role="member"
    )
    test_db.add(user)
    await test_db.commit()
    await test_db.refresh(user)
    return user


@pytest.fixture(scope="function")
async def test_session(test_db, test_admin_user):
    """Create a test session."""
    now = datetime.now(timezone.utc)
    session = Session(
        id=uuid4(),
        title="Test Session",
        purpose="For testing",
        date=now.date(),
        start_time=now,
        end_time=now + timedelta(hours=3),
        grace_period_minutes=10,
        boundary_type=BoundaryType.GEOJSON,
        geojson=TEST_BOUNDARY,
        captured_points=None,
        gps_update_interval=15,
        outside_grace_period=15,
        auto_timeout_minutes=30,
        status=SessionStatus.OPEN,
        created_by=test_admin_user.id
    )
    test_db.add(session)
    await test_db.commit()
    await test_db.refresh(session)
    return session
