import os
import time
from pathlib import Path
from app.config import settings

class FileRetentionPolicy:
    """Enforces data minimization by purging temporary raw files after processing or retention expiry."""

    @staticmethod
    def cleanup_old_uploads(max_age_hours: int = 24):
        storage_root = Path(settings.STORAGE_LOCAL_ROOT).resolve()
        uploads_dir = storage_root / "uploads"
        if not uploads_dir.exists():
            return

        now = time.time()
        for f in uploads_dir.glob("*"):
            if f.is_file() and not f.name.startswith("."):
                mtime = os.path.getmtime(f)
                if (now - mtime) > (max_age_hours * 3600):
                    try:
                        os.remove(f)
                    except Exception:
                        pass
