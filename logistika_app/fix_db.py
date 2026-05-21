import asyncio
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

async def fix_database():
    engine = create_async_engine("postgresql+asyncpg://postgres:admin@localhost:5432/logistics_db")
    
    async with engine.begin() as conn:
        # Fix role values - convert uppercase to lowercase
        await conn.execute(text("UPDATE custom_users SET role = LOWER(role) WHERE role != LOWER(role)"))
        
        # Check current values
        result = await conn.execute(text("SELECT DISTINCT role FROM custom_users"))
        roles = result.fetchall()
        print("Current roles in DB:", roles)
        
        # Also ensure enum values are correct
        await conn.execute(text("ALTER TYPE userrole RENAME TO userrole_old"))
        await conn.execute(text("""
            CREATE TYPE userrole AS ENUM ('admin', 'customer', 'courier', 'dispatcher')
        """))
        await conn.execute(text("""
            ALTER TABLE custom_users 
            ALTER COLUMN role TYPE userrole 
            USING role::userrole
        """))
        await conn.execute(text("DROP TYPE userrole_old"))
        
        print("Database fixed successfully!")
    
    await engine.dispose()

asyncio.run(fix_database())
