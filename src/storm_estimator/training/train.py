"""Config-driven training loop for storm intensity models."""

from __future__ import annotations

import logging
import os
import random
import time
from pathlib import Path
from typing import Any

import numpy as np
import torch
import torch.nn as nn
from torch.utils.data import DataLoader

from ..evaluation.metrics import compute_rmse, compute_mae
from .checkpoint import CheckpointManager

logger = logging.getLogger(__name__)


def seed_everything(seed: int = 42) -> None:
    """Set random seeds for reproducibility across all libraries."""
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)
        torch.backends.cudnn.deterministic = True
        torch.backends.cudnn.benchmark = False
    os.environ["PYTHONHASHSEED"] = str(seed)
    logger.info("All random seeds set to %d", seed)


class Trainer:
    """Config-driven training loop with checkpointing and early stopping.

    Parameters
    ----------
    config : dict
        Full experiment configuration.
    model : nn.Module
        The model to train.
    train_loader : DataLoader
        Training data loader.
    val_loader : DataLoader
        Validation data loader.
    device : torch.device | str
        Device for computation.
    run_dir : str | Path
        Directory for this training run's artifacts.
    manifest_hash : str
        Data lineage fingerprint.
    """

    def __init__(
        self,
        config: dict[str, Any],
        model: nn.Module,
        train_loader: DataLoader,
        val_loader: DataLoader,
        device: torch.device | str = "cpu",
        run_dir: str | Path = "artifacts/runs/default",
        manifest_hash: str = "",
    ) -> None:
        self.config = config
        self.training_cfg = config.get("training", {})
        self.ckpt_cfg = config.get("checkpointing", {})

        self.model = model.to(device)
        self.train_loader = train_loader
        self.val_loader = val_loader
        self.device = torch.device(device)
        self.run_dir = Path(run_dir)
        self.run_dir.mkdir(parents=True, exist_ok=True)
        self.manifest_hash = manifest_hash

        # Optimizer
        lr = self.training_cfg.get("learning_rate", 1e-3)
        wd = self.training_cfg.get("weight_decay", 1e-4)
        opt_name = self.training_cfg.get("optimizer", "adam").lower()
        params = filter(lambda p: p.requires_grad, self.model.parameters())
        if opt_name == "adamw":
            self.optimizer = torch.optim.AdamW(params, lr=lr, weight_decay=wd)
        else:
            self.optimizer = torch.optim.Adam(params, lr=lr, weight_decay=wd)

        # Scheduler
        epochs = self.training_cfg.get("epochs", 50)
        sched_name = self.training_cfg.get("scheduler", "cosine")
        warmup_epochs = self.training_cfg.get("warmup_epochs", 0)
        if sched_name == "cosine_warm":
            # Cosine annealing with warm restarts
            self.scheduler = torch.optim.lr_scheduler.CosineAnnealingWarmRestarts(
                self.optimizer, T_0=max(epochs // 4, 10), T_mult=2,
            )
        elif sched_name == "cosine":
            self.scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(
                self.optimizer, T_max=epochs,
            )
        else:
            self.scheduler = None
        self.warmup_epochs = warmup_epochs
        self.base_lr = lr

        # Loss
        loss_name = self.training_cfg.get("loss", "mse")
        if loss_name == "huber":
            self.criterion = nn.HuberLoss()
        else:
            self.criterion = nn.MSELoss()

        # Mixed precision
        self.precision = self.training_cfg.get("precision", "fp32")
        self.use_amp = self.precision in ("fp16", "bf16")
        if self.use_amp:
            amp_dtype = torch.bfloat16 if self.precision == "bf16" else torch.float16
            self.scaler = torch.amp.GradScaler(enabled=(self.precision == "fp16"))
            self.amp_dtype = amp_dtype
        else:
            self.scaler = None
            self.amp_dtype = None

        # Early stopping
        self.patience = self.training_cfg.get("early_stopping_patience", 10)
        self.epochs = epochs

        # Checkpoint manager
        save_dir = self.ckpt_cfg.get("save_dir", str(self.run_dir / "checkpoints"))
        self.ckpt_manager = CheckpointManager(
            save_dir=save_dir,
            save_best=self.ckpt_cfg.get("save_best", True),
            save_last=self.ckpt_cfg.get("save_last", True),
            metric=self.ckpt_cfg.get("metric", "val_rmse"),
            mode=self.ckpt_cfg.get("mode", "min"),
        )

        # Training history
        self.history: list[dict[str, float]] = []

        # Resume state (set by resume_from_checkpoint)
        self._start_epoch: int = 1

    def resume_from_checkpoint(self, checkpoint_path: str | Path) -> dict[str, Any]:
        """Load model, optimizer, and scheduler state from a checkpoint to resume training.

        Parameters
        ----------
        checkpoint_path : str | Path
            Path to the checkpoint file (e.g. ``last_model.pt``).

        Returns
        -------
        dict
            Checkpoint metadata (epoch, metrics, etc.).
        """
        from .checkpoint import load_checkpoint

        checkpoint_path = Path(checkpoint_path)
        if not checkpoint_path.exists():
            raise FileNotFoundError(f"Checkpoint not found: {checkpoint_path}")

        metadata = load_checkpoint(
            checkpoint_path,
            model=self.model,
            optimizer=self.optimizer,
            device=str(self.device),
        )

        resumed_epoch = metadata.get("epoch", 0)
        self._start_epoch = resumed_epoch + 1

        # Advance the scheduler to the correct position
        if self.scheduler is not None:
            for _ in range(resumed_epoch):
                self.scheduler.step()

        # Restore best metric from checkpoint if available
        ckpt_metrics = metadata.get("metrics", {})
        metric_key = self.ckpt_cfg.get("metric", "val_rmse")
        if metric_key in ckpt_metrics:
            self.ckpt_manager.best_value = ckpt_metrics[metric_key]
            self.ckpt_manager.best_epoch = resumed_epoch

        logger.info(
            "Resumed from checkpoint at epoch %d (best %s=%.4f)",
            resumed_epoch,
            metric_key,
            self.ckpt_manager.best_value,
        )
        return metadata

    def train_one_epoch(self, epoch: int = 0) -> float:
        """Run one training epoch.

        Returns
        -------
        float
            Average training loss for the epoch.
        """
        self.model.train()
        total_loss = 0.0
        num_batches = 0
        grad_clip = self.training_cfg.get("gradient_clip", 0.0)

        # Warmup LR
        if epoch <= self.warmup_epochs and self.warmup_epochs > 0:
            warmup_factor = epoch / max(self.warmup_epochs, 1)
            for pg in self.optimizer.param_groups:
                pg["lr"] = self.base_lr * warmup_factor

        for batch in self.train_loader:
            if batch is None:
                continue
            images, targets = batch
            images = images.to(self.device)
            targets = targets.to(self.device).unsqueeze(1) if targets.dim() == 1 else targets.to(self.device)

            self.optimizer.zero_grad()

            if self.use_amp:
                with torch.amp.autocast(device_type=self.device.type, dtype=self.amp_dtype):
                    predictions = self.model(images)
                    loss = self.criterion(predictions, targets)
                self.scaler.scale(loss).backward()
                if grad_clip > 0:
                    self.scaler.unscale_(self.optimizer)
                    nn.utils.clip_grad_norm_(self.model.parameters(), grad_clip)
                self.scaler.step(self.optimizer)
                self.scaler.update()
            else:
                predictions = self.model(images)
                loss = self.criterion(predictions, targets)
                loss.backward()
                if grad_clip > 0:
                    nn.utils.clip_grad_norm_(self.model.parameters(), grad_clip)
                self.optimizer.step()

            total_loss += loss.item()
            num_batches += 1

        return total_loss / max(num_batches, 1)

    @torch.no_grad()
    def validate(self) -> dict[str, Any]:
        """Run validation and compute metrics.

        Returns
        -------
        dict
            Keys: ``val_loss``, ``val_rmse``, ``val_mae``, ``predictions``.
        """
        self.model.eval()
        total_loss = 0.0
        num_batches = 0
        all_preds: list[float] = []
        all_targets: list[float] = []

        for batch in self.val_loader:
            if batch is None:
                continue
            images, targets = batch
            images = images.to(self.device)
            targets = targets.to(self.device).unsqueeze(1) if targets.dim() == 1 else targets.to(self.device)

            predictions = self.model(images)
            loss = self.criterion(predictions, targets)

            total_loss += loss.item()
            num_batches += 1

            all_preds.extend(predictions.cpu().squeeze(-1).tolist())
            all_targets.extend(targets.cpu().squeeze(-1).tolist())

        avg_loss = total_loss / max(num_batches, 1)
        y_true = np.array(all_targets)
        y_pred = np.array(all_preds)

        return {
            "val_loss": avg_loss,
            "val_rmse": float(compute_rmse(y_true, y_pred)),
            "val_mae": float(compute_mae(y_true, y_pred)),
            "predictions": list(zip(all_targets, all_preds)),
        }

    def fit(self) -> dict[str, Any]:
        """Run the full training loop with early stopping and checkpointing.

        Returns
        -------
        dict
            Training summary with history, best metrics, and timing.
        """
        seed = self.config.get("experiment", {}).get("seed", 42)
        seed_everything(seed)

        logger.info("Starting training: epochs %d→%d, device=%s", self._start_epoch, self.epochs, self.device)
        start_time = time.time()
        epochs_without_improvement = 0

        for epoch in range(self._start_epoch, self.epochs + 1):
            epoch_start = time.time()

            # Train
            train_loss = self.train_one_epoch(epoch=epoch)

            # Validate
            val_result = self.validate()

            # Step scheduler
            if self.scheduler is not None:
                self.scheduler.step()

            # Record history
            epoch_metrics = {
                "epoch": epoch,
                "train_loss": train_loss,
                "val_loss": val_result["val_loss"],
                "val_rmse": val_result["val_rmse"],
                "val_mae": val_result["val_mae"],
                "lr": self.optimizer.param_groups[0]["lr"],
                "epoch_time": time.time() - epoch_start,
            }
            self.history.append(epoch_metrics)

            logger.info(
                "Epoch %3d/%d | train_loss=%.4f | val_rmse=%.4f | val_mae=%.4f | lr=%.6f | time=%.1fs",
                epoch, self.epochs,
                train_loss,
                val_result["val_rmse"],
                val_result["val_mae"],
                epoch_metrics["lr"],
                epoch_metrics["epoch_time"],
            )

            # Checkpoint
            is_best = self.ckpt_manager.step(
                epoch=epoch,
                metrics=epoch_metrics,
                model=self.model,
                optimizer=self.optimizer,
                config=self.config,
                manifest_hash=self.manifest_hash,
            )

            # Early stopping
            if is_best:
                epochs_without_improvement = 0
            else:
                epochs_without_improvement += 1
                if epochs_without_improvement >= self.patience:
                    logger.info(
                        "Early stopping at epoch %d (no improvement for %d epochs)",
                        epoch, self.patience,
                    )
                    break

        total_time = time.time() - start_time
        summary = {
            "history": self.history,
            "best_val_rmse": self.ckpt_manager.best_value,
            "best_epoch": self.ckpt_manager.best_epoch,
            "total_epochs": len(self.history),
            "total_time_seconds": total_time,
        }
        logger.info(
            "Training complete: best val_rmse=%.4f at epoch %d (%.1f min total)",
            summary["best_val_rmse"],
            summary["best_epoch"],
            total_time / 60,
        )
        return summary


# ---------------------------------------------------------------------------
# CLI entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    import argparse
    import yaml
    from ..data.loader import create_dataloaders_from_config
    from ..models.baseline import build_baseline_model
    from ..models.sequence import build_sequence_model

    logging.basicConfig(level=logging.INFO, format="%(levelname)s | %(message)s")

    parser = argparse.ArgumentParser(description="Train a storm intensity model")
    parser.add_argument("--config", type=str, required=True, help="Path to YAML config")
    parser.add_argument("--device", type=str, default="auto", help="Device: cpu, cuda, auto")
    parser.add_argument(
        "--resume", type=str, default=None,
        help="Path to checkpoint to resume from (e.g. artifacts/checkpoints/last_model.pt)",
    )
    args = parser.parse_args()

    with open(args.config) as f:
        config = yaml.safe_load(f)

    # Device selection
    if args.device == "auto":
        device = "cuda" if torch.cuda.is_available() else "cpu"
    else:
        device = args.device

    # Build model
    arch = config.get("model", {}).get("architecture", "resnet18")
    if arch == "resnet18":
        model = build_baseline_model(config)
    elif arch == "cnn_gru":
        model = build_sequence_model(config)
    else:
        raise ValueError(f"Unknown architecture: {arch}")

    # Build dataloaders
    data_cfg = config.get("data", {})
    loaders = create_dataloaders_from_config(
        config,
        manifest_path=data_cfg["manifest_path"],
        split_path=data_cfg.get("split_path"),
    )

    # Train
    run_name = config.get("experiment", {}).get("name", "unnamed")
    trainer = Trainer(
        config=config,
        model=model,
        train_loader=loaders["train"],
        val_loader=loaders["val"],
        device=device,
        run_dir=f"artifacts/runs/{run_name}",
    )

    # Resume from checkpoint if requested
    if args.resume:
        trainer.resume_from_checkpoint(args.resume)

    trainer.fit()

