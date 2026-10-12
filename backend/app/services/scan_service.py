import uuid
from typing import Optional, Dict, Any, List
from sqlalchemy.orm import Session
from app.models.scan import Scan
from app.models.finding import Finding
from app.models.protection_attempt import ProtectionAttempt
from app.models.exposure import Exposure
from app.models.evidence import Evidence
from app.storage import get_storage_service
from app.ai.preprocessor import ImagePreprocessor

class ScanService:
    def __init__(self, db: Session):
        self.db = db
        self.storage = get_storage_service()

    def create_scan_from_upload(
        self,
        file_bytes: bytes,
        filename: str,
        mime_type: str,
        user_id: Optional[str] = None
    ) -> Scan:
        scan_id = str(uuid.uuid4())
        
        # 1. Parse Image metadata & validate
        pil_img = ImagePreprocessor.load_image_from_bytes(file_bytes)
        img_meta = ImagePreprocessor.get_image_metadata(pil_img)
        
        # 2. Save original securely to storage
        ext = filename.split(".")[-1] if "." in filename else "png"
        storage_dest = f"uploads/{scan_id}_original.{ext}"
        self.storage.save_file(file_bytes, storage_dest)

        # 3. Create Scan Record in DB
        scan = Scan(
            scan_id=scan_id,
            user_id=user_id,
            original_filename=filename,
            mime_type=mime_type,
            file_size=len(file_bytes),
            width=img_meta["width"],
            height=img_meta["height"],
            original_image_path=storage_dest,
            status="UPLOADED",
            meta_info=img_meta
        )
        self.db.add(scan)
        self.db.commit()
        self.db.refresh(scan)
        return scan

    def get_scan(self, scan_id: str) -> Optional[Scan]:
        return self.db.query(Scan).filter(Scan.scan_id == scan_id).first()

    def update_scan_status(self, scan_id: str, status: str, final_status: Optional[str] = None) -> Scan:
        scan = self.get_scan(scan_id)
        if scan:
            scan.status = status
            if final_status:
                scan.final_status = final_status
            self.db.commit()
            self.db.refresh(scan)
        return scan
