"""Storm-grouped train / val splitting with leakage prevention."""

from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

import pandas as pd
from sklearn.model_selection import GroupShuffleSplit

logger = logging.getLogger(__name__)


def create_storm_grouped_split(
    manifest_df: pd.DataFrame,
    val_fraction: float = 0.2,
    seed: int = 42,
) -> dict[str, Any]:
    """Create a single train/val split grouped by ``storm_id``.

    No storm appears in both the train and validation sets.

    Returns
    -------
    dict
        Keys: ``train_ids``, ``val_ids``, ``metadata``.
    """
    if "storm_id" not in manifest_df.columns:
        raise ValueError("manifest_df must contain a 'storm_id' column")
    if "sample_id" not in manifest_df.columns:
        raise ValueError("manifest_df must contain a 'sample_id' column")

    labeled = manifest_df[manifest_df.get("is_labeled", True) != False].copy()

    gss = GroupShuffleSplit(n_splits=1, test_size=val_fraction, random_state=seed)
    groups = labeled["storm_id"].values

    train_idx, val_idx = next(gss.split(labeled, groups=groups))

    train_ids = labeled.iloc[train_idx]["sample_id"].tolist()
    val_ids = labeled.iloc[val_idx]["sample_id"].tolist()

    metadata = {
        "seed": seed,
        "val_fraction": val_fraction,
        "num_train": len(train_ids),
        "num_val": len(val_ids),
        "num_train_storms": int(labeled.iloc[train_idx]["storm_id"].nunique()),
        "num_val_storms": int(labeled.iloc[val_idx]["storm_id"].nunique()),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    return {
        "train_ids": train_ids,
        "val_ids": val_ids,
        "metadata": metadata,
    }


def verify_no_leakage(
    manifest_df: pd.DataFrame,
    split_dict: dict[str, Any],
) -> None:
    """Assert that no ``storm_id`` appears in both train and val splits.

    Raises
    ------
    ValueError
        If any storms leak across splits.
    """
    train_ids = set(split_dict["train_ids"])
    val_ids = set(split_dict["val_ids"])

    train_storms = set(
        manifest_df[manifest_df["sample_id"].isin(train_ids)]["storm_id"]
    )
    val_storms = set(
        manifest_df[manifest_df["sample_id"].isin(val_ids)]["storm_id"]
    )

    overlap = train_storms & val_storms
    if overlap:
        raise ValueError(
            f"LEAKAGE DETECTED: {len(overlap)} storm(s) appear in both "
            f"train and val splits: {sorted(overlap)[:10]}..."
        )
    logger.info(
        "Leakage check passed: %d train storms, %d val storms, 0 overlap",
        len(train_storms),
        len(val_storms),
    )


def save_split(
    split_dict: dict[str, Any],
    path: str | Path,
    metadata: Optional[dict[str, Any]] = None,
) -> Path:
    """Save a split definition to JSON.

    Parameters
    ----------
    split_dict : dict
        Must contain ``train_ids`` and ``val_ids``.
    path : str | Path
        Output file path.
    metadata : dict, optional
        Extra metadata merged into the saved JSON.
    """
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)

    to_save = {
        "train_ids": split_dict["train_ids"],
        "val_ids": split_dict["val_ids"],
        "metadata": {**split_dict.get("metadata", {}), **(metadata or {})},
    }

    with open(path, "w") as fh:
        json.dump(to_save, fh, indent=2)

    logger.info("Split saved to %s (%d train, %d val)", path, len(to_save["train_ids"]), len(to_save["val_ids"]))
    return path


def load_split(path: str | Path) -> dict[str, Any]:
    """Load a split JSON and validate its structure."""
    path = Path(path)
    with open(path) as fh:
        data = json.load(fh)

    if "train_ids" not in data or "val_ids" not in data:
        raise ValueError(f"Split file {path} missing 'train_ids' or 'val_ids'")

    logger.info("Loaded split from %s: %d train, %d val", path, len(data["train_ids"]), len(data["val_ids"]))
    return data


def apply_split(
    manifest_df: pd.DataFrame,
    split_dict: dict[str, Any],
) -> pd.DataFrame:
    """Add or overwrite a ``split`` column in the manifest DataFrame."""
    df = manifest_df.copy()
    train_ids = set(split_dict["train_ids"])
    val_ids = set(split_dict["val_ids"])

    df["split"] = "unassigned"
    df.loc[df["sample_id"].isin(train_ids), "split"] = "train"
    df.loc[df["sample_id"].isin(val_ids), "split"] = "val"

    return df

