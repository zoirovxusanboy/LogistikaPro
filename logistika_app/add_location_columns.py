import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text

SQLALCHEMY_DATABASE_URL = "postgresql+asyncpg://postgres:admin@localhost:5432/logistics_db"

engine = create_async_engine(SQLALCHEMY_DATABASE_URL, echo=True)
SessionLocal = sessionmaker(
    autocommit=False, 
    autoflush=False, 
    bind=engine, 
    class_=AsyncSession
)

async def add_location_columns():
    async with engine.begin() as conn:
        # start_latitude ustunini qo'shish
        await conn.execute(text("""
            ALTER TABLE orders 
            ADD COLUMN IF NOT EXISTS start_latitude NUMERIC(10, 8)
        """))
        
        # start_longitude ustunini qo'shish
        await conn.execute(text("""
            ALTER TABLE orders 
            ADD COLUMN IF NOT EXISTS start_longitude NUMERIC(11, 8)
        """))
        
        # end_latitude ustunini qo'shish
        await conn.execute(text("""
            ALTER TABLE orders 
            ADD COLUMN IF NOT EXISTS end_latitude NUMERIC(10, 8)
        """))
        
        # end_longitude ustunini qo'shish
        await conn.execute(text("""
            ALTER TABLE orders 
            ADD COLUMN IF NOT EXISTS end_longitude NUMERIC(11, 8)
        """))
        
        # courier_latitude ustunini qo'shish
        await conn.execute(text("""
            ALTER TABLE orders 
            ADD COLUMN IF NOT EXISTS courier_latitude NUMERIC(10, 8)
        """))
        
        # courier_longitude ustunini qo'shish
        await conn.execute(text("""
            ALTER TABLE orders 
            ADD COLUMN IF NOT EXISTS courier_longitude NUMERIC(11, 8)
        """))
        
        # courier_last_updated ustunini qo'shish
        await conn.execute(text("""
            ALTER TABLE orders 
            ADD COLUMN IF NOT EXISTS courier_last_updated TIMESTAMP WITHOUT TIME ZONE
        """))
        
        print("✅ Barcha joylashuv ustunlari muvaffaqiyatli qo'shildi!")

if __name__ == "__main__":
    asyncio.run(add_location_columns())
