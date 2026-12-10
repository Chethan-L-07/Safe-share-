import os
import sys
from pathlib import Path
from contextlib import asynccontextmanager

# Point backend package imports to ./backend
ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT_DIR / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

# Use writable /tmp storage for SQLite on read-only Vercel serverless filesystem
if os.getenv("VERCEL") and not os.getenv("DATABASE_URL"):
    os.environ["DATABASE_URL"] = "sqlite:////tmp/safeshare.db"

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import Base, engine
from app.models.scan_history import ScanHistory, OnlineCheckCache, AppSetting  # noqa: F401
from app.api.safeshare_v2 import router as safeshare_v2_router

Base.metadata.create_all(bind=engine)


@asynccontextmanager
async def lifespan(app_instance: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS if isinstance(settings.CORS_ORIGINS, list) else ["*"],
    allow_origin_regex=settings.CORS_ORIGIN_REGEX or None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount v2 router both at /api/v2/* (direct rewrite preservation) and /v2/* (fallback)
app.include_router(safeshare_v2_router, prefix="/api")
app.include_router(safeshare_v2_router, include_in_schema=False)


@app.get("/api/health")
@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "SafeShare API", "runtime": "vercel"}
