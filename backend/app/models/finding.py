import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, DateTime, JSON, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from app.database import Base

class Finding(Base):
    __tablename__ = "findings"

    finding_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    scan_id = Column(String(36), ForeignKey("scans.scan_id", ondelete="CASCADE"), nullable=False)
    
    # Category: identity_document, personal_name, phone_number, email_address,
    # address_location, vehicle_plate, financial_data, qr_barcode, face, username, other
    category = Column(String(64), nullable=False)
    sub_category = Column(String(64), nullable=True)
    confidence = Column(Float, nullable=False)
    
    # Risk Level: LOW, MEDIUM, HIGH, CRITICAL
    risk_level = Column(String(32), nullable=False)
    
    # Bounding Box: [ymin, xmin, ymax, xmax] or [x, y, w, h] normalized / pixel coords
    # Stored as JSON: {"x": 100, "y": 150, "width": 200, "height": 80}
    bbox = Column(JSON, nullable=False)
    
    # Redacted or non-sensitive token reference (never raw full PII in db per data minimization)
    ocr_text_reference = Column(String(255), nullable=True)
    
    explanation = Column(String(512), nullable=False)
    recommended_action = Column(String(64), nullable=False)  # STRONG_MASK, BLUR, PIXELATE, CROP
    
    selected_for_protection = Column(Boolean, default=True, nullable=False)
    applied_protection_method = Column(String(64), nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    scan = relationship("Scan", back_populates="findings")
