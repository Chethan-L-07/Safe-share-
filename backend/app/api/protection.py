from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.services.workflow_orchestrator import WorkflowOrchestrator
from app.schemas.protection import ProtectionApplyRequest
from app.schemas.verification import VerificationResult, AttackStepResult
from app.storage import get_storage_service

router = APIRouter(prefix="/scans", tags=["Protection & Verification"])

@router.post("/{scan_id}/protect")
def apply_protection_preview(
    scan_id: str,
    req: ProtectionApplyRequest,
    db: Session = Depends(get_db)
):
    orchestrator = WorkflowOrchestrator(db)
    try:
        results = orchestrator.run_protection_and_verification(
            scan_id=scan_id,
            default_method=req.default_method,
            default_strength=req.default_strength
        )
        storage = get_storage_service()
        protected_url = storage.get_url(f"protected/{scan_id}_protected.png")

        attack_steps = [
            AttackStepResult(
                attack_name=s["attack_name"],
                description=s["description"],
                residual_detected=s["residual_detected"],
                details=s.get("details")
            )
            for s in results.get("attack_steps", [])
        ]

        return VerificationResult(
            scan_id=scan_id,
            total_iterations=results["total_iterations"],
            initial_sensitive_regions=results["initial_sensitive_regions"],
            residual_sensitive_regions=results["residual_sensitive_regions"],
            status=results["final_status"],
            attack_steps=attack_steps,
            protected_image_url=protected_url
        )
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Protection error: {str(e)}")

@router.post("/{scan_id}/verify", response_model=VerificationResult)
def verify_protected_image(
    scan_id: str,
    db: Session = Depends(get_db)
):
    orchestrator = WorkflowOrchestrator(db)
    try:
        results = orchestrator.run_protection_and_verification(
            scan_id=scan_id,
            default_method="ADAPTIVE",
            default_strength="HIGH"
        )
        storage = get_storage_service()
        protected_url = storage.get_url(f"protected/{scan_id}_protected.png")

        attack_steps = [
            AttackStepResult(
                attack_name=s["attack_name"],
                description=s["description"],
                residual_detected=s["residual_detected"],
                details=s.get("details")
            )
            for s in results.get("attack_steps", [])
        ]

        return VerificationResult(
            scan_id=scan_id,
            total_iterations=results["total_iterations"],
            initial_sensitive_regions=results["initial_sensitive_regions"],
            residual_sensitive_regions=results["residual_sensitive_regions"],
            status=results["final_status"],
            attack_steps=attack_steps,
            protected_image_url=protected_url
        )
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
