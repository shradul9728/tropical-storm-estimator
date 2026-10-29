"""PyTorch Dataset and DataLoader factory for storm intensity estimation."""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Any, Optional

import pandas as pd
import torch
from PIL import Image
from torch.utils.data import DataLoader, Dataset

from .transforms import get_train_transforms, get_val_transforms

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Dataset
# ---------------------------------------------------------------------------

class StormDataset(Dataset):
    """PyTorch Dataset that reads images referenced by a manifest DataFrame.

    Parameters
    ----------
    manifest_df : pd.DataFrame
        Must contain at least ``image_id`` and ``image_path`` columns.
        If *is_labeled* is ``True``, ``wind_speed`` is also required.
    image_root : str | Path
        Root directory that ``image_path`` values are relative to.
    transform : callable, optional
        Torchvision transform pipeline applied to each PIL image.
    is_labeled : bool
        When ``True``, ``__getitem__`` returns ``(tensor, wind_speed)``.
        When ``False``, returns ``(tensor, sample_id)``.
    """

    def __init__(
        self,
        manifest_df: pd.DataFrame,
        image_root: str | Path,
        transform: Any = None,
        is_labeled: bool = True,
    ) -> None:
        self.manifest = manifest_df.reset_index(drop=True)
        self.image_root = Path(image_root)
        self.transform = transform
        self.is_labeled = is_labeled

        if is_labeled and "wind_speed" not in self.manifest.columns:
            raise ValueError("Manifest must contain 'wind_speed' for labeled datasets")

    def __len__(self) -> int:
        return len(self.manifest)

    def __getitem__(self, idx: int) -> Optional[tuple]:
        row = self.manifest.iloc[idx]
        img_path = self.image_root / row["image_path"]

        try:
            image = Image.open(img_path).convert("L")  # single-channel grayscale
        except Exception as exc:
            logger.warning("Failed to load image %s: %s", img_path, exc)
            return None

        if self.transform is not None:
            image = self.transform(image)

        if self.is_labeled:
            label = torch.tensor(float(row["wind_speed"]), dtype=torch.float32)
            return image, label
        else:
            return image, str(row.get("sample_id", row.get("image_id", idx)))


# ---------------------------------------------------------------------------
# Collate function that filters None entries
# ---------------------------------------------------------------------------

def _collate_skip_none(batch: list) -> Optional[tuple]:
    """Custom collate that drops ``None`` items returned by the Dataset."""
    batch = [item for item in batch if item is not None]
    if len(batch) == 0:
        return None
    images, targets = zip(*batch)
    images = torch.stack(images)
    if isinstance(targets[0], torch.Tensor):
        targets = torch.stack(targets)
    else:
        targets = list(targets)
    return images, targets


# ---------------------------------------------------------------------------
# DataLoader factory
# ---------------------------------------------------------------------------

def create_dataloader(
    dataset: Dataset,
    batch_size: int = 32,
    shuffle: bool = False,
    num_workers: int = 0,
    drop_last: bool = False,
    pin_memory: bool = True,
) -> DataLoader:
    """Create a DataLoader with sensible defaults."""
    return DataLoader(
        dataset,
        batch_size=batch_size,
        shuffle=shuffle,
        num_workers=num_workers,
        drop_last=drop_last,
        pin_memory=pin_memory,
        collate_fn=_collate_skip_none,
    )


def create_dataloaders_from_config(
    config: dict[str, Any],
    manifest_path: str | Path,
    split_path: str | Path | None = None,
) -> dict[str, DataLoader]:
    """Create train / val DataLoaders from a config dict and manifest.

    Parameters
    ----------
    config : dict
        Full experiment config (baseline.yaml or temporal.yaml).
    manifest_path : str | Path
        Path to the manifest CSV.
    split_path : str | Path, optional
        Path to a split JSON.  If ``None``, uses the ``split`` column already
        present in the manifest.

    Returns
    -------
    dict with keys ``"train"`` and ``"val"``, each mapping to a DataLoader.
    """
    import json

    data_cfg = config.get("data", config)
    training_cfg = config.get("training", {})

    manifest = pd.read_csv(manifest_path)

    # Apply split from JSON if provided
    if split_path is not None:
        with open(split_path) as fh:
            split_dict = json.load(fh)
        train_ids = set(split_dict["train_ids"])
        val_ids = set(split_dict["val_ids"])
        manifest.loc[manifest["sample_id"].isin(train_ids), "split"] = "train"
        manifest.loc[manifest["sample_id"].isin(val_ids), "split"] = "val"

    image_root = Path(data_cfg.get("image_root", "data/raw/"))

    train_df = manifest[manifest["split"] == "train"].copy()
    val_df = manifest[manifest["split"] == "val"].copy()

    train_transform = get_train_transforms(config)
    val_transform = get_val_transforms(config)

    train_ds = StormDataset(train_df, image_root, transform=train_transform, is_labeled=True)
    val_ds = StormDataset(val_df, image_root, transform=val_transform, is_labeled=True)

    bs = training_cfg.get("batch_size", 32)
    nw = training_cfg.get("num_workers", 0)

    loaders = {
        "train": create_dataloader(train_ds, batch_size=bs, shuffle=True, num_workers=nw, drop_last=True),
        "val": create_dataloader(val_ds, batch_size=bs, shuffle=False, num_workers=nw),
    }
    return loaders

