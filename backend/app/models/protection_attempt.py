import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime, JSON, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base

class ProtectionAttempt(Base):
    __tablename__ = "protection_attempts"

    attempt_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    scan_id = Column(String(36), ForeignKey("scans.scan_id", ondelete="CASCADE"), nullable=False)
    
    iteration = Column(Integer, nullable=False, default=1)
    method = Column(String(64), nullable=False)  # BLUR, PIXELATE, MASK, HYBRID
    strength = Column(String(32), nullable=False)  # LOW, MEDIUM, HIGH, MAXIMUM
    
    # Verification and attack results for this iteration
    attacks_applied = Column(JSON, nullable=True) # e.g. ["UPSCALING", "SHARPENING", "CONTRAST_BOOST", "RECOMPRESSION"]
    residual_count = Column(Integer, default=0, nullable=False)
    residual_details = Column(JSON, nullable=True)
    
    # Status: PASSED, FAILED_LEAKAGE, MAX_ITERATIONS_REACHED
    status = Column(String(64), nullable=False)
    
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    scan = relationship("Scan", back_populates="protection_attempts")
