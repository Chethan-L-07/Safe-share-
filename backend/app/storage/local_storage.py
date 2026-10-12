import os
from pathlib import Path
from app.storage.interfaces import StorageService
from app.config import settings

class LocalStorageService(StorageService):
    def __init__(self, base_dir: str = None):
        if base_dir:
            self.base_dir = Path(base_dir).resolve()
        else:
            # Resolving relative to project root or current storage directory
            self.base_dir = Path(settings.STORAGE_LOCAL_ROOT).resolve()
        
        # Ensure subdirectories exist
        (self.base_dir / "uploads").mkdir(parents=True, exist_ok=True)
        (self.base_dir / "protected").mkdir(parents=True, exist_ok=True)
        (self.base_dir / "evidence").mkdir(parents=True, exist_ok=True)
        (self.base_dir / "reports").mkdir(parents=True, exist_ok=True)

    def _resolve_path(self, relative_path: str) -> Path:
        clean_path = relative_path.lstrip("/\\")
        return (self.base_dir / clean_path).resolve()

    def save_file(self, file_content: bytes, destination_path: str) -> str:
        full_path = self._resolve_path(destination_path)
        full_path.parent.mkdir(parents=True, exist_ok=True)
        with open(full_path, "wb") as f:
            f.write(file_content)
        return destination_path

    def get_file_bytes(self, storage_path: str) -> bytes:
        full_path = self._resolve_path(storage_path)
        if not full_path.exists():
            raise FileNotFoundError(f"File not found in storage: {storage_path}")
        with open(full_path, "rb") as f:
            return f.read()

    def file_exists(self, storage_path: str) -> bool:
        return self._resolve_path(storage_path).exists()

    def delete_file(self, storage_path: str) -> bool:
        full_path = self._resolve_path(storage_path)
        if full_path.exists():
            os.remove(full_path)
            return True
        return False

    def get_url(self, storage_path: str) -> str:
        clean_path = storage_path.replace("\\", "/").lstrip("/")
        return f"/api/storage/{clean_path}"
