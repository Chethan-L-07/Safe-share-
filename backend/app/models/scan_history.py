import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime, JSON, Boolean
from app.database import Base


class ScanHistory(Base):
    """Stores privacy-safe scan metadata ONLY. Never stores raw PII values or original images."""
    __tablename__ = "scan_history"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    image_hash = Column(String(64), nullable=False, index=True)
    filename = Column(String(255), nullable=False)
    document_type = Column(String(64), nullable=False)
    provider_used = Column(String(32), nullable=False)
    # List of {id, category, printed_label, format_status, masked, mask_method, verify_status}
    fields = Column(JSON, nullable=False)
    verify_status = Column(String(32), nullable=False, default="PENDING")
    verify_passed = Column(Integer, nullable=False, default=0)
    verify_total = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class OnlineCheckCache(Base):
    """Caches SerpApi Google Lens matches keyed by SHA-256 hash of the image."""
    __tablename__ = "online_check_cache"

    image_hash = Column(String(64), primary_key=True)
    document_type = Column(String(64), nullable=True)
    # List of {position, title, source, link, thumbnail}
    matches = Column(JSON, nullable=False, default=list)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class AppSetting(Base):
    """Stores server-side runtime settings such as Gemini fallback toggle."""
    __tablename__ = "app_settings"

    key = Column(String(64), primary_key=True)
    bool_value = Column(Boolean, nullable=False, default=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
