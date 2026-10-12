import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.database import Base

class Evidence(Base):
    __tablename__ = "evidence"

    evidence_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    exposure_id = Column(String(36), ForeignKey("exposures.exposure_id", ondelete="CASCADE"), unique=True, nullable=False)
    
    # Stored media
    screenshot_path = Column(String(512), nullable=True)
    matched_image_path = Column(String(512), nullable=True)
    comparison_diff_path = Column(String(512), nullable=True)
    
    # Metrics JSON
    metrics = Column(JSON, nullable=False) # visual_similarity, ocr_overlap, region_match, timestamp, url, etc.
    
    # SHA-256 integrity hash of evidence payload package
    evidence_hash = Column(String(64), nullable=False)
    
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    exposure = relationship("Exposure", back_populates="evidence")
