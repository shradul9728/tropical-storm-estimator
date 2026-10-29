"""Shared test fixtures for the storm estimator test suite."""

from __future__ import annotations

import json
import tempfile
from pathlib import Path

import numpy as np
import pandas as pd
import pytest
import torch
from PIL import Image


@pytest.fixture
def tmp_dir(tmp_path: Path) -> Path:
    """A temporary directory for test artifacts."""
    return tmp_path


@pytest.fixture
def sample_manifest_df() -> pd.DataFrame:
    """A small manifest DataFrame for unit tests."""
    records = []
    for storm in ["storm_A", "storm_B", "storm_C"]:
        for i in range(5):
            sample_id = f"{storm}_img_{i}"
            records.append({
                "sample_id": sample_id,
                "image_id": sample_id,
                "storm_id": storm,
                "relative_time": i * 3,
                "wind_speed": float(np.random.randint(15, 120)),
                "target_unit": "knots",
                "split": None,
                "image_path": f"images/{sample_id}.jpg",
                "image_width": 366,
                "image_height": 366,
                "image_channels": 1,
                "source_fingerprint": "test_fingerprint",
                "is_labeled": True,
                "sequence_position_in_storm": i,
            })
    return pd.DataFrame(records)


@pytest.fixture
def sample_split_dict(sample_manifest_df: pd.DataFrame) -> dict:
    """A pre-built split for the sample manifest."""
    storm_a = sample_manifest_df[sample_manifest_df["storm_id"] == "storm_A"]["sample_id"].tolist()
    storm_b = sample_manifest_df[sample_manifest_df["storm_id"] == "storm_B"]["sample_id"].tolist()
    storm_c = sample_manifest_df[sample_manifest_df["storm_id"] == "storm_C"]["sample_id"].tolist()
    return {
        "train_ids": storm_a + storm_b,
        "val_ids": storm_c,
        "metadata": {"seed": 42, "val_fraction": 0.33},
    }


@pytest.fixture
def fake_image_dir(tmp_path: Path) -> Path:
    """Create a directory with small fake grayscale images."""
    img_dir = tmp_path / "images"
    img_dir.mkdir()
    for storm in ["storm_A", "storm_B", "storm_C"]:
        for i in range(5):
            img = Image.fromarray(
                np.random.randint(0, 255, (366, 366), dtype=np.uint8), mode="L"
            )
            img.save(img_dir / f"{storm}_img_{i}.jpg")
    return img_dir


@pytest.fixture
def baseline_config() -> dict:
    """Minimal baseline config for tests."""
    return {
        "experiment": {"name": "test_baseline", "seed": 42},
        "data": {
            "resize": [224, 224],
            "normalize": "imagenet",
            "channels": 3,
            "augmentation": "none",
        },
        "model": {
            "architecture": "resnet18",
            "pretrained": False,  # No download in tests
            "num_outputs": 1,
            "freeze_encoder": False,
        },
        "training": {
            "batch_size": 2,
            "learning_rate": 0.001,
            "weight_decay": 0.0001,
            "optimizer": "adam",
            "scheduler": "cosine",
            "epochs": 2,
            "early_stopping_patience": 5,
            "loss": "mse",
            "num_workers": 0,
            "precision": "fp32",
        },
        "checkpointing": {
            "save_dir": "",  # set per test
            "save_best": True,
            "save_last": True,
            "metric": "val_rmse",
            "mode": "min",
        },
    }

