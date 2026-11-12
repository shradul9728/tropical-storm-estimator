"""Inference pipeline for storm intensity prediction."""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Any, Optional, Union

import torch
import torch.nn as nn
from PIL import Image

from ..data.transforms import get_inference_transforms
from ..models.baseline import ResNet18Regressor, build_baseline_model
from ..models.sequence import CNNGRURegressor, build_sequence_model
from ..training.checkpoint import load_checkpoint

logger = logging.getLogger(__name__)

# Safety clamp for predictions (knots)
_MIN_WIND = 0.0
_MAX_WIND = 200.0


class StormPredictor:
    """Load a trained model and run inference on satellite images.

    Parameters
    ----------
    checkpoint_path : str | Path
        Path to the saved checkpoint file.
    config : dict
        Experiment configuration (must match the trained model).
    device : str
        Device to run inference on.
    """

    def __init__(
        self,
        checkpoint_path: str | Path,
        config: dict[str, Any],
        device: str = "cpu",
    ) -> None:
        self.config = config
        self.device = torch.device(device)
        self.transform = get_inference_transforms(config)

        # Build model based on architecture
        arch = config.get("model", {}).get("architecture", "resnet18")
        if arch == "resnet18":
            self.model: nn.Module = build_baseline_model(config)
        elif arch == "cnn_gru":
            self.model = build_sequence_model(config)
        else:
            raise ValueError(f"Unknown architecture: {arch}")

        # Load checkpoint
        self.metadata = load_checkpoint(
            checkpoint_path, self.model, device=device,
        )
        self.model.to(self.device)
        self.model.eval()

        self.model_version = (
            f"{arch}_epoch{self.metadata.get('epoch', '?')}"
        )
        logger.info("Predictor ready: %s on %s", self.model_version, device)

    def _load_image(self, source: Union[str, Path, Image.Image]) -> Image.Image:
        """Load and convert an image to grayscale."""
        if isinstance(source, Image.Image):
            return source.convert("L")
        return Image.open(source).convert("L")

    def _clamp(self, value: float) -> float:
        return max(_MIN_WIND, min(_MAX_WIND, value))

    @torch.no_grad()
    def predict_single(self, image: Union[str, Path, Image.Image]) -> float:
        """Predict wind speed for a single image.

        Parameters
        ----------
        image : str | Path | PIL.Image.Image
            Image file path or PIL Image.

        Returns
        -------
        float
            Predicted wind speed in knots.
        """
        img = self._load_image(image)
        tensor = self.transform(img).unsqueeze(0)

        # Try primary device, fall back to CPU on CUDA errors
        try:
            tensor_dev = tensor.to(self.device)
            pred = self.model(tensor_dev).item()
        except (RuntimeError, torch.AcceleratorError):
            logger.warning("CUDA error — falling back to CPU for inference")
            self.model.to("cpu")
            self.device = torch.device("cpu")
            tensor_dev = tensor.to(self.device)
            pred = self.model(tensor_dev).item()

        return self._clamp(pred)

    @torch.no_grad()
    def predict_batch(self, images: list[Union[str, Path]]) -> list[float]:
        """Predict wind speeds for a batch of images.

        Parameters
        ----------
        images : list
            List of image file paths.

        Returns
        -------
        list[float]
            Predicted wind speeds in knots.
        """
        tensors = []
        for img_path in images:
            img = self._load_image(img_path)
            tensors.append(self.transform(img))

        batch = torch.stack(tensors)
        try:
            batch_dev = batch.to(self.device)
            preds = self.model(batch_dev).squeeze(-1).cpu().tolist()
        except (RuntimeError, torch.AcceleratorError):
            logger.warning("CUDA error — falling back to CPU for batch inference")
            self.model.to("cpu")
            self.device = torch.device("cpu")
            batch_dev = batch.to(self.device)
            preds = self.model(batch_dev).squeeze(-1).cpu().tolist()
        return [self._clamp(p) for p in preds]

    @torch.no_grad()
    def predict_sequence(
        self,
        image_paths: list[Union[str, Path]],
        storm_id: Optional[str] = None,
    ) -> float:
        """Predict wind speed from a temporal sequence of images.

        Only works with sequence-aware models (e.g. CNN+GRU).

        Parameters
        ----------
        image_paths : list
            Ordered list of image file paths.
        storm_id : str, optional
            Storm identifier for logging.

        Returns
        -------
        float
            Predicted wind speed for the last frame in the sequence.
        """
        if not isinstance(self.model, CNNGRURegressor):
            logger.warning("Sequence prediction called on non-sequence model; using last frame only")
            return self.predict_single(image_paths[-1])

        tensors = []
        for img_path in image_paths:
            img = self._load_image(img_path)
            tensors.append(self.transform(img))

        # (1, T, C, H, W)
        seq = torch.stack(tensors).unsqueeze(0).to(self.device)
        lengths = torch.tensor([len(image_paths)])

        pred = self.model(seq, lengths=lengths).item()
        return self._clamp(pred)

    def __enter__(self) -> "StormPredictor":
        return self

    def __exit__(self, *args: Any) -> None:
        pass

