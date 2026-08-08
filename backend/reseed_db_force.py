"""Force reseed database with properly hashed passwords."""
import asyncio
from sqlalchemy import select, delete
from app.core.database import AsyncSessionLocal
from app.models.user import User, UserRole
from app.core.security import hash_password

async def reseed():
    async with AsyncSessionLocal() as db:
        # Delete all existing users
        print("Deleting existing users...")
        await db.execute(delete(User))
        await db.commit()
        
        # Create admin with properly hashed password
        print("Creating admin user...")
        admin = User(
            email="admin@innotech.com",
            password_hash=hash_password("admin123"),
            full_name="Admin User",
            role=UserRole.ADMIN
        )
        db.add(admin)
        
        # Create test member
        print("Creating member user...")
        member = User(
            email="member@innotech.com",
            password_hash=hash_password("member123"),
            full_name="Test Member",
            role=UserRole.MEMBER
        )
        db.add(member)
        
        # Create another test member
        print("Creating student user...")
        member2 = User(
            email="student@innotech.com",
            password_hash=hash_password("student123"),
            full_name="John Doe",
            role=UserRole.MEMBER
        )
        db.add(member2)
        
        await db.commit()
        print("\n✅ Database reseeded successfully!")
        print("\n📋 Login Credentials:")
        print("   Admin: admin@innotech.com / admin123")
        print("   Member 1: member@innotech.com / member123")
        print("   Member 2: student@innotech.com / student123")
        
        # Verify hashes are working
        print("\n🔍 Verifying password hashes...")
        result = await db.execute(select(User).where(User.email == "admin@innotech.com"))
        admin_check = result.scalar_one()
        print(f"   Admin password hash starts with: {admin_check.password_hash[:20]}...")

if __name__ == "__main__":
    asyncio.run(reseed())
