"""Pydantic v2 data models for the storm intensity manifest and intensity bands."""

from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, Field, field_validator


# ---------------------------------------------------------------------------
# Intensity band definitions
# ---------------------------------------------------------------------------

class IntensityBand(BaseModel):
    """A named wind-speed intensity band (e.g. Tropical Depression, Category 1)."""

    name: str
    min_speed: int = Field(ge=0)
    max_speed: int = Field(ge=0)

    def contains(self, wind_speed: float) -> bool:
        return self.min_speed <= wind_speed <= self.max_speed


def get_default_bands() -> list[IntensityBand]:
    """Saffir-Simpson-adjacent intensity bands used throughout the project.

    TD  = Tropical Depression  (0–33 kt)
    TS  = Tropical Storm       (34–63 kt)
    Cat1 = Category 1          (64–82 kt)
    Cat2 = Category 2          (83–95 kt)
    Cat3+ = Category 3+        (96+ kt)
    """
    return [
        IntensityBand(name="TD", min_speed=0, max_speed=33),
        IntensityBand(name="TS", min_speed=34, max_speed=63),
        IntensityBand(name="Cat1", min_speed=64, max_speed=82),
        IntensityBand(name="Cat2", min_speed=83, max_speed=95),
        IntensityBand(name="Cat3+", min_speed=96, max_speed=999),
    ]


def classify_intensity(
    wind_speed: float,
    bands: list[IntensityBand] | None = None,
) -> str:
    """Return the intensity-band name for a given wind speed.

    Returns ``"Unknown"`` if the speed falls outside every band.
    """
    if bands is None:
        bands = get_default_bands()
    for band in bands:
        if band.contains(wind_speed):
            return band.name
    return "Unknown"


# ---------------------------------------------------------------------------
# Manifest record
# ---------------------------------------------------------------------------

class ManifestRecord(BaseModel):
    """One row of the sample manifest (CSV / DataFrame)."""

    sample_id: str = Field(description="Unique sample identifier (same as image_id)")
    image_id: str = Field(description="Image identifier from competition data")
    storm_id: str = Field(description="Storm/event identifier for group splitting")
    relative_time: int = Field(description="Temporal ordering within the storm")
    wind_speed: Optional[float] = Field(
        default=None,
        description="Max sustained wind speed in knots (None for unlabeled test)",
    )
    target_unit: str = Field(default="knots")
    split: Optional[str] = Field(
        default=None,
        description="Assigned split: train / val / test",
    )
    image_path: str = Field(description="Relative path to image file (e.g. images/abc123.jpg)")
    image_width: int = Field(default=366, ge=1)
    image_height: int = Field(default=366, ge=1)
    image_channels: int = Field(default=1, ge=1)
    source_fingerprint: Optional[str] = Field(
        default=None,
        description="MD5 fingerprint of the dataset for lineage tracking",
    )
    is_labeled: bool = Field(default=True)
    sequence_position_in_storm: Optional[int] = Field(
        default=None,
        ge=0,
        description="0-indexed position of this image within its storm sequence",
    )

    @field_validator("wind_speed")
    @classmethod
    def wind_speed_non_negative(cls, v: Optional[float]) -> Optional[float]:
        if v is not None and v < 0:
            raise ValueError(f"wind_speed must be >= 0, got {v}")
        return v

    @field_validator("split")
    @classmethod
    def valid_split(cls, v: Optional[str]) -> Optional[str]:
        allowed = {None, "train", "val", "test"}
        if v not in allowed:
            raise ValueError(f"split must be one of {allowed}, got '{v}'")
        return v


# ---------------------------------------------------------------------------
# Manifest summary
# ---------------------------------------------------------------------------

class ManifestSummary(BaseModel):
    """Aggregate statistics about the full manifest."""

    total_samples: int
    labeled_samples: int
    unlabeled_samples: int
    unique_storms: int
    split_counts: dict[str, int] = Field(default_factory=dict)
    wind_speed_stats: dict[str, float] = Field(
        default_factory=dict,
        description="min / max / mean / std of labelled wind speeds",
    )
    intensity_band_counts: dict[str, int] = Field(
        default_factory=dict,
        description="Sample counts per intensity band",
    )

