import logging
from contextlib import asynccontextmanager

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.v1 import admin as admin_router
from app.api.v1 import auth as auth_router
from app.api.v1 import courier as courier_router
from app.api.v1 import customer as customer_router
from app.api.v1 import dispatcher as dispatcher_router
from app.api.v1 import realtime as realtime_router
from app.api.v1 import uploads as uploads_router
from app.core.config import settings
from app.db.database import Base, engine
from app.models import *  # noqa: F401,F403  (modellarni metadataga ulash uchun)

logging.basicConfig(level=logging.INFO if not settings.is_production else logging.WARNING)


@asynccontextmanager
async def lifespan(_: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    await engine.dispose()


app = FastAPI(
    title=settings.APP_NAME,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(auth_router.router, prefix="/api/v1")
app.include_router(customer_router.router, prefix="/api/v1")
app.include_router(courier_router.router, prefix="/api/v1")
app.include_router(dispatcher_router.router, prefix="/api/v1")
app.include_router(admin_router.router, prefix="/api/v1")
app.include_router(realtime_router.router, prefix="/api/v1")
app.include_router(uploads_router.router, prefix="/api/v1")

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")


@app.get("/", tags=["Health"])
async def root():
    return {
        "app": settings.APP_NAME,
        "status": "ok",
        "env": settings.APP_ENV,
        "docs": "/docs",
    }


@app.get("/health", tags=["Health"])
async def health():
    return {"status": "ok"}
