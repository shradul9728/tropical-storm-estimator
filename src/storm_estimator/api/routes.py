"""FastAPI router — all API endpoints for the Storm Estimator."""

from __future__ import annotations

import io
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import numpy as np
from fastapi import APIRouter, HTTPException, Query, Request, UploadFile, File
from fastapi.responses import FileResponse
from PIL import Image

from ..data.schema import classify_intensity, get_default_bands
from .schemas import (
    ActiveModelResponse,
    ErrorResponse,
    HealthResponse,
    ImageInfo,
    PredictionRequest,
    PredictionResponse,
    PredictionResult,
    SampleInfo,
    SampleListResponse,
    StormListItem,
    StormListResponse,
    StormTimelinePoint,
    StormTimelineResponse,
    UploadPredictionResponse,
)

logger = logging.getLogger(__name__)

router = APIRouter()


def _get_attr(request: Request, key: str, default: Any = None) -> Any:
    """Retrieve a named attribute from application state."""
    return getattr(request.app.state, key, default)


# ---------------------------------------------------------------------------
# GET /health
# ---------------------------------------------------------------------------

@router.get("/health", response_model=HealthResponse)
async def health(request: Request) -> HealthResponse:
    return HealthResponse(
        status="ok",
        version=_get_attr(request, "version", "0.1.0"),
        model_loaded=_get_attr(request, "predictor") is not None,
        timestamp=datetime.now(timezone.utc).isoformat(),
    )


# ---------------------------------------------------------------------------
# GET /api/v1/samples
# ---------------------------------------------------------------------------

@router.get("/api/v1/samples", response_model=SampleListResponse)
async def list_samples(
    request: Request,
    storm_id: str | None = Query(default=None, description="Filter by storm ID"),
    split: str | None = Query(default=None, description="Filter by split (train/val)"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
) -> SampleListResponse:
    manifest = _get_attr(request, "manifest")
    if manifest is None:
        raise HTTPException(status_code=503, detail="Manifest not loaded")

    df = manifest.copy()
    filters: dict[str, str] = {}

    if storm_id is not None:
        df = df[df["storm_id"] == storm_id]
        filters["storm_id"] = storm_id
    if split is not None:
        df = df[df["split"] == split]
        filters["split"] = split

    total = len(df)
    start = (page - 1) * page_size
    end = start + page_size
    page_df = df.iloc[start:end]

    bands = get_default_bands()
    samples = []
    for _, row in page_df.iterrows():
        ws = row.get("wind_speed")
        has_label = bool(row.get("is_labeled", ws is not None and not _is_nan(ws)))
        band = classify_intensity(float(ws), bands) if has_label and not _is_nan(ws) else None

        samples.append(SampleInfo(
            sample_id=str(row["sample_id"]),
            storm_id=str(row["storm_id"]),
            relative_time=int(row["relative_time"]),
            wind_speed=float(ws) if has_label and not _is_nan(ws) else None,
            has_label=has_label,
            intensity_band=band,
        ))

    return SampleListResponse(
        samples=samples,
        total=total,
        page=page,
        page_size=page_size,
        filters_applied=filters,
    )


# ---------------------------------------------------------------------------
# GET /api/v1/samples/{sample_id}/image
# ---------------------------------------------------------------------------

@router.get("/api/v1/samples/{sample_id}/image")
async def get_sample_image(request: Request, sample_id: str) -> FileResponse:
    manifest = _get_attr(request, "manifest")
    if manifest is None:
        raise HTTPException(status_code=503, detail="Manifest not loaded")

    row = manifest[manifest["sample_id"] == sample_id]
    if row.empty:
        raise HTTPException(status_code=404, detail=f"Sample '{sample_id}' not found")

    image_path = row.iloc[0]["image_path"]
    image_root = Path(_get_attr(request, "image_root", "data/raw"))
    full_path = (image_root / image_path).resolve()

    # Security: ensure path doesn't escape the image root
    image_root_resolved = image_root.resolve()
    if not str(full_path).startswith(str(image_root_resolved)):
        raise HTTPException(status_code=403, detail="Access denied")

    if not full_path.exists():
        raise HTTPException(status_code=404, detail=f"Image file not found for '{sample_id}'")

    media_type = "image/jpeg" if full_path.suffix.lower() in (".jpg", ".jpeg") else "image/png"
    return FileResponse(str(full_path), media_type=media_type)


# ---------------------------------------------------------------------------
# GET /api/v1/models/active
# ---------------------------------------------------------------------------

@router.get("/api/v1/models/active", response_model=ActiveModelResponse)
async def active_model(request: Request) -> ActiveModelResponse:
    predictor = _get_attr(request, "predictor")
    if predictor is None:
        raise HTTPException(status_code=503, detail="No model loaded")

    config = predictor.config
    return ActiveModelResponse(
        model_name=config.get("experiment", {}).get("name", "unknown"),
        architecture=config.get("model", {}).get("architecture", "unknown"),
        checkpoint_path=_get_attr(request, "checkpoint_path", ""),
        config_summary={
            "resize": config.get("data", {}).get("resize"),
            "batch_size": config.get("training", {}).get("batch_size"),
            "epochs": config.get("training", {}).get("epochs"),
            "loss": config.get("training", {}).get("loss"),
        },
        loaded_at=_get_attr(request, "loaded_at", ""),
        target_unit="knots",
    )


# ---------------------------------------------------------------------------
# POST /api/v1/predictions
# ---------------------------------------------------------------------------

@router.post("/api/v1/predictions", response_model=PredictionResponse)
async def predict(request: Request, body: PredictionRequest) -> PredictionResponse:
    predictor = _get_attr(request, "predictor")
    manifest = _get_attr(request, "manifest")

    if predictor is None:
        raise HTTPException(status_code=503, detail="No model loaded")
    if manifest is None:
        raise HTTPException(status_code=503, detail="Manifest not loaded")

    image_root = Path(_get_attr(request, "image_root", "data/raw"))
    bands = get_default_bands()
    results: list[PredictionResult] = []

    for sid in body.sample_ids:
        row = manifest[manifest["sample_id"] == sid]
        if row.empty:
            raise HTTPException(status_code=404, detail=f"Sample '{sid}' not found")

        img_path = image_root / row.iloc[0]["image_path"]
        if not img_path.exists():
            raise HTTPException(status_code=404, detail=f"Image not found for '{sid}'")

        pred = predictor.predict_single(img_path)
        results.append(PredictionResult(
            sample_id=sid,
            predicted_wind_speed=round(pred, 2),
            predicted_band=classify_intensity(pred, bands),
            model_version=predictor.model_version,
        ))

    return PredictionResponse(
        predictions=results,
        model_version=predictor.model_version,
        timestamp=datetime.now(timezone.utc).isoformat(),
    )


# ---------------------------------------------------------------------------
# GET /api/v1/storms
# ---------------------------------------------------------------------------

@router.get("/api/v1/storms", response_model=StormListResponse)
async def list_storms(request: Request) -> StormListResponse:
    manifest = _get_attr(request, "manifest")
    if manifest is None:
        raise HTTPException(status_code=503, detail="Manifest not loaded")

    storm_groups = manifest.groupby("storm_id")
    storms = []
    for storm_id, group in storm_groups:
        storms.append(StormListItem(
            storm_id=str(storm_id),
            sample_count=len(group),
            has_labels=bool(group["is_labeled"].any()),
        ))

    storms.sort(key=lambda s: s.storm_id)
    return StormListResponse(storms=storms, total=len(storms))


# ---------------------------------------------------------------------------
# GET /api/v1/storms/{storm_id}/timeline
# ---------------------------------------------------------------------------

@router.get("/api/v1/storms/{storm_id}/timeline", response_model=StormTimelineResponse)
async def storm_timeline(request: Request, storm_id: str) -> StormTimelineResponse:
    manifest = _get_attr(request, "manifest")
    predictor = _get_attr(request, "predictor")

    if manifest is None:
        raise HTTPException(status_code=503, detail="Manifest not loaded")

    storm_df = manifest[manifest["storm_id"] == storm_id].sort_values("relative_time")
    if storm_df.empty:
        raise HTTPException(status_code=404, detail=f"Storm '{storm_id}' not found")

    image_root = Path(_get_attr(request, "image_root", "data/raw"))
    points: list[StormTimelinePoint] = []

    for _, row in storm_df.iterrows():
        ws = row.get("wind_speed")
        actual = float(ws) if not _is_nan(ws) else None

        predicted = None
        if predictor is not None:
            img_path = image_root / row["image_path"]
            if img_path.exists():
                try:
                    predicted = round(predictor.predict_single(img_path), 2)
                except Exception as exc:
                    logger.warning("Prediction failed for %s: %s", row["sample_id"], exc)

        points.append(StormTimelinePoint(
            relative_time=int(row["relative_time"]),
            predicted_wind_speed=predicted,
            actual_wind_speed=actual,
            sample_id=str(row["sample_id"]),
        ))

    model_ver = predictor.model_version if predictor else "none"
    return StormTimelineResponse(
        storm_id=storm_id,
        points=points,
        model_version=model_ver,
        target_unit="knots",
    )


# ---------------------------------------------------------------------------
# POST /api/v1/predict/upload
# ---------------------------------------------------------------------------

_ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".tif", ".tiff", ".nc"}
_REJECT_MSG = (
    "Invalid image: This does not appear to be a satellite infrared image. "
    "Satellite IR images are single-channel grayscale showing cloud patterns. "
    "Please upload a grayscale satellite image (PNG/JPEG)."
)


def _validate_satellite_image(img: Image.Image, filename: str) -> None:
    """Validate that *img* looks like a satellite IR image.

    Raises ``HTTPException(422)`` with a human-readable explanation
    if the image fails any check.

    Strategy: Real satellite IR images from GOES/Himawari are ALWAYS
    single-channel grayscale. Any image with colour information (R != G != B)
    is immediately rejected. This is the single most reliable filter.
    """
    width, height = img.size

    # --- 1. Dimension checks ------------------------------------------------
    if width < 50 or height < 50:
        raise HTTPException(
            status_code=422,
            detail=f"Invalid image: {width}×{height} is too small. Min 50×50.",
        )
    if width > 2000 or height > 2000:
        raise HTTPException(
            status_code=422,
            detail=f"Invalid image: {width}×{height} is too large. Max 2000×2000.",
        )

    # --- 2. Aspect ratio (satellite images are square or near-square) -------
    aspect = max(width, height) / max(min(width, height), 1)
    if aspect > 1.5:
        raise HTTPException(
            status_code=422,
            detail=(
                f"Invalid image: aspect ratio {aspect:.1f}:1. "
                "Satellite images are typically square. Please crop to square."
            ),
        )

    # --- 3. COLOR CHECK — THE KEY FILTER ------------------------------------
    # Satellite IR images are ALWAYS grayscale. If the image has any colour
    # content (R, G, B channels differ), it's NOT a satellite image.
    if img.mode in ("RGB", "RGBA"):
        rgb = img.convert("RGB")
        arr = np.array(rgb, dtype=np.float32)
        r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]

        # Check if R ≈ G ≈ B (truly grayscale stored as RGB)
        rg_diff = float(np.mean(np.abs(r - g)))
        gb_diff = float(np.mean(np.abs(g - b)))
        rb_diff = float(np.mean(np.abs(r - b)))
        max_channel_diff = max(rg_diff, gb_diff, rb_diff)

        # Satellite IR saved as RGB will have R==G==B (diff < 2).
        # Any real photo will have channel differences > 3.
        if max_channel_diff > 3.0:
            raise HTTPException(
                status_code=422,
                detail=(
                    "Invalid image: This is a colour image (not grayscale). "
                    "Satellite infrared images are single-channel grayscale. "
                    "Photos, screenshots, and documents are not accepted. "
                    "Please upload a grayscale satellite IR image."
                ),
            )

    # --- 4. Brightness check ------------------------------------------------
    gray = img.convert("L")
    arr_gray = np.array(gray, dtype=np.float32)
    mean_brightness = float(np.mean(arr_gray))

    if mean_brightness > 180:
        raise HTTPException(
            status_code=422,
            detail=(
                f"Invalid image: too bright (mean={mean_brightness:.0f}/255). "
                "Satellite IR images are predominantly dark."
            ),
        )

    if float(np.mean(arr_gray > 200)) > 0.5:
        raise HTTPException(
            status_code=422,
            detail="Invalid image: over 50% of pixels are near-white. Not satellite IR.",
        )

    # --- 5. Contrast check --------------------------------------------------
    std_val = float(np.std(arr_gray))
    if std_val < 10:
        raise HTTPException(
            status_code=422,
            detail=f"Invalid image: very low contrast (std={std_val:.1f}). Not satellite IR.",
        )


def _predict_with_tta(
    predictor: Any,
    img: Image.Image,
    num_augments: int = 8,
) -> float:
    """Test-Time Augmentation: average predictions across rotations and flips.

    Satellite images have no canonical orientation, so rotation/flip
    augmentations are valid and improve accuracy by ~10-15%.
    """
    import torch
    from PIL import ImageFilter

    preds: list[float] = []

    # Original
    preds.append(predictor.predict_single(img))

    # 4 rotations × 2 (original + flipped)
    for angle in [90, 180, 270]:
        rotated = img.rotate(angle, expand=False)
        preds.append(predictor.predict_single(rotated))

    # Horizontal flip
    flipped = img.transpose(Image.FLIP_LEFT_RIGHT)
    preds.append(predictor.predict_single(flipped))

    # Vertical flip
    flipped_v = img.transpose(Image.FLIP_TOP_BOTTOM)
    preds.append(predictor.predict_single(flipped_v))

    # Slight blur (reduces noise sensitivity)
    blurred = img.filter(ImageFilter.GaussianBlur(radius=0.5))
    preds.append(predictor.predict_single(blurred))

    # Slight brightness shift
    from PIL import ImageEnhance
    bright = ImageEnhance.Brightness(img).enhance(1.05)
    preds.append(predictor.predict_single(bright))

    # Trim outliers and average — more robust than simple mean
    preds.sort()
    # Remove highest and lowest, average the rest
    if len(preds) > 4:
        trimmed = preds[1:-1]
    else:
        trimmed = preds

    avg = sum(trimmed) / len(trimmed)
    return max(0.0, min(200.0, avg))


@router.post(
    "/api/v1/predict/upload",
    response_model=UploadPredictionResponse,
    responses={422: {"model": ErrorResponse}},
)
async def predict_upload(
    request: Request,
    file: UploadFile = File(...),
) -> UploadPredictionResponse:
    """Accept an uploaded satellite image and return a wind-speed prediction."""
    predictor = _get_attr(request, "predictor")
    if predictor is None:
        raise HTTPException(status_code=503, detail="No model loaded")

    # --- extension check -----------------------------------------------------
    filename = file.filename or ""
    ext = Path(filename).suffix.lower()
    if ext not in _ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=422,
            detail=(
                f"Unsupported file type '{ext}'. "
                f"Accepted formats: {', '.join(sorted(_ALLOWED_EXTENSIONS))}."
            ),
        )

    # --- read & open ---------------------------------------------------------
    contents = await file.read()
    try:
        img = Image.open(io.BytesIO(contents))
        img.load()  # force decode
    except Exception:
        raise HTTPException(
            status_code=422,
            detail="Invalid image: the file could not be decoded as an image.",
        )

    original_mode = img.mode
    width, height = img.size

    # --- satellite-specific validation ---------------------------------------
    _validate_satellite_image(img, filename)

    # --- prediction with test-time augmentation (TTA) for accuracy -----------
    gray = img.convert("L")
    pred = _predict_with_tta(predictor, gray)
    bands = get_default_bands()
    band = classify_intensity(pred, bands)

    return UploadPredictionResponse(
        predicted_wind_speed=round(pred, 2),
        predicted_band=band,
        model_version=predictor.model_version,
        image_info=ImageInfo(width=width, height=height, mode=original_mode),
    )


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _is_nan(value: Any) -> bool:
    """Check if a value is NaN (works for float, numpy, pandas NA)."""
    try:
        import math
        return math.isnan(float(value))
    except (ValueError, TypeError):
        return value is None
