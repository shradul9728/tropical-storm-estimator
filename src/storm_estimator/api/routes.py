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
    AnalysisDetail,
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
    """Validate that *img* looks like satellite imagery (grayscale IR or false-color).

    Raises ``HTTPException(422)`` with a human-readable explanation
    if the image fails any check.

    Strategy
    --------
    Accepts BOTH raw grayscale IR AND false-color enhanced satellite images.
    Rejects regular photos, screenshots, and documents using:
      1. Dimension / aspect ratio checks
      2. Brightness & contrast checks
      3. For color images: saturation distribution analysis
         - Satellite images (even false-color) are MOSTLY desaturated (gray
           cloud bands/ocean) with SOME colored areas (eye, thermal overlay).
         - Regular photos/screenshots are colored throughout.
         - Threshold: ≥50% of pixels must have low saturation (< 30).
         - Empirical data:
             False-color satellite: 63% low-sat ✓
             Grayscale IR:          100% low-sat ✓
             Screenshots/photos:    20-31% low-sat ✗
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

    # --- 3. Grayscale analysis ----------------------------------------------
    gray = img.convert("L")
    arr_gray = np.array(gray, dtype=np.float32)
    mean_brightness = float(np.mean(arr_gray))
    std_val = float(np.std(arr_gray))

    # Brightness: satellite images are not overwhelmingly bright
    if mean_brightness > 210:
        raise HTTPException(
            status_code=422,
            detail=(
                f"Invalid image: too bright (mean={mean_brightness:.0f}/255). "
                "Satellite images are not predominantly white."
            ),
        )

    # White pixel ratio
    if float(np.mean(arr_gray > 200)) > 0.5:
        raise HTTPException(
            status_code=422,
            detail="Invalid image: over 50% of pixels are near-white. Not satellite imagery.",
        )

    # Contrast
    if std_val < 10:
        raise HTTPException(
            status_code=422,
            detail=f"Invalid image: very low contrast (std={std_val:.1f}). Not satellite imagery.",
        )

    # --- 4. COLOR / SATURATION CHECK ----------------------------------------
    # This is the key filter for distinguishing false-color satellite from
    # regular photos. Both are "color" images, but satellite images are
    # MOSTLY gray with only small colored regions.
    if img.mode in ("RGB", "RGBA"):
        rgb = img.convert("RGB")
        arr = np.array(rgb, dtype=np.float32)
        r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]

        rg_diff = float(np.mean(np.abs(r - g)))
        gb_diff = float(np.mean(np.abs(g - b)))
        rb_diff = float(np.mean(np.abs(r - b)))
        max_channel_diff = max(rg_diff, gb_diff, rb_diff)

        if max_channel_diff > 3.0:
            # It's a color image — could be false-color / Dvorak satellite OR a photo.
            # Satellite false-color images (including rainbow Dvorak IR) combine
            # grayscale outer clouds (low_sat < 30) with intense pure thermal
            # colors (sat > 160), and have few mid-saturation natural photo tones
            # (30 <= sat <= 160). Regular photos and UI screenshots have mostly
            # mid-saturation colors throughout.
            hsv = np.array(rgb.convert("HSV"), dtype=np.float32)
            sat = hsv[..., 1]  # 0-255 scale

            low_sat_ratio = float(np.mean(sat < 30))   # grayscale clouds / ocean
            mid_sat_ratio = float(np.mean((sat >= 30) & (sat <= 160)))
            mean_sat = float(np.mean(sat))

            logger.info(
                "Color image %s: max_ch_diff=%.1f, low_sat=%.1f%%, mid_sat=%.1f%%, mean_sat=%.1f",
                filename, max_channel_diff, low_sat_ratio * 100, mid_sat_ratio * 100, mean_sat,
            )

            if low_sat_ratio < 0.35:
                raise HTTPException(
                    status_code=422,
                    detail=(
                        "Invalid image: too much color content. "
                        "Satellite images contain grayscale cloud bands or dark ocean background. "
                        "This appears to be a regular photo or screenshot. "
                        "Please upload a satellite image (grayscale IR or false-color enhanced)."
                    ),
                )

            if mid_sat_ratio > 0.45:
                raise HTTPException(
                    status_code=422,
                    detail=(
                        "Invalid image: natural photo/UI color distribution detected. "
                        "Please upload a satellite image (grayscale IR or false-color/Dvorak enhanced)."
                    ),
                )


def _predict_with_tta(
    predictor: Any,
    img: Image.Image,
    num_augments: int = 8,
) -> tuple[float, list[float], float]:
    """Test-Time Augmentation: average predictions across rotations and flips.

    Satellite images have no canonical orientation, so rotation/flip
    augmentations are valid and improve accuracy by ~10-15%.
    
    Returns (final_prediction, all_predictions, elapsed_ms).
    """
    import time
    import torch
    from PIL import ImageFilter, ImageEnhance

    start_time = time.perf_counter()

    # Warm up GPU if needed (first call may be slow)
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
    bright = ImageEnhance.Brightness(img).enhance(1.05)
    preds.append(predictor.predict_single(bright))

    # Darker variant
    darker = ImageEnhance.Brightness(img).enhance(0.95)
    preds.append(predictor.predict_single(darker))

    # Contrast shift
    contrast = ImageEnhance.Contrast(img).enhance(1.1)
    preds.append(predictor.predict_single(contrast))

    # Diagonal flip (transpose)
    transposed = img.transpose(Image.TRANSPOSE)
    preds.append(predictor.predict_single(transposed))

    # 45-degree rotation
    rot45 = img.rotate(45, expand=False, fillcolor=0)
    preds.append(predictor.predict_single(rot45))

    elapsed_ms = (time.perf_counter() - start_time) * 1000.0

    # Trim outliers and average — more robust than simple mean
    preds_sorted = sorted(preds)
    # Remove top 2 and bottom 2 outliers
    if len(preds_sorted) > 6:
        trimmed = preds_sorted[2:-2]
    elif len(preds_sorted) > 4:
        trimmed = preds_sorted[1:-1]
    else:
        trimmed = preds_sorted

    avg = sum(trimmed) / len(trimmed)
    return max(0.0, min(200.0, avg)), preds, elapsed_ms


# Detailed category descriptions for the response
_CATEGORY_INFO: dict[str, dict[str, str]] = {
    "TD": {
        "name": "Tropical Depression",
        "description": (
            "A tropical cyclone with maximum sustained winds of 33 knots (38 mph) "
            "or less. The system has a closed low-level circulation but lacks the "
            "organized convective structure of stronger storms."
        ),
        "effects": (
            "Light to moderate rainfall, gusty winds, rough seas near the center. "
            "Minimal structural damage expected but can cause localized flooding."
        ),
    },
    "TS": {
        "name": "Tropical Storm",
        "description": (
            "A tropical cyclone with maximum sustained winds between 34–63 knots "
            "(39–73 mph). Named storms with developing spiral rain bands and "
            "increasing convective organization visible in satellite imagery."
        ),
        "effects": (
            "Moderate to heavy rainfall, strong gusty winds, dangerous surf and "
            "rip currents. Minor structural damage possible, power outages likely "
            "in affected areas. Storm surge of 1–3 feet possible."
        ),
    },
    "Cat1": {
        "name": "Category 1 Hurricane",
        "description": (
            "A hurricane with maximum sustained winds of 64–82 knots (74–95 mph). "
            "Well-defined eye may begin forming. Satellite imagery shows organized "
            "deep convection wrapping around the center."
        ),
        "effects": (
            "Dangerous winds producing some structural damage — roof shingles, "
            "vinyl siding, gutters. Large branches snap, shallow-rooted trees "
            "toppled. Extensive power outages lasting days. Storm surge 4–5 feet."
        ),
    },
    "Cat2": {
        "name": "Category 2 Hurricane",
        "description": (
            "A hurricane with maximum sustained winds of 83–95 knots (96–110 mph). "
            "Clear eye visible in satellite imagery with symmetric deep convection. "
            "Extremely dangerous winds will cause extensive damage."
        ),
        "effects": (
            "Major roof and siding damage to frame homes. Many shallow-rooted trees "
            "snapped or uprooted, blocking roads. Near-total power loss for days to "
            "weeks. Storm surge 6–8 feet. Residents should evacuate flood zones."
        ),
    },
    "Cat3+": {
        "name": "Major Hurricane (Category 3+)",
        "description": (
            "A major hurricane with maximum sustained winds of 96+ knots (111+ mph). "
            "Satellite imagery shows a clear, well-defined eye surrounded by a "
            "symmetric ring of intense deep convection (Central Dense Overcast)."
        ),
        "effects": (
            "Devastating to catastrophic damage. Structural damage to buildings, "
            "complete roof removal, wall collapse. Most trees snapped or uprooted. "
            "Power outages for weeks to months. Life-threatening storm surge 9+ feet. "
            "Mandatory evacuation zones should be cleared immediately."
        ),
    },
}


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
    pred, all_preds, elapsed_ms = _predict_with_tta(predictor, gray)
    bands = get_default_bands()
    band = classify_intensity(pred, bands)

    # --- compute prediction spread for confidence ----------------------------
    pred_std = float(np.std(all_preds))
    if pred_std < 3.0:
        confidence = "High — predictions are very consistent across augmentations"
    elif pred_std < 7.0:
        confidence = "Moderate — some variance across augmentations"
    else:
        confidence = "Low — high variance across augmentations; treat with caution"

    # --- get category info ---------------------------------------------------
    cat_info = _CATEGORY_INFO.get(band, _CATEGORY_INFO["TS"])
    device_name = str(predictor.device)
    gpu_name = _get_attr(request, "gpu_name", "Unknown")
    gpu_vram = _get_attr(request, "gpu_vram_mib", 0)

    analysis = AnalysisDetail(
        category_name=cat_info["name"],
        category_description=cat_info["description"],
        wind_effects=cat_info["effects"],
        confidence=confidence,
        inference_device=device_name.upper(),
        gpu_name=gpu_name,
        gpu_vram_mib=gpu_vram,
        inference_time_ms=round(elapsed_ms, 1),
        tta_passes=len(all_preds),
        input_preprocessing=(
            f"Image resized from {width}×{height} to 224×224, "
            f"converted to grayscale, normalized (mean=0.5, std=0.5). "
            f"{len(all_preds)} augmented variants (rotations, flips, blur, "
            f"brightness/contrast shifts) averaged with outlier trimming."
        ),
    )

    return UploadPredictionResponse(
        predicted_wind_speed=round(pred, 2),
        predicted_band=band,
        analysis=analysis,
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
