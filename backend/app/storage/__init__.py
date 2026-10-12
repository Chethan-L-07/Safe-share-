from app.storage.interfaces import StorageService
from app.storage.local_storage import LocalStorageService
from app.storage.s3_storage import S3StorageService
from app.config import settings

def get_storage_service() -> StorageService:
    if settings.STORAGE_BACKEND.lower() == "s3" and settings.AWS_ACCESS_KEY_ID:
        return S3StorageService()
    return LocalStorageService()

__all__ = ["StorageService", "LocalStorageService", "S3StorageService", "get_storage_service"]
