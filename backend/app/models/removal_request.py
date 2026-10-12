import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.database import Base

class RemovalRequest(Base):
    __tablename__ = "removal_requests"

    request_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    exposure_id = Column(String(36), ForeignKey("exposures.exposure_id", ondelete="CASCADE"), nullable=False)
    
    # Template: GDPR_ARTICLE_17, CCPA_DELETION, IT_ACT_INDIA, DMCA_TAKEDOWN, GENERAL_PRIVACY_REQUEST
    template_type = Column(String(64), nullable=False)
    
    recipient_email = Column(String(255), nullable=True)
    subject = Column(String(255), nullable=False)
    body_text = Column(Text, nullable=False)
    
    # Status: DRAFTED, SUBMITTED_BY_USER, PENDING, REMOVED, REJECTED, UNABLE_TO_VERIFY
    status = Column(String(64), default="DRAFTED", nullable=False)
    
    submitted_at = Column(DateTime, nullable=True)
    last_checked_at = Column(DateTime, nullable=True)
    notes = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    exposure = relationship("Exposure", back_populates="removal_requests")
