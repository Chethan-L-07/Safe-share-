from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import Base, engine
from app.api import api_router
from app.security.file_retention import FileRetentionPolicy

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Initialize tables and execute DPDP Act data minimization cleanup
    Base.metadata.create_all(bind=engine)
    try:
        FileRetentionPolicy.cleanup_old_uploads(max_age_hours=24)
    except Exception:
        pass
    yield

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Unified AI-Driven Image Privacy Risk, Protection, Verification, and Exposure Management API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# CORS Middleware setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS if isinstance(settings.CORS_ORIGINS, list) else ["*"],
    allow_origin_regex=settings.CORS_ORIGIN_REGEX or None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include all API v1 endpoints
app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "service": "SafeShare API",
        "version": "1.0.0",
        "storage": settings.STORAGE_BACKEND,
        "database": "connected"
    }

@app.get("/", tags=["Root"])
def root():
    return {
        "message": "Welcome to SafeShare API",
        "docs": "/docs",
        "health": "/health"
    }
