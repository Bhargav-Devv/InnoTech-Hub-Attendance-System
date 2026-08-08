"""Reset database by dropping alembic_version table."""
import asyncio
import asyncpg

async def reset_db():
    conn = await asyncpg.connect("postgresql://postgres:24BK1A66Y1@localhost:5432/attendance_app_dev")
    try:
        # Drop alembic_version table
        await conn.execute("DROP TABLE IF EXISTS alembic_version CASCADE")
        print("✅ Dropped alembic_version table")
        
        # Drop all tables (clean slate)
        await conn.execute("DROP TABLE IF EXISTS presence_events CASCADE")
        await conn.execute("DROP TABLE IF EXISTS attendance_records CASCADE")
        await conn.execute("DROP TABLE IF EXISTS sessions CASCADE")
        await conn.execute("DROP TABLE IF EXISTS users CASCADE")
        print("✅ Dropped all tables")
    finally:
        await conn.close()

if __name__ == "__main__":
    asyncio.run(reset_db())
