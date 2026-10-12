import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.database import Base

class Exposure(Base):
    __tablename__ = "exposures"

    exposure_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    scan_id = Column(String(36), ForeignKey("scans.scan_id", ondelete="CASCADE"), nullable=False)
    
    source_url = Column(String(1024), nullable=False)
    domain = Column(String(255), nullable=False)
    direct_image_url = Column(String(1024), nullable=True)
    
    # Matching metrics
    similarity_score = Column(Float, nullable=False)  # 0.0 - 100.0 or 0.0 - 1.0
    ocr_similarity = Column(Float, nullable=True)
    visual_embedding_similarity = Column(Float, nullable=True)
    perceptual_hash_distance = Column(Float, nullable=True)
    
    # Classification: HIGH_CONFIDENCE, PROBABLE, POSSIBLE
    match_classification = Column(String(32), nullable=False)
    
    # Findings found exposed online
    exposed_categories = Column(JSON, nullable=True)
    
    # Status: DETECTED, VERIFIED_BY_USER, REMOVAL_REQUESTED, REMOVED, UNABLE_TO_VERIFY
    status = Column(String(64), default="DETECTED", nullable=False)

    first_detected_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    last_checked_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    scan = relationship("Scan", back_populates="exposures")
    evidence = relationship("Evidence", back_populates="exposure", uselist=False, cascade="all, delete-orphan")
    removal_requests = relationship("RemovalRequest", back_populates="exposure", cascade="all, delete-orphan")
