"""Image transform pipelines for training, validation, and inference."""

from __future__ import annotations

from typing import Any

import torch
import torchvision.transforms as T
from PIL import Image

# ---------------------------------------------------------------------------
# Normalization presets
# ---------------------------------------------------------------------------

_NORMALIZATION_PRESETS: dict[str, dict[str, list[float]]] = {
    "imagenet": {
        "mean": [0.485, 0.456, 0.406],
        "std": [0.229, 0.224, 0.225],
    },
    "dataset": {
        # Approximate stats for single-channel IR satellite imagery
        "mean": [0.3, 0.3, 0.3],
        "std": [0.2, 0.2, 0.2],
    },
    "zero_one": {
        "mean": [0.0, 0.0, 0.0],
        "std": [1.0, 1.0, 1.0],
    },
}


def _resolve_normalize(name: str) -> T.Normalize:
    """Return a ``Normalize`` transform for a named preset."""
    preset = _NORMALIZATION_PRESETS.get(name)
    if preset is None:
        raise ValueError(
            f"Unknown normalization preset '{name}'. "
            f"Choose from {list(_NORMALIZATION_PRESETS.keys())}."
        )
    return T.Normalize(mean=preset["mean"], std=preset["std"])


# ---------------------------------------------------------------------------
# Channel replication
# ---------------------------------------------------------------------------

class ReplicateChannels:
    """Replicate a single-channel tensor (1, H, W) to (3, H, W).

    If the tensor already has 3 channels, it is returned unchanged.
    """

    def __call__(self, tensor: torch.Tensor) -> torch.Tensor:
        if tensor.shape[0] == 1:
            return tensor.repeat(3, 1, 1)
        return tensor


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def get_train_transforms(config: dict[str, Any]) -> T.Compose:
    """Build the training transform pipeline from a config dict.

    Expected config keys (under ``data``):
        resize: [H, W]
        normalize: str  (``"imagenet"`` | ``"dataset"`` | ``"zero_one"``)
        augmentation: str  (``"none"`` | ``"hflip"`` | ``"hflip_rot15"`` | ``"heavy"``)
    """
    data_cfg = config.get("data", config)
    resize = tuple(data_cfg.get("resize", [224, 224]))
    norm_name = data_cfg.get("normalize", "imagenet")
    aug = data_cfg.get("augmentation", "none")

    transforms: list[Any] = [
        T.Resize(resize),
    ]

    # Augmentations applied BEFORE ToTensor (on PIL image)
    if aug == "heavy":
        transforms.extend([
            T.RandomHorizontalFlip(p=0.5),
            T.RandomVerticalFlip(p=0.5),
            T.RandomRotation(degrees=180),  # Satellite images: any rotation is valid
            T.RandomAffine(
                degrees=0, translate=(0.05, 0.05), scale=(0.9, 1.1)
            ),
            T.ColorJitter(brightness=0.2, contrast=0.2),
            T.GaussianBlur(kernel_size=3, sigma=(0.1, 1.0)),
        ])
    elif aug in ("hflip", "hflip_rot15"):
        transforms.append(T.RandomHorizontalFlip(p=0.5))
        if aug == "hflip_rot15":
            transforms.append(T.RandomRotation(degrees=15))

    transforms.extend([
        T.ToTensor(),          # PIL → float32 [0, 1], C×H×W
        ReplicateChannels(),   # 1-ch → 3-ch if needed
    ])

    # Random erasing (cutout) — after ToTensor
    if aug == "heavy":
        transforms.append(T.RandomErasing(p=0.3, scale=(0.02, 0.15)))

    transforms.append(_resolve_normalize(norm_name))
    return T.Compose(transforms)


def get_val_transforms(config: dict[str, Any]) -> T.Compose:
    """Build the validation transform pipeline (no augmentation)."""
    data_cfg = config.get("data", config)
    resize = tuple(data_cfg.get("resize", [224, 224]))
    norm_name = data_cfg.get("normalize", "imagenet")

    return T.Compose([
        T.Resize(resize),
        T.ToTensor(),
        ReplicateChannels(),
        _resolve_normalize(norm_name),
    ])


def get_inference_transforms(config: dict[str, Any]) -> T.Compose:
    """Alias for :func:`get_val_transforms` — no augmentation."""
    return get_val_transforms(config)

