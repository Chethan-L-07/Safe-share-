import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime, JSON, Text
from sqlalchemy.orm import relationship
from app.database import Base

class Scan(Base):
    __tablename__ = "scans"

    scan_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(64), nullable=True)
    original_filename = Column(String(255), nullable=False)
    mime_type = Column(String(64), nullable=False)
    file_size = Column(Integer, nullable=True)
    width = Column(Integer, nullable=True)
    height = Column(Integer, nullable=True)
    
    # Paths / Storage Keys
    original_image_path = Column(String(512), nullable=False)
    protected_image_path = Column(String(512), nullable=True)
    pdf_report_path = Column(String(512), nullable=True)
    
    # Status progression
    # Statuses: UPLOADED, ANALYZING, FINDINGS_READY, CONSENT_GIVEN, PROTECTING, VERIFYING, VERIFIED, VERIFICATION_INCOMPLETE, EXPOSURE_SEARCHING, COMPLETED, FAILED
    status = Column(String(64), default="UPLOADED", nullable=False)
    final_status = Column(String(128), nullable=True)
    
    # User Consent
    # options: SHARE_ORIGINAL, PROTECT_SELECTED, PROTECT_ALL
    consent_decision = Column(String(64), nullable=True)
    consent_at = Column(DateTime, nullable=True)
    
    # Overall summary metrics
    risk_score = Column(String(32), nullable=True) # LOW, MEDIUM, HIGH, CRITICAL
    meta_info = Column(JSON, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    findings = relationship("Finding", back_populates="scan", cascade="all, delete-orphan")
    protection_attempts = relationship("ProtectionAttempt", back_populates="scan", cascade="all, delete-orphan")
    exposures = relationship("Exposure", back_populates="scan", cascade="all, delete-orphan")
