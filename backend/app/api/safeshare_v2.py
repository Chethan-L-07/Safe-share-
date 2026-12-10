import asyncio
from datetime import datetime
import hashlib
import io
import math
import os
import secrets
import time
from typing import Dict, Any, List, Optional, Tuple
import httpx
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Request, Response
from PIL import Image, ImageOps
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models.scan_history import ScanHistory, OnlineCheckCache, AppSetting
from app.ai.providers.router import VisionProviderManager

router = APIRouter(prefix="/v2", tags=["SafeShare Minimal Navy API"])

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB
ALLOWED_MIME_TYPES = {"image/jpeg", "image/jpg", "image/png"}

# Strictly in-memory ephemeral store (never written to disk, auto-expires in 90s)
_EPHEMERAL_RAM_STORE: Dict[str, Dict[str, Any]] = {}


def _get_gemini_fallback_setting(db: Session) -> bool:
    row = db.query(AppSetting).filter(AppSetting.key == "gemini_fallback_enabled").first()
    if row is None:
        return os.getenv("GEMINI_FALLBACK_DEFAULT", "false").strip().lower() in ("1", "true", "yes")
    return bool(row.bool_value)


def _cleanup_ephemeral():
    now = time.time()
    expired = [k for k, v in _EPHEMERAL_RAM_STORE.items() if v["expires_at"] < now]
    for k in expired:
        _EPHEMERAL_RAM_STORE.pop(k, None)


class SettingsUpdatePayload(BaseModel):
    gemini_fallback_enabled: bool


class FieldSummaryItem(BaseModel):
    id: str
    category: str
    printed_label: str
    format_status: str
    masked: bool
    mask_method: str
    verify_status: str


class HistoryCreatePayload(BaseModel):
    image_hash: str
    filename: str
    document_type: str
    provider_used: str
    fields: List[FieldSummaryItem]
    verify_status: str
    verify_passed: int
    verify_total: int


@router.get("/settings")
def get_ai_settings(db: Session = Depends(get_db)):
    return {
        "primary_provider": "openai",
        "primary_configured": bool((settings.OPENAI_API_KEY or "").strip()),
        "gemini_fallback_enabled": _get_gemini_fallback_setting(db),
        "gemini_configured": bool((settings.GEMINI_API_KEY or "").strip()),
        "serpapi_configured": bool((settings.SERPAPI_API_KEY or "").strip()),
    }


@router.patch("/settings")
def update_ai_settings(payload: SettingsUpdatePayload, db: Session = Depends(get_db)):
    row = db.query(AppSetting).filter(AppSetting.key == "gemini_fallback_enabled").first()
    if row is None:
        row = AppSetting(key="gemini_fallback_enabled", bool_value=payload.gemini_fallback_enabled)
        db.add(row)
    else:
        row.bool_value = payload.gemini_fallback_enabled
    db.commit()
    return get_ai_settings(db)


@router.post("/detect")
async def detect_indian_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    if (file.content_type or "").lower() not in ALLOWED_MIME_TYPES:
        raise HTTPException(status_code=400, detail="Only JPG and PNG images are supported.")

    file_bytes = await file.read()
    if not file_bytes:
        raise HTTPException(status_code=400, detail="Uploaded image is empty.")
    if len(file_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=400, detail="Image exceeds the 10 MB limit.")

    # Compute deterministic SHA-256 in memory; never persist original image
    image_hash = hashlib.sha256(file_bytes).hexdigest()
    gemini_enabled = _get_gemini_fallback_setting(db)

    manager = VisionProviderManager()
    try:
        result = manager.detect(file_bytes, gemini_fallback_enabled=gemini_enabled)
    except RuntimeError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Detection error: {str(exc)}")
    finally:
        # Release reference to uploaded bytes immediately
        del file_bytes

    cached_online = db.query(OnlineCheckCache).filter(OnlineCheckCache.image_hash == image_hash).first()

    return {
        "image_hash": image_hash,
        "document_type": result["document_type"],
        "provider_used": result["provider_used"],
        "width": result["width"],
        "height": result["height"],
        "fields": result["fields"],
        "cached_online_matches": cached_online.matches if cached_online else None,
    }


@router.get("/history")
def list_scan_history(db: Session = Depends(get_db)):
    records = db.query(ScanHistory).order_by(ScanHistory.created_at.desc()).limit(50).all()
    hashes = {r.image_hash for r in records}
    cached_rows = (
        db.query(OnlineCheckCache).filter(OnlineCheckCache.image_hash.in_(hashes)).all()
        if hashes
        else []
    )
    cache_map = {c.image_hash: c.matches for c in cached_rows}

    return [
        {
            "id": r.id,
            "image_hash": r.image_hash,
            "filename": r.filename,
            "document_type": r.document_type,
            "provider_used": r.provider_used,
            "fields": r.fields,
            "verify_status": r.verify_status,
            "verify_passed": r.verify_passed,
            "verify_total": r.verify_total,
            "created_at": r.created_at.isoformat() + "Z",
            "online_matches": cache_map.get(r.image_hash),
        }
        for r in records
    ]


@router.post("/history")
def save_scan_history(payload: HistoryCreatePayload, db: Session = Depends(get_db)):
    # Store strictly sanitized field metadata; no raw PII values or image bytes
    record = ScanHistory(
        image_hash=payload.image_hash,
        filename=payload.filename[:120],
        document_type=payload.document_type[:64],
        provider_used=payload.provider_used[:32],
        fields=[item.model_dump() for item in payload.fields],
        verify_status=payload.verify_status[:32],
        verify_passed=payload.verify_passed,
        verify_total=payload.verify_total,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return {"id": record.id, "status": "saved"}


@router.delete("/history/{record_id}")
def delete_scan_history(record_id: str, db: Session = Depends(get_db)):
    row = db.query(ScanHistory).filter(ScanHistory.id == record_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="History record not found.")
    db.delete(row)
    db.commit()
    return {"status": "deleted"}


@router.get("/ephemeral-lens/{token}")
def serve_ephemeral_lens_image(token: str):
    """Serves RAM-only image bytes once to SerpApi Google Lens and immediately deletes them."""
    _cleanup_ephemeral()
    entry = _EPHEMERAL_RAM_STORE.pop(token, None)
    if not entry:
        raise HTTPException(status_code=404, detail="Ephemeral image token expired or already consumed.")
    return Response(content=entry["bytes"], media_type=entry["mime_type"])


def _prepare_serpapi_jpeg(file_bytes: bytes, max_bytes: int = 470_000) -> bytes:
    """Compress uploaded image strictly in memory to <= 470 KB JPEG for SerpApi Image API (500 KB limit)."""
    img = ImageOps.exif_transpose(Image.open(io.BytesIO(file_bytes)))
    if img.mode not in ("RGB", "L"):
        img = img.convert("RGB")

    out = file_bytes
    for max_dim in (1200, 900, 700, 500):
        candidate = img
        if max(candidate.size) > max_dim:
            scale = max_dim / float(max(candidate.size))
            candidate = candidate.resize(
                (max(1, int(candidate.width * scale)), max(1, int(candidate.height * scale))),
                Image.Resampling.LANCZOS,
            )
        for quality in (85, 72, 60, 48):
            buf = io.BytesIO()
            candidate.save(buf, format="JPEG", quality=quality)
            out = buf.getvalue()
            if len(out) <= max_bytes:
                return out
    return out


def _image_similarity(ref_rgb: Image.Image, cand_rgb: Image.Image) -> Tuple[float, float, float]:
    """Return (aspect_diff, normalized_cross_correlation, color_mae) between two RGB images."""
    ar_ref = ref_rgb.width / max(1, ref_rgb.height)
    ar_cand = cand_rgb.width / max(1, cand_rgb.height)
    ar_diff = abs(ar_ref - ar_cand) / max(ar_ref, ar_cand)

    a_bytes = ref_rgb.resize((32, 32), Image.Resampling.BILINEAR).tobytes()
    b_bytes = cand_rgb.resize((32, 32), Image.Resampling.BILINEAR).tobytes()

    ga: List[float] = []
    gb: List[float] = []
    color_diff_sum = 0
    for i in range(0, len(a_bytes), 3):
        r1, g1, bl1 = a_bytes[i], a_bytes[i + 1], a_bytes[i + 2]
        r2, g2, bl2 = b_bytes[i], b_bytes[i + 1], b_bytes[i + 2]
        ga.append(0.299 * r1 + 0.587 * g1 + 0.114 * bl1)
        gb.append(0.299 * r2 + 0.587 * g2 + 0.114 * bl2)
        color_diff_sum += abs(r1 - r2) + abs(g1 - g2) + abs(bl1 - bl2)

    n = len(ga)
    ma = sum(ga) / n
    mb = sum(gb) / n
    da = [x - ma for x in ga]
    db = [x - mb for x in gb]
    denom = math.sqrt(sum(x * x for x in da) * sum(x * x for x in db)) or 1.0
    ncc = sum(x * y for x, y in zip(da, db)) / denom
    mae = color_diff_sum / (n * 3 * 255.0)
    return ar_diff, ncc, mae


async def _filter_verified_exact_matches(
    client: httpx.AsyncClient,
    ref_bytes: bytes,
    raw_items: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """Verify SerpApi exact_matches thumbnails against the uploaded image to exclude near-similar/different photos."""
    ref_rgb = ImageOps.exif_transpose(Image.open(io.BytesIO(ref_bytes))).convert("RGB")
    candidates = raw_items[:40]

    async def _fetch_thumb(url: str) -> Optional[bytes]:
        if not url:
            return None
        try:
            r = await client.get(url, timeout=8.0)
            if r.status_code == 200:
                return r.content
        except Exception:
            return None
        return None

    thumb_blobs = await asyncio.gather(
        *[_fetch_thumb(item.get("thumbnail") or "") for item in candidates]
    )

    verified: List[Tuple[float, float, int, Dict[str, Any]]] = []
    for idx, (item, blob) in enumerate(zip(candidates, thumb_blobs)):
        if not blob:
            continue
        try:
            cand_rgb = ImageOps.exif_transpose(Image.open(io.BytesIO(blob))).convert("RGB")
        except Exception:
            continue
        ar_diff, ncc, mae = _image_similarity(ref_rgb, cand_rgb)
        if ar_diff <= 0.12 and ncc >= 0.94 and mae <= 0.065:
            verified.append((ncc, -mae, -idx, item))

    verified.sort(reverse=True)
    return [entry[3] for entry in verified[:20]]


@router.post("/online-check")
async def check_online_exposure(
    request: Request,
    image_hash: Optional[str] = Form(None),
    document_type: Optional[str] = Form(None),
    public_image_url: Optional[str] = Form(None),
    force_refresh: Optional[bool] = Form(False),
    file: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
):
    file_bytes = None

    if file is not None:
        file_bytes = await file.read()
        if file_bytes and not image_hash:
            image_hash = hashlib.sha256(file_bytes).hexdigest()

    if not image_hash and public_image_url:
        image_hash = hashlib.sha256(public_image_url.strip().encode("utf-8")).hexdigest()

    if not image_hash:
        raise HTTPException(status_code=400, detail="Provide an image hash, file, or public image URL.")

    # 1. Return cached result if already searched before unless refresh explicitly requested
    cached = db.query(OnlineCheckCache).filter(OnlineCheckCache.image_hash == image_hash).first()
    if cached is not None and not force_refresh:
        return {
            "image_hash": image_hash,
            "cached": True,
            "requires_public_url": False,
            "matches": cached.matches,
        }

    # 2. Check SerpApi secret
    serpapi_key = (settings.SERPAPI_API_KEY or "").strip()
    if not serpapi_key:
        raise HTTPException(
            status_code=400,
            detail="SERPAPI_API_KEY is not configured on the server.",
        )

    # 3. Call SerpApi Google Lens API (exact_matches only, so generic visual look-alikes are excluded)
    target_url = (public_image_url or "").strip()

    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            lens_params: Dict[str, str] = {
                "engine": "google_lens",
                "type": "exact_matches",
                "api_key": serpapi_key,
            }

            if target_url:
                lens_params["url"] = target_url
            elif file_bytes:
                upload_jpeg = _prepare_serpapi_jpeg(file_bytes)
                img_resp = await client.post(
                    "https://serpapi.com/image",
                    files={"image": ("document.jpg", upload_jpeg, "image/jpeg")},
                    data={"api_key": serpapi_key},
                )
                img_resp.raise_for_status()
                img_id = img_resp.json().get("image_id")
                if not img_id:
                    raise HTTPException(status_code=502, detail="SerpApi /image upload did not return an image_id.")
                lens_params["image_id"] = img_id
            else:
                raise HTTPException(status_code=400, detail="Upload an image or enter a public image URL.")

            resp = await client.get(
                "https://serpapi.com/search.json",
                params=lens_params,
            )
            resp.raise_for_status()
            data = resp.json()

            combined_raw = []
            seen_links = set()
            for item in (data.get("exact_matches") or []):
                link = item.get("link")
                if link and link not in seen_links:
                    seen_links.add(link)
                    combined_raw.append(item)

            if file_bytes and combined_raw:
                combined_raw = await _filter_verified_exact_matches(
                    client, file_bytes, combined_raw
                )
    except HTTPException:
        raise
    except httpx.HTTPStatusError as exc:
        raise HTTPException(status_code=502, detail=f"SerpApi error: {exc.response.text[:200]}")
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Failed to query SerpApi: {str(exc)}")
    finally:
        del file_bytes

    matches: List[Dict[str, Any]] = []
    for idx, item in enumerate(combined_raw[:20], start=1):
        matches.append({
            "position": idx,
            "title": item.get("title") or item.get("source") or "Matching webpage",
            "source": item.get("source") or "",
            "link": item["link"],
            "thumbnail": item.get("thumbnail") or "",
        })

    # 5. Cache exact matches by image hash so re-opening doesn't consume another search
    if cached is not None:
        cached.document_type = document_type
        cached.matches = matches
        cached.created_at = datetime.utcnow()
    else:
        cache_row = OnlineCheckCache(
            image_hash=image_hash,
            document_type=document_type,
            matches=matches,
        )
        db.add(cache_row)
    db.commit()

    return {
        "image_hash": image_hash,
        "cached": False,
        "requires_public_url": False,
        "matches": matches,
    }
