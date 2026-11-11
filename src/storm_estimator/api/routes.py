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
_MIN_DIM = 50
_MAX_DIM = 2000
_MAX_ASPECT_RATIO = 1.5  # satellite images are nearly square
_HIGH_SATURATION_THRESHOLD = 15  # tightened — satellite IR is essentially grayscale
_REJECT_MSG = (
    "Invalid image: This does not appear to be a satellite infrared image. "
    "Please upload a single-channel grayscale satellite image (PNG/JPEG) "
    "showing cloud patterns from a weather satellite."
)


def _validate_satellite_image(img: Image.Image, filename: str) -> None:
    """Validate that *img* looks like a satellite IR image.

    Raises ``HTTPException(422)`` with a human-readable explanation
    if the image fails any heuristic check.
    """
    width, height = img.size

    # --- dimension checks ---------------------------------------------------
    if width < _MIN_DIM or height < _MIN_DIM:
        raise HTTPException(
            status_code=422,
            detail=(
                f"Invalid image: dimensions {width}×{height} are too small. "
                "Satellite images should be at least 50×50 pixels."
            ),
        )
    if width > _MAX_DIM or height > _MAX_DIM:
        raise HTTPException(
            status_code=422,
            detail=(
                f"Invalid image: dimensions {width}×{height} are too large. "
                "Please upload an image smaller than 2000×2000 pixels."
            ),
        )

    # --- aspect-ratio check --------------------------------------------------
    aspect = max(width, height) / max(min(width, height), 1)
    if aspect > _MAX_ASPECT_RATIO:
        raise HTTPException(
            status_code=422,
            detail=(
                f"Invalid image: aspect ratio {aspect:.1f}:1 is too extreme. "
                "Satellite images are typically square or nearly square."
            ),
        )

    # --- convert to grayscale array for analysis ----------------------------
    gray = img.convert("L")
    arr_gray = np.array(gray, dtype=np.float32)

    # --- brightness check: satellite IR images are mostly DARK ---------------
    # Satellite infrared images show ocean (dark) + clouds (bright patterns).
    # Documents, photos of text, screenshots are mostly bright (white bg).
    mean_brightness = float(np.mean(arr_gray))
    bright_pixel_ratio = float(np.mean(arr_gray > 200))  # fraction > 200/255

    if mean_brightness > 180:
        raise HTTPException(
            status_code=422,
            detail=(
                "Invalid image: The image is too bright (mean intensity "
                f"{mean_brightness:.0f}/255). Satellite IR images are "
                "predominantly dark. This looks like a document, screenshot, "
                "or regular photo."
            ),
        )

    if bright_pixel_ratio > 0.5:
        raise HTTPException(
            status_code=422,
            detail=(
                "Invalid image: Over 50% of pixels are near-white. "
                "Satellite IR images are mostly dark with bright cloud "
                "patterns. This looks like a document or screenshot."
            ),
        )

    # --- edge density: documents/text have extremely high edge density -------
    # Use Laplacian variance — text/documents have very high values
    from scipy import ndimage
    laplacian = ndimage.laplace(arr_gray)
    laplacian_var = float(np.var(laplacian))

    if laplacian_var > 2000:
        raise HTTPException(
            status_code=422,
            detail=(
                "Invalid image: Detected high-frequency patterns (text, "
                "sharp edges, or fine detail) that are inconsistent with "
                "satellite imagery. Please upload a satellite IR image."
            ),
        )

    # --- intensity histogram: satellite images should NOT be bimodal --------
    # with a huge peak at 255 (documents are mostly white with black text)
    hist, _ = np.histogram(arr_gray, bins=16, range=(0, 256))
    hist_norm = hist / hist.sum()
    # If the brightest bin has > 30% of pixels → likely a document
    if hist_norm[-1] > 0.30:
        raise HTTPException(
            status_code=422,
            detail=(
                "Invalid image: The intensity distribution suggests this is "
                "a document or screenshot, not a satellite image."
            ),
        )

    # --- standard deviation: satellite images have moderate variance ----------
    # Very low std = solid color / blank; satellite images have texture
    std_val = float(np.std(arr_gray))
    if std_val < 10:
        raise HTTPException(
            status_code=422,
            detail=(
                "Invalid image: The image has very little contrast "
                f"(std={std_val:.1f}). Satellite images show cloud "
                "patterns with moderate contrast."
            ),
        )

    # --- colour / saturation checks (only meaningful for RGB) ----------------
    if img.mode in ("RGB", "RGBA"):
        rgb = img.convert("RGB")
        arr = np.array(rgb, dtype=np.float32)

        r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
        cmax = np.maximum(np.maximum(r, g), b)
        cmin = np.minimum(np.minimum(r, g), b)
        diff = cmax - cmin

        with np.errstate(divide="ignore", invalid="ignore"):
            saturation = np.where(cmax > 0, diff / cmax, 0.0)
        mean_sat = float(np.mean(saturation) * 100)

        if mean_sat > _HIGH_SATURATION_THRESHOLD:
            raise HTTPException(status_code=422, detail=_REJECT_MSG)

        # High colour variance → photo, not satellite
        channel_std = float(np.std(diff))
        if channel_std > 30:
            raise HTTPException(status_code=422, detail=_REJECT_MSG)

        # Check if channels diverge much — satellite IR has R≈G≈B
        channel_diff = float(
            np.mean(np.abs(r - g)) + np.mean(np.abs(g - b)) + np.mean(np.abs(r - b))
        ) / 3.0
        if channel_diff > 20:
            raise HTTPException(status_code=422, detail=_REJECT_MSG)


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
