"""Pydantic v2 request/response schemas for the Storm Estimator API."""

from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------

class HealthResponse(BaseModel):
    status: str = "ok"
    version: str
    model_loaded: bool
    timestamp: str


# ---------------------------------------------------------------------------
# Samples
# ---------------------------------------------------------------------------

class SampleInfo(BaseModel):
    sample_id: str
    storm_id: str
    relative_time: int
    wind_speed: Optional[float] = None
    has_label: bool
    intensity_band: Optional[str] = None


class SampleListResponse(BaseModel):
    samples: list[SampleInfo]
    total: int
    page: int
    page_size: int
    filters_applied: dict = Field(default_factory=dict)


# ---------------------------------------------------------------------------
# Model
# ---------------------------------------------------------------------------

class ActiveModelResponse(BaseModel):
    model_name: str
    architecture: str
    checkpoint_path: str
    config_summary: dict
    loaded_at: str
    target_unit: str = "knots"


# ---------------------------------------------------------------------------
# Predictions
# ---------------------------------------------------------------------------

class PredictionRequest(BaseModel):
    sample_ids: list[str] = Field(max_length=50)


class PredictionResult(BaseModel):
    sample_id: str
    predicted_wind_speed: float
    predicted_band: str
    target_unit: str = "knots"
    model_version: str
    disclaimer: str = "Research estimate — not an official forecast"


class PredictionResponse(BaseModel):
    predictions: list[PredictionResult]
    model_version: str
    timestamp: str


# ---------------------------------------------------------------------------
# Storm timeline
# ---------------------------------------------------------------------------

class StormTimelinePoint(BaseModel):
    relative_time: int
    predicted_wind_speed: Optional[float] = None
    actual_wind_speed: Optional[float] = None
    sample_id: str


class StormTimelineResponse(BaseModel):
    storm_id: str
    points: list[StormTimelinePoint]
    model_version: str
    target_unit: str = "knots"


# ---------------------------------------------------------------------------
# Storms list
# ---------------------------------------------------------------------------

class StormListItem(BaseModel):
    storm_id: str
    sample_count: int
    has_labels: bool


class StormListResponse(BaseModel):
    storms: list[StormListItem]
    total: int


# ---------------------------------------------------------------------------
# Training runs
# ---------------------------------------------------------------------------

class RunSummary(BaseModel):
    run_id: str
    experiment_name: str
    metrics: dict
    config: dict
    created_at: str
    epoch: int
    dataset_info: dict = Field(default_factory=dict)


class RunSummaryResponse(BaseModel):
    run: RunSummary


# ---------------------------------------------------------------------------
# Upload prediction
# ---------------------------------------------------------------------------

class ImageInfo(BaseModel):
    width: int
    height: int
    mode: str


class AnalysisDetail(BaseModel):
    """Detailed explanation of the prediction."""
    category_name: str
    category_description: str
    wind_effects: str
    confidence: str
    inference_device: str
    gpu_name: str
    gpu_vram_mib: float
    inference_time_ms: float
    tta_passes: int
    input_preprocessing: str


class UploadPredictionResponse(BaseModel):
    predicted_wind_speed: float
    predicted_band: str
    analysis: AnalysisDetail
    model_version: str
    disclaimer: str = "Research estimate — not an official forecast"
    image_info: ImageInfo


# ---------------------------------------------------------------------------
# Errors
# ---------------------------------------------------------------------------

class ErrorResponse(BaseModel):
    detail: str
    error_code: str

