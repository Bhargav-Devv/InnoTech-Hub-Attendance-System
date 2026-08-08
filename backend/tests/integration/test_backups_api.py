"""Integration tests for backup API endpoints"""

import pytest
from datetime import datetime, timezone, timedelta
from uuid import uuid4
from httpx import AsyncClient, ASGITransport

from app.main import app
from app.core.database import get_db
from app.models.user import User, UserRole
from app.models.backup_metadata import BackupMetadata
from app.services.backup_service import BackupService
from app.core.security import hash_password, create_access_token


@pytest.fixture
async def admin_user(test_db):
    """Create an admin user"""
    user = User(
        id=uuid4(),
        full_name="Admin User",
        email=f"admin_{uuid4()}@test.com",
        password_hash=hash_password("password"),
        role=UserRole.ADMIN,
        created_at=datetime.now(timezone.utc)
    )
    test_db.add(user)
    await test_db.commit()
    await test_db.refresh(user)
    return user


@pytest.fixture
async def member_user(test_db):
    """Create a member user"""
    user = User(
        id=uuid4(),
        full_name="Member User",
        email=f"member_{uuid4()}@test.com",
        password_hash=hash_password("password"),
        role=UserRole.MEMBER,
        created_at=datetime.now(timezone.utc)
    )
    test_db.add(user)
    await test_db.commit()
    await test_db.refresh(user)
    return user


@pytest.fixture
def admin_token(admin_user):
    """Generate admin JWT token"""
    return create_access_token({"sub": str(admin_user.id)})


@pytest.fixture
def member_token(member_user):
    """Generate member JWT token"""
    return create_access_token({"sub": str(member_user.id)})


@pytest.fixture
async def override_get_db(test_db):
    """Override get_db dependency to use test database"""
    async def _override_get_db():
        yield test_db
    
    app.dependency_overrides[get_db] = _override_get_db
    yield
    app.dependency_overrides.clear()


@pytest.fixture
def backup_service(test_db):
    """Create backup service instance"""
    return BackupService(test_db)


class TestCreateBackup:
    """Test backup creation endpoint"""
    
    @pytest.mark.asyncio
    async def test_create_manual_backup_success(self, admin_token, override_get_db):
        """Admin should be able to create manual backup"""
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.post(
                "/backups",
                json={"type": "MANUAL", "description": "Test backup"},
                headers={"Authorization": f"Bearer {admin_token}"}
            )
        
        assert response.status_code == 202
        data = response.json()
        assert "backupId" in data
        assert data["type"] == "MANUAL"
        assert data["status"] == "IN_PROGRESS"
        assert "startedAt" in data
        assert data["message"] == "Backup started successfully."
    
    @pytest.mark.asyncio
    async def test_create_backup_requires_admin(self, member_token, override_get_db):
        """Non-admin should not be able to create backup"""
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.post(
                "/backups",
                json={"type": "MANUAL", "description": "Test backup"},
                headers={"Authorization": f"Bearer {member_token}"}
            )
        
        assert response.status_code == 403
    
    @pytest.mark.asyncio
    async def test_create_backup_requires_auth(self, override_get_db):
        """Unauthenticated request should fail"""
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.post(
                "/backups",
                json={"type": "MANUAL", "description": "Test backup"}
            )
        
        assert response.status_code == 403  # FastAPI returns 403 when auth dependency fails
    
    @pytest.mark.asyncio
    async def test_create_backup_only_manual_allowed(self, admin_token, override_get_db):
        """Only MANUAL type should be allowed through API"""
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.post(
                "/backups",
                json={"type": "SCHEDULED", "description": "Test backup"},
                headers={"Authorization": f"Bearer {admin_token}"}
            )
        
        assert response.status_code == 422
    
    @pytest.mark.asyncio
    async def test_create_backup_while_in_progress(self, admin_token, backup_service, admin_user, override_get_db):
        """Should not allow creating backup while another is in progress"""
        # Create first backup
        await backup_service.create_backup("MANUAL", "First backup", admin_user.id)
        
        # Try to create second backup
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.post(
                "/backups",
                json={"type": "MANUAL", "description": "Second backup"},
                headers={"Authorization": f"Bearer {admin_token}"}
            )
        
        assert response.status_code == 409


class TestGetBackups:
    """Test backup list endpoint"""
    
    @pytest.mark.asyncio
    async def test_get_backups_list(self, admin_token, test_db, admin_user, override_get_db):
        """Should retrieve paginated backup list"""
        # Create some backups
        for i in range(5):
            backup = BackupMetadata(
                id=uuid4(),
                backup_type="MANUAL",
                started_at=datetime.now(timezone.utc),
                completed_at=datetime.now(timezone.utc) + timedelta(minutes=3),
                status="COMPLETED",
                verification_status="VERIFIED",
                initiated_by=admin_user.id,
                description=f"Backup {i}",
                size_bytes=1000000 * (i + 1),
                created_at=datetime.now(timezone.utc) - timedelta(hours=i)
            )
            test_db.add(backup)
        await test_db.commit()
        
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.get(
                "/backups",
                headers={"Authorization": f"Bearer {admin_token}"}
            )
        
        assert response.status_code == 200
        data = response.json()
        assert data["page"] == 1
        assert data["pageSize"] == 20
        assert data["totalRecords"] == 5
        assert len(data["backups"]) == 5
    
    @pytest.mark.asyncio
    async def test_get_backups_pagination(self, admin_token, test_db, admin_user, override_get_db):
        """Should support pagination"""
        # Create 25 backups
        for i in range(25):
            backup = BackupMetadata(
                id=uuid4(),
                backup_type="MANUAL",
                started_at=datetime.now(timezone.utc),
                status="COMPLETED",
                initiated_by=admin_user.id,
                created_at=datetime.now(timezone.utc) - timedelta(hours=i)
            )
            test_db.add(backup)
        await test_db.commit()
        
        # Get page 1
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.get(
                "/backups?page=1&pageSize=10",
                headers={"Authorization": f"Bearer {admin_token}"}
            )
        
        assert response.status_code == 200
        data = response.json()
        assert len(data["backups"]) == 10
        assert data["totalPages"] == 3
        
        # Get page 2
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.get(
                "/backups?page=2&pageSize=10",
                headers={"Authorization": f"Bearer {admin_token}"}
            )
        
        assert response.status_code == 200
        data = response.json()
        assert len(data["backups"]) == 10
    
    @pytest.mark.asyncio
    async def test_get_backups_filter_by_type(self, admin_token, test_db, admin_user, override_get_db):
        """Should filter backups by type"""
        # Create manual and scheduled backups
        for backup_type in ["MANUAL", "SCHEDULED"]:
            for i in range(3):
                backup = BackupMetadata(
                    id=uuid4(),
                    backup_type=backup_type,
                    started_at=datetime.now(timezone.utc),
                    status="COMPLETED",
                    initiated_by=admin_user.id if backup_type == "MANUAL" else None,
                    created_at=datetime.now(timezone.utc)
                )
                test_db.add(backup)
        await test_db.commit()
        
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.get(
                "/backups?type=MANUAL",
                headers={"Authorization": f"Bearer {admin_token}"}
            )
        
        assert response.status_code == 200
        data = response.json()
        assert data["totalRecords"] == 3
        assert all(b["type"] == "MANUAL" for b in data["backups"])
    
    @pytest.mark.asyncio
    async def test_get_backups_requires_admin(self, member_token, override_get_db):
        """Non-admin should not be able to view backups"""
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.get(
                "/backups",
                headers={"Authorization": f"Bearer {member_token}"}
            )
        
        assert response.status_code == 403


class TestGetBackupDetail:
    """Test backup detail endpoint"""
    
    @pytest.mark.asyncio
    async def test_get_backup_detail(self, admin_token, test_db, admin_user, override_get_db):
        """Should retrieve detailed backup information"""
        backup = BackupMetadata(
            id=uuid4(),
            backup_type="MANUAL",
            started_at=datetime.now(timezone.utc),
            completed_at=datetime.now(timezone.utc) + timedelta(minutes=3),
            status="VERIFIED",
            verification_status="VERIFIED",
            initiated_by=admin_user.id,
            description="Test backup",
            size_bytes=5000000,
            checksum="abc123",
            storage_location="Local Storage",
            verified_at=datetime.now(timezone.utc),
            created_at=datetime.now(timezone.utc)
        )
        test_db.add(backup)
        await test_db.commit()
        
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.get(
                f"/backups/{backup.id}",
                headers={"Authorization": f"Bearer {admin_token}"}
            )
        
        assert response.status_code == 200
        data = response.json()
        assert data["backupId"] == str(backup.id)
        assert data["type"] == "MANUAL"
        assert data["verified"] is True
        assert "createdBy" in data
        assert "storage" in data
        assert "restoreHistory" in data
    
    @pytest.mark.asyncio
    async def test_get_backup_detail_not_found(self, admin_token, override_get_db):
        """Should return 404 for non-existent backup"""
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.get(
                f"/backups/{uuid4()}",
                headers={"Authorization": f"Bearer {admin_token}"}
            )
        
        assert response.status_code == 404


class TestRestoreBackup:
    """Test backup restore endpoint"""
    
    @pytest.mark.asyncio
    async def test_restore_backup_success(self, admin_token, test_db, admin_user, override_get_db):
        """Should be able to restore verified backup"""
        backup = BackupMetadata(
            id=uuid4(),
            backup_type="MANUAL",
            started_at=datetime.now(timezone.utc),
            completed_at=datetime.now(timezone.utc) + timedelta(minutes=3),
            status="VERIFIED",
            verification_status="VERIFIED",
            initiated_by=admin_user.id,
            created_at=datetime.now(timezone.utc)
        )
        test_db.add(backup)
        await test_db.commit()
        
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.post(
                f"/backups/{backup.id}/restore",
                json={"reason": "Testing restore functionality"},
                headers={"Authorization": f"Bearer {admin_token}"}
            )
        
        assert response.status_code == 202
        data = response.json()
        assert data["backupId"] == str(backup.id)
        assert data["status"] == "RESTORING"
        assert "startedAt" in data
    
    @pytest.mark.asyncio
    async def test_restore_unverified_backup_fails(self, admin_token, test_db, admin_user, override_get_db):
        """Should not allow restoring unverified backup"""
        backup = BackupMetadata(
            id=uuid4(),
            backup_type="MANUAL",
            started_at=datetime.now(timezone.utc),
            completed_at=datetime.now(timezone.utc),
            status="COMPLETED",
            verification_status="PENDING",
            initiated_by=admin_user.id,
            created_at=datetime.now(timezone.utc)
        )
        test_db.add(backup)
        await test_db.commit()
        
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.post(
                f"/backups/{backup.id}/restore",
                json={"reason": "Testing restore functionality"},
                headers={"Authorization": f"Bearer {admin_token}"}
            )
        
        assert response.status_code == 409
    
    @pytest.mark.asyncio
    async def test_restore_requires_reason(self, admin_token, test_db, admin_user, override_get_db):
        """Should require reason for restore"""
        backup = BackupMetadata(
            id=uuid4(),
            backup_type="MANUAL",
            started_at=datetime.now(timezone.utc),
            status="VERIFIED",
            verification_status="VERIFIED",
            initiated_by=admin_user.id,
            created_at=datetime.now(timezone.utc)
        )
        test_db.add(backup)
        await test_db.commit()
        
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.post(
                f"/backups/{backup.id}/restore",
                json={"reason": ""},
                headers={"Authorization": f"Bearer {admin_token}"}
            )
        
        assert response.status_code == 422


class TestVerifyBackup:
    """Test backup verification endpoint"""
    
    @pytest.mark.asyncio
    async def test_verify_backup_success(self, admin_token, test_db, admin_user, override_get_db):
        """Should be able to verify completed backup"""
        backup = BackupMetadata(
            id=uuid4(),
            backup_type="MANUAL",
            started_at=datetime.now(timezone.utc),
            completed_at=datetime.now(timezone.utc) + timedelta(minutes=3),
            status="COMPLETED",
            verification_status="PENDING",
            initiated_by=admin_user.id,
            created_at=datetime.now(timezone.utc)
        )
        test_db.add(backup)
        await test_db.commit()
        
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.post(
                f"/backups/{backup.id}/verify",
                headers={"Authorization": f"Bearer {admin_token}"}
            )
        
        assert response.status_code == 202
        data = response.json()
        assert data["backupId"] == str(backup.id)
        assert data["status"] == "VERIFYING"
        assert "startedAt" in data
    
    @pytest.mark.asyncio
    async def test_verify_incomplete_backup_fails(self, admin_token, test_db, admin_user, override_get_db):
        """Should not allow verifying incomplete backup"""
        backup = BackupMetadata(
            id=uuid4(),
            backup_type="MANUAL",
            started_at=datetime.now(timezone.utc),
            status="IN_PROGRESS",
            initiated_by=admin_user.id,
            created_at=datetime.now(timezone.utc)
        )
        test_db.add(backup)
        await test_db.commit()
        
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.post(
                f"/backups/{backup.id}/verify",
                headers={"Authorization": f"Bearer {admin_token}"}
            )
        
        assert response.status_code == 409


class TestBackupService:
    """Test backup service methods"""
    
    @pytest.mark.asyncio
    async def test_complete_backup(self, backup_service, test_db, admin_user):
        """Service should be able to complete backup"""
        # Create backup
        response = await backup_service.create_backup("MANUAL", "Test", admin_user.id)
        backup_id = response.backup_id
        
        # Complete it
        await backup_service.complete_backup(
            backup_id=backup_id,
            success=True,
            size_bytes=5000000,
            checksum="abc123"
        )
        
        # Verify
        detail = await backup_service.get_backup_detail(backup_id)
        assert detail.status == "COMPLETED"
        assert detail.size == "5 MB"
    
    @pytest.mark.asyncio
    async def test_complete_verification(self, backup_service, test_db, admin_user):
        """Service should be able to complete verification"""
        # Create and complete backup
        response = await backup_service.create_backup("MANUAL", "Test", admin_user.id)
        backup_id = response.backup_id
        await backup_service.complete_backup(backup_id, True, 5000000, "abc123")
        
        # Start verification
        await backup_service.verify_backup(backup_id)
        
        # Complete verification
        await backup_service.complete_verification(backup_id, True)
        
        # Verify
        detail = await backup_service.get_backup_detail(backup_id)
        assert detail.status == "VERIFIED"
        assert detail.verified is True
    
    @pytest.mark.asyncio
    async def test_format_size(self):
        """Should format bytes correctly"""
        assert BackupService._format_size(None) == "Unknown"
        assert BackupService._format_size(500) == "500 B"
        assert BackupService._format_size(1024) == "1 KB"
        assert BackupService._format_size(1024 * 1024) == "1 MB"
        assert BackupService._format_size(1024 * 1024 * 1024) == "1 GB"
