from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.services.workflow_orchestrator import WorkflowOrchestrator
from app.models.exposure import Exposure
from app.schemas.exposure import ExposureResponse
from app.storage import get_storage_service

router = APIRouter(tags=["Exposure Discovery"])

@router.post("/scans/{scan_id}/exposure-search", response_model=List[ExposureResponse])
def run_exposure_search(scan_id: str, db: Session = Depends(get_db)):
    orchestrator = WorkflowOrchestrator(db)
    try:
        exposures = orchestrator.run_exposure_search(scan_id)
        storage = get_storage_service()
        response_list = []
        for exp in exposures:
            e_resp = ExposureResponse.from_orm(exp)
            if exp.evidence:
                e_resp.evidence.screenshot_url = storage.get_url(exp.evidence.screenshot_path)
            response_list.append(e_resp)
        return response_list
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Exposure search error: {str(e)}")

@router.get("/scans/{scan_id}/exposures", response_model=List[ExposureResponse])
def get_scan_exposures(scan_id: str, db: Session = Depends(get_db)):
    exposures = db.query(Exposure).filter(Exposure.scan_id == scan_id).all()
    storage = get_storage_service()
    response_list = []
    for exp in exposures:
        e_resp = ExposureResponse.from_orm(exp)
        if exp.evidence:
            e_resp.evidence.screenshot_url = storage.get_url(exp.evidence.screenshot_path)
        response_list.append(e_resp)
    return response_list


from fastapi.responses import HTMLResponse

@router.get("/simulated-view/{page_id}", response_class=HTMLResponse)
def view_simulated_exposure_page(page_id: str, db: Session = Depends(get_db)):
    """Renders a realistic simulated public web page to demonstrate exposure discovery and takedown handling."""
    is_pastebin = "pastebin" in page_id.lower()
    domain = "pastebin-mirror.org" if is_pastebin else "public-forum.community.net"
    title = "Raw Text & Document Archive #8921b4a9" if is_pastebin else "Community Discussion Board > User Profile Dump #71284"
    author = "anonymous_uploader_04" if is_pastebin else "member_net_runner"
    timestamp = "October 2026 (Indexed by SafeShare Web Crawler)"

    # Check if a removal request exists in DB for this URL
    from app.models.removal_request import RemovalRequest
    url_pattern = f"%{page_id}%"
    matching_exp = db.query(Exposure).filter(Exposure.source_url.like(url_pattern)).first()
    has_takedown = False
    takedown_status = "None"
    takedown_type = ""
    if matching_exp:
        rem_req = db.query(RemovalRequest).filter(RemovalRequest.exposure_id == matching_exp.exposure_id).order_by(RemovalRequest.created_at.desc()).first()
        if rem_req:
            has_takedown = True
            takedown_status = rem_req.status
            takedown_type = rem_req.template_type

    status_badge_html = ""
    if has_takedown and takedown_status == "SUBMITTED_BY_USER":
        status_badge_html = f"""
        <div style="background:#ecfdf5; border:1px solid #10b981; color:#065f46; padding:12px 16px; border-radius:8px; margin-bottom:20px;">
            <strong>🛡️ LEGAL TAKEDOWN NOTICE ACTIVE ({takedown_type})</strong><br>
            <span style="font-size:12px;">This post has received a formal removal notice submitted via SafeShare. Compliance review window: 24–36 hours.</span>
        </div>
        """
    elif has_takedown:
        status_badge_html = f"""
        <div style="background:#fffbeb; border:1px solid #f59e0b; color:#92400e; padding:12px 16px; border-radius:8px; margin-bottom:20px;">
            <strong>⚠️ TAKEDOWN NOTICE DRAFTED ({takedown_type})</strong><br>
            <span style="font-size:12px;">A formal privacy takedown notice is currently drafted in SafeShare for this publication URL.</span>
        </div>
        """
    else:
        status_badge_html = """
        <div style="background:#fef2f2; border:1px solid #ef4444; color:#991b1b; padding:12px 16px; border-radius:8px; margin-bottom:20px;">
            <strong>⚠️ SIMULATED PUBLIC EXPOSURE DETECTED</strong><br>
            <span style="font-size:12px;">This simulated page contains unredacted personal identifiers detected by SafeShare's multi-signal matching engine.</span>
        </div>
        """

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>{title} - {domain}</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body {{ font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #0f172a; color: #e2e8f0; margin: 0; padding: 24px; }}
        .container {{ max-width: 860px; margin: 0 auto; }}
        .header {{ background: #1e293b; padding: 20px; border-radius: 8px 8px 0 0; border: 1px solid #334155; border-bottom: none; }}
        .content {{ background: #1e293b; padding: 24px; border-radius: 0 0 8px 8px; border: 1px solid #334155; }}
        .meta {{ font-size: 12px; color: #94a3b8; margin-top: 6px; }}
        .post-body {{ background: #0f172a; padding: 18px; border-radius: 6px; font-family: monospace; font-size: 13px; color: #cbd5e1; border: 1px solid #334155; white-space: pre-wrap; margin: 16px 0; }}
        .badge {{ background: #3b82f6; color: white; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: bold; }}
        .actions {{ margin-top: 20px; display: flex; gap: 10px; }}
        .btn {{ background: #2563eb; color: white; text-decoration: none; padding: 8px 16px; border-radius: 6px; font-size: 13px; font-weight: 500; display: inline-block; }}
        .btn-outline {{ background: transparent; border: 1px solid #64748b; color: #cbd5e1; }}
        .btn:hover {{ opacity: 0.9; }}
    </style>
</head>
<body>
    <div class="container">
        {status_badge_html}
        <div class="header">
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <span class="badge">{domain}</span>
                <span class="meta">{timestamp}</span>
            </div>
            <h1 style="font-size:20px; margin: 10px 0 4px 0; color:#f8fafc;">{title}</h1>
            <div class="meta">Posted by: <strong>{author}</strong> &bull; Status: Publicly Visible</div>
        </div>
        <div class="content">
            <p style="font-size:13px; color:#94a3b8; margin:0 0 10px 0;">Post Body & Discovered Sensitive Content:</p>
            <div class="post-body">Attachment Name: personal_id_upload.png
Status: Public indexing enabled
OCR Text Dump:
[Identity Document / Confidential Record Extracted]
- Name / Identifier detected
- Address / Contact / Unique Number visible
- Verified Perceptual Match Confidence: >90%</div>

            <div class="actions">
                <a href="http://localhost:5173" class="btn btn-outline">&larr; Return to SafeShare App</a>
                <a href="javascript:window.close()" class="btn btn-outline">Close Tab</a>
            </div>
        </div>
    </div>
</body>
</html>"""
    return HTMLResponse(content=html)

