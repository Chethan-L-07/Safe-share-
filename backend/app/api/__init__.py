from fastapi import APIRouter
from app.api.scans import router as scans_router
from app.api.analysis import router as analysis_router
from app.api.consent import router as consent_router
from app.api.protection import router as protection_router
from app.api.exposure import router as exposure_router
from app.api.evidence import router as evidence_router
from app.api.remediation import router as remediation_router
from app.api.reports import router as reports_router
from app.api.storage_serve import router as storage_router
from app.api.benchmark import router as benchmark_router
from app.api.safeshare_v2 import router as safeshare_v2_router

api_router = APIRouter()
api_router.include_router(scans_router)
api_router.include_router(analysis_router)
api_router.include_router(consent_router)
api_router.include_router(protection_router)
api_router.include_router(exposure_router)
api_router.include_router(evidence_router)
api_router.include_router(remediation_router)
api_router.include_router(reports_router)
api_router.include_router(storage_router)
api_router.include_router(benchmark_router)
api_router.include_router(safeshare_v2_router)

