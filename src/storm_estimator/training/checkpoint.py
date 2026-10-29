"""Checkpoint save/load with full lineage metadata."""

from __future__ import annotations

import logging
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

import torch
import torch.nn as nn

logger = logging.getLogger(__name__)


def get_git_revision() -> str:
    """Try to retrieve the current git commit hash."""
    try:
        result = subprocess.run(
            ["git", "rev-parse", "HEAD"],
            capture_output=True,
            text=True,
            timeout=5,
        )
        if result.returncode == 0:
            return result.stdout.strip()
    except Exception:
        pass
    return "unknown"


def save_checkpoint(
    path: str | Path,
    model: nn.Module,
    optimizer: torch.optim.Optimizer,
    epoch: int,
    metrics: dict[str, float],
    config: dict[str, Any],
    manifest_hash: str = "",
    split_version: str = "v1",
    extra_metadata: Optional[dict[str, Any]] = None,
) -> Path:
    """Save a training checkpoint with full lineage metadata.

    Parameters
    ----------
    path : str | Path
        File path for the checkpoint.
    model : nn.Module
        Model to save.
    optimizer : torch.optim.Optimizer
        Optimizer to save.
    epoch : int
        Current epoch number.
    metrics : dict
        Evaluation metrics at this checkpoint.
    config : dict
        Experiment configuration.
    manifest_hash : str
        MD5 fingerprint of the manifest.
    split_version : str
        Split definition version identifier.
    extra_metadata : dict, optional
        Additional metadata to store.

    Returns
    -------
    Path
        The saved checkpoint path.
    """
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)

    payload = {
        "model_state_dict": model.state_dict(),
        "optimizer_state_dict": optimizer.state_dict(),
        "epoch": epoch,
        "metrics": metrics,
        "config": config,
        "manifest_hash": manifest_hash,
        "split_version": split_version,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "torch_version": torch.__version__,
        "python_version": sys.version,
        "git_revision": get_git_revision(),
    }
    if extra_metadata:
        payload["extra_metadata"] = extra_metadata

    torch.save(payload, path)
    logger.info("Checkpoint saved to %s (epoch %d)", path, epoch)
    return path


def load_checkpoint(
    path: str | Path,
    model: nn.Module,
    optimizer: Optional[torch.optim.Optimizer] = None,
    device: str | torch.device = "cpu",
) -> dict[str, Any]:
    """Load a checkpoint, restoring model (and optionally optimizer) state.

    Parameters
    ----------
    path : str | Path
        Checkpoint file path.
    model : nn.Module
        Model whose state_dict will be updated.
    optimizer : torch.optim.Optimizer, optional
        If provided, restore optimizer state.
    device : str | torch.device
        Map location for loading tensors.

    Returns
    -------
    dict
        Full checkpoint metadata (epoch, metrics, config, etc.).
    """
    path = Path(path)
    checkpoint = torch.load(path, map_location=device, weights_only=False)

    model.load_state_dict(checkpoint["model_state_dict"])
    logger.info("Model state loaded from %s", path)

    if optimizer is not None and "optimizer_state_dict" in checkpoint:
        optimizer.load_state_dict(checkpoint["optimizer_state_dict"])
        logger.info("Optimizer state loaded")

    return {k: v for k, v in checkpoint.items() if k not in ("model_state_dict", "optimizer_state_dict")}


class CheckpointManager:
    """Manages saving best and last checkpoints during training.

    Parameters
    ----------
    save_dir : str | Path
        Directory for checkpoint files.
    save_best : bool
        Save a ``best_model.pt`` whenever the metric improves.
    save_last : bool
        Always save ``last_model.pt`` after each call to :meth:`step`.
    metric : str
        Name of the metric to track (e.g. ``"val_rmse"``).
    mode : str
        ``"min"`` or ``"max"`` — whether a lower or higher metric is better.
    """

    def __init__(
        self,
        save_dir: str | Path,
        save_best: bool = True,
        save_last: bool = True,
        metric: str = "val_rmse",
        mode: str = "min",
    ) -> None:
        self.save_dir = Path(save_dir)
        self.save_dir.mkdir(parents=True, exist_ok=True)
        self.save_best = save_best
        self.save_last = save_last
        self.metric = metric
        self.mode = mode
        self.best_value: float = float("inf") if mode == "min" else float("-inf")
        self.best_epoch: int = -1

    def _is_better(self, value: float) -> bool:
        if self.mode == "min":
            return value < self.best_value
        return value > self.best_value

    def step(
        self,
        epoch: int,
        metrics: dict[str, float],
        model: nn.Module,
        optimizer: torch.optim.Optimizer,
        config: dict[str, Any],
        manifest_hash: str = "",
        split_version: str = "v1",
    ) -> bool:
        """Evaluate metrics and save checkpoints as configured.

        Returns
        -------
        bool
            ``True`` if this epoch was a new best.
        """
        is_new_best = False
        current = metrics.get(self.metric)

        if self.save_last:
            save_checkpoint(
                self.save_dir / "last_model.pt",
                model, optimizer, epoch, metrics, config,
                manifest_hash, split_version,
            )

        if self.save_best and current is not None and self._is_better(current):
            self.best_value = current
            self.best_epoch = epoch
            is_new_best = True
            save_checkpoint(
                self.save_dir / "best_model.pt",
                model, optimizer, epoch, metrics, config,
                manifest_hash, split_version,
            )
            logger.info(
                "New best %s = %.4f at epoch %d", self.metric, current, epoch,
            )

        return is_new_best

