from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models.exposure import Exposure
from app.models.removal_request import RemovalRequest
from app.schemas.exposure import RemovalRequestCreate, RemovalRequestResponse, RemovalRequestUpdate

router = APIRouter(tags=["Remediation & Takedown"])

TEMPLATES = {
    "GDPR_ARTICLE_17": {
        "subject": "Request for Erasure under GDPR Article 17 (Right to be Forgotten)",
        "body": "Dear Webmaster / Data Protection Officer,\n\nI am writing to formally request the immediate removal and erasure of personal image data and sensitive identifiers published without consent on your URL: {source_url}.\n\nUnder Article 17 of the General Data Protection Regulation (GDPR), I have the right to obtain erasure of personal data without undue delay.\n\nPlease confirm receipt of this notice and prompt removal.\n\nSincerely,\nSafeShare Verified User"
    },
    "CCPA_DELETION": {
        "subject": "Request for Deletion of Personal Information under CCPA",
        "body": "Dear Privacy Team,\n\nPursuant to the California Consumer Privacy Act (CCPA), Cal. Civ. Code § 1798.105, I hereby request the immediate deletion of my personal information and images hosted at: {source_url}.\n\nPlease acknowledge receipt and confirm completion of this request within the statutory timeframe.\n\nSincerely,\nSafeShare Verified User"
    },
    "IT_ACT_INDIA": {
        "subject": "Urgent Takedown Notice under Information Technology Act, 2000 (Section 66E / 67 / IT Rules 2021)",
        "body": "To the Grievance Officer / Webmaster,\n\nThis is a formal notice regarding unauthorized publication of private/personal image data at URL: {source_url}.\n\nUnder the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, and Section 66E/67 of the IT Act, intermediaries are obligated to remove unauthorized personal visual content within 24–36 hours of receipt of notice.\n\nPlease take down the offending material immediately and confirm compliance.\n\nRegards,\nSafeShare Verified User"
    },
    "DPDP_ACT_2023": {
        "subject": "Notice for Erasure of Personal Data under Digital Personal Data Protection Act, 2023 (Section 12)",
        "body": "To the Data Protection Officer / Grievance Officer,\n\nPursuant to Section 12 (Right to Correction and Erasure of Personal Data) of India's Digital Personal Data Protection Act, 2023, I hereby request the immediate erasure and withdrawal of unauthorized personal visual data published at URL: {source_url}.\n\nPlease acknowledge receipt and confirm compliance within statutory time limits.\n\nRegards,\nSafeShare Verified User"
    },
    "GENERAL_PRIVACY_REQUEST": {
        "subject": "Urgent Privacy Removal Request regarding unauthorized photo publication",
        "body": "Hello,\n\nI recently discovered that a photograph containing my private sensitive information is hosted on your page at: {source_url}.\n\nThis material was published without authorization. I kindly request that you remove the image and references immediately.\n\nThank you for your prompt assistance.\n\nRegards,\nSafeShare Verified User"
    }
}

@router.post("/exposures/{exposure_id}/removal-request", response_model=RemovalRequestResponse)
def create_removal_request_draft(
    exposure_id: str,
    req: RemovalRequestCreate,
    db: Session = Depends(get_db)
):
    exposure = db.query(Exposure).filter(Exposure.exposure_id == exposure_id).first()
    if not exposure:
        raise HTTPException(status_code=404, detail="Exposure record not found.")

    tmpl = TEMPLATES.get(req.template_type, TEMPLATES["GENERAL_PRIVACY_REQUEST"])
    subject = tmpl["subject"]
    body = tmpl["body"].format(source_url=exposure.source_url)

    request_obj = RemovalRequest(
        exposure_id=exposure_id,
        template_type=req.template_type,
        recipient_email=req.recipient_email or f"privacy@{exposure.domain}",
        subject=subject,
        body_text=body,
        status="DRAFTED",
        notes=req.notes
    )
    db.add(request_obj)
    exposure.status = "REMOVAL_REQUESTED"
    db.commit()
    db.refresh(request_obj)
    return request_obj

@router.get("/exposures/{exposure_id}/removal-requests", response_model=List[RemovalRequestResponse])
def list_exposure_removal_requests(exposure_id: str, db: Session = Depends(get_db)):
    requests = db.query(RemovalRequest).filter(RemovalRequest.exposure_id == exposure_id).all()
    return requests

@router.patch("/removal-requests/{request_id}", response_model=RemovalRequestResponse)
def update_removal_request(
    request_id: str,
    update_data: RemovalRequestUpdate,
    db: Session = Depends(get_db)
):
    req_obj = db.query(RemovalRequest).filter(RemovalRequest.request_id == request_id).first()
    if not req_obj:
        raise HTTPException(status_code=404, detail="Removal request not found.")

    if update_data.subject is not None:
        req_obj.subject = update_data.subject
    if update_data.body_text is not None:
        req_obj.body_text = update_data.body_text
    if update_data.recipient_email is not None:
        req_obj.recipient_email = update_data.recipient_email
    if update_data.status is not None:
        req_obj.status = update_data.status
        if update_data.status == "SUBMITTED_BY_USER":
            req_obj.submitted_at = datetime.utcnow()
    if update_data.notes is not None:
        req_obj.notes = update_data.notes

    req_obj.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(req_obj)
    return req_obj
