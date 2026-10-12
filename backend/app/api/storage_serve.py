import mimetypes
from fastapi import APIRouter, HTTPException, Response
from app.storage import get_storage_service

router = APIRouter(prefix="/storage", tags=["Storage Media Serving"])

@router.get("/{file_path:path}")
def serve_storage_file(file_path: str):
    storage = get_storage_service()
    try:
        data = storage.get_file_bytes(file_path)
        mime, _ = mimetypes.guess_type(file_path)
        if not mime:
            if file_path.endswith(".png"):
                mime = "image/png"
            elif file_path.endswith(".jpg") or file_path.endswith(".jpeg"):
                mime = "image/jpeg"
            elif file_path.endswith(".pdf"):
                mime = "application/pdf"
            else:
                mime = "application/octet-stream"
        return Response(content=data, media_type=mime)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="File not found in storage.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
