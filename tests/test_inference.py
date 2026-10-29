"""Tests for model inference and prediction pipeline."""

from __future__ import annotations

import numpy as np
import pytest
import torch
from PIL import Image

from storm_estimator.models.baseline import ResNet18Regressor, build_baseline_model
from storm_estimator.models.sequence import CNNGRURegressor, build_sequence_model
from storm_estimator.training.checkpoint import save_checkpoint, load_checkpoint


class TestResNet18Regressor:
    def test_forward_shape(self) -> None:
        model = ResNet18Regressor(pretrained=False, num_outputs=1)
        x = torch.randn(2, 3, 224, 224)
        out = model(x)
        assert out.shape == (2, 1)

    def test_single_channel_input(self) -> None:
        model = ResNet18Regressor(pretrained=False)
        x = torch.randn(2, 1, 224, 224)
        out = model(x)
        assert out.shape == (2, 1)

    def test_freeze_encoder(self) -> None:
        model = ResNet18Regressor(pretrained=False, freeze_encoder=True)
        frozen = sum(1 for p in model.encoder.parameters() if not p.requires_grad)
        total = sum(1 for p in model.encoder.parameters())
        assert frozen == total
        # FC should still be trainable
        assert all(p.requires_grad for p in model.fc.parameters())

    def test_build_from_config(self, baseline_config: dict) -> None:
        model = build_baseline_model(baseline_config)
        assert isinstance(model, ResNet18Regressor)

    def test_get_features(self) -> None:
        model = ResNet18Regressor(pretrained=False)
        x = torch.randn(2, 3, 224, 224)
        features = model.get_features(x)
        assert features.shape == (2, 512)


class TestCNNGRURegressor:
    def test_forward_shape(self) -> None:
        model = CNNGRURegressor(encoder_pretrained=False, freeze_encoder=True)
        x = torch.randn(2, 5, 3, 224, 224)  # (B, T, C, H, W)
        out = model(x)
        assert out.shape == (2, 1)

    def test_with_lengths(self) -> None:
        model = CNNGRURegressor(encoder_pretrained=False)
        x = torch.randn(2, 5, 3, 224, 224)
        lengths = torch.tensor([3, 5])
        out = model(x, lengths=lengths)
        assert out.shape == (2, 1)

    def test_single_channel(self) -> None:
        model = CNNGRURegressor(encoder_pretrained=False)
        x = torch.randn(2, 3, 1, 224, 224)
        out = model(x)
        assert out.shape == (2, 1)


class TestCheckpoint:
    def test_save_load_roundtrip(self, tmp_dir, baseline_config: dict) -> None:
        model = ResNet18Regressor(pretrained=False)
        optimizer = torch.optim.Adam(model.parameters())

        # Forward pass to generate some state
        x = torch.randn(1, 3, 224, 224)
        pred = model(x)
        loss = pred.sum()
        loss.backward()
        optimizer.step()

        path = tmp_dir / "test_ckpt.pt"
        save_checkpoint(
            path, model, optimizer, epoch=5,
            metrics={"val_rmse": 10.5},
            config=baseline_config,
            manifest_hash="abc123",
        )
        assert path.exists()

        # Load into fresh model
        model2 = ResNet18Regressor(pretrained=False)
        meta = load_checkpoint(path, model2)
        assert meta["epoch"] == 5
        assert meta["metrics"]["val_rmse"] == 10.5
        assert meta["manifest_hash"] == "abc123"

        # Verify same predictions
        model.eval()
        model2.eval()
        with torch.no_grad():
            p1 = model(x)
            p2 = model2(x)
        assert torch.allclose(p1, p2, atol=1e-5)

    def test_finite_loss_gradients(self) -> None:
        model = ResNet18Regressor(pretrained=False)
        x = torch.randn(2, 3, 224, 224)
        y = torch.randn(2, 1) * 50 + 50

        pred = model(x)
        loss = torch.nn.MSELoss()(pred, y)

        assert torch.isfinite(loss), "Loss is not finite"

        loss.backward()
        for name, param in model.named_parameters():
            if param.grad is not None:
                assert torch.isfinite(param.grad).all(), f"Non-finite gradient in {name}"

