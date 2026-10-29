"""FastAPI router — all API endpoints for the Storm Estimator."""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from fastapi import APIRouter, HTTPException, Query, Request
from fastapi.responses import FileResponse

from ..data.schema import classify_intensity, get_default_bands
from .schemas import (
    ActiveModelResponse,
    ErrorResponse,
    HealthResponse,
    PredictionRequest,
    PredictionResponse,
    PredictionResult,
    SampleInfo,
    SampleListResponse,
    StormListItem,
    StormListResponse,
    StormTimelinePoint,
    StormTimelineResponse,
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
# Helpers
# ---------------------------------------------------------------------------

def _is_nan(value: Any) -> bool:
    """Check if a value is NaN (works for float, numpy, pandas NA)."""
    try:
        import math
        return math.isnan(float(value))
    except (ValueError, TypeError):
        return value is None
