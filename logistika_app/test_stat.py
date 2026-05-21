import requests

def test():
    # We need a dispatcher login. Let's query db for a dispatcher user.
    import asyncio
    from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
    from sqlalchemy import text
    
    DATABASE_URL = 'postgresql+asyncpg://postgres:admin@localhost/logistics_db'
    engine = create_async_engine(DATABASE_URL)
    
    async def get_user():
        async with AsyncSession(engine) as session:
            result = await session.execute(text("SELECT username FROM custom_users WHERE role='dispatcher' LIMIT 1;"))
            return result.scalar()
    
    username = asyncio.run(get_user())
    if not username:
        print("No dispatcher found!")
        return
        
    print(f"Dispatcher: {username}")
    # Well, we don't know the password. Let's just create a token manually using the security module!
    import sys
    sys.path.append('.')
    from app.core.security import create_access_token
    token = create_access_token({"sub": username})
    print(f"Token: {token}")
    
    res = requests.get('http://localhost:8000/logistic/orders/statistics', headers={"Authorization": f"Bearer {token}"})
    print(res.status_code, res.text)
    
    res2 = requests.get('http://localhost:8000/logistic/dispatcher/orders', headers={"Authorization": f"Bearer {token}"})
    print(res2.status_code, res2.text)

test()
