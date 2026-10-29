"""Tests for data schema and manifest validation."""

from __future__ import annotations

import pytest
from storm_estimator.data.schema import (
    IntensityBand,
    ManifestRecord,
    classify_intensity,
    get_default_bands,
)


class TestIntensityBands:
    def test_default_bands_cover_full_range(self) -> None:
        bands = get_default_bands()
        assert len(bands) == 5
        assert bands[0].name == "TD"
        assert bands[-1].name == "Cat3+"

    def test_classify_td(self) -> None:
        assert classify_intensity(20) == "TD"

    def test_classify_ts(self) -> None:
        assert classify_intensity(50) == "TS"

    def test_classify_cat1(self) -> None:
        assert classify_intensity(70) == "Cat1"

    def test_classify_cat2(self) -> None:
        assert classify_intensity(90) == "Cat2"

    def test_classify_cat3_plus(self) -> None:
        assert classify_intensity(130) == "Cat3+"

    def test_classify_boundary_td_ts(self) -> None:
        assert classify_intensity(33) == "TD"
        assert classify_intensity(34) == "TS"

    def test_classify_zero(self) -> None:
        assert classify_intensity(0) == "TD"


class TestManifestRecord:
    def test_valid_record(self) -> None:
        record = ManifestRecord(
            sample_id="img_001",
            image_id="img_001",
            storm_id="storm_1",
            relative_time=0,
            wind_speed=65.0,
            image_path="images/img_001.jpg",
        )
        assert record.target_unit == "knots"
        assert record.is_labeled is True

    def test_unlabeled_record(self) -> None:
        record = ManifestRecord(
            sample_id="img_002",
            image_id="img_002",
            storm_id="storm_1",
            relative_time=3,
            wind_speed=None,
            image_path="images/img_002.jpg",
            is_labeled=False,
        )
        assert record.wind_speed is None
        assert record.is_labeled is False

    def test_negative_wind_speed_rejected(self) -> None:
        with pytest.raises(ValueError, match="wind_speed must be >= 0"):
            ManifestRecord(
                sample_id="bad",
                image_id="bad",
                storm_id="storm_1",
                relative_time=0,
                wind_speed=-5.0,
                image_path="images/bad.jpg",
            )

    def test_invalid_split_rejected(self) -> None:
        with pytest.raises(ValueError, match="split must be one of"):
            ManifestRecord(
                sample_id="bad",
                image_id="bad",
                storm_id="storm_1",
                relative_time=0,
                image_path="images/bad.jpg",
                split="invalid",
            )

    def test_valid_splits_accepted(self) -> None:
        for split in [None, "train", "val", "test"]:
            record = ManifestRecord(
                sample_id="ok",
                image_id="ok",
                storm_id="storm_1",
                relative_time=0,
                image_path="images/ok.jpg",
                split=split,
            )
            assert record.split == split

