"""ResNet-18 single-frame regression model for wind speed estimation."""

from __future__ import annotations

from typing import Any

import torch
import torch.nn as nn
from torchvision import models
from torchvision.models import ResNet18_Weights


class ResNet18Regressor(nn.Module):
    """ResNet-18 backbone with a linear regression head.

    Parameters
    ----------
    pretrained : bool
        Load ImageNet-pretrained weights.
    num_outputs : int
        Number of regression outputs (1 for wind speed).
    freeze_encoder : bool
        Freeze all backbone parameters, training only the FC head.
    """

    def __init__(
        self,
        pretrained: bool = True,
        num_outputs: int = 1,
        freeze_encoder: bool = False,
        dropout: float = 0.0,
    ) -> None:
        super().__init__()

        weights = ResNet18_Weights.DEFAULT if pretrained else None
        backbone = models.resnet18(weights=weights)

        # Extract feature dimension before replacing fc
        self.feature_dim: int = backbone.fc.in_features

        # Remove the original classification head
        self.encoder = nn.Sequential(
            backbone.conv1,
            backbone.bn1,
            backbone.relu,
            backbone.maxpool,
            backbone.layer1,
            backbone.layer2,
            backbone.layer3,
            backbone.layer4,
            backbone.avgpool,
        )

        # Regression head with optional dropout
        if dropout > 0:
            self.fc = nn.Sequential(
                nn.Dropout(p=dropout),
                nn.Linear(self.feature_dim, 256),
                nn.ReLU(),
                nn.Dropout(p=dropout * 0.5),
                nn.Linear(256, num_outputs),
            )
        else:
            self.fc = nn.Linear(self.feature_dim, num_outputs)

        if freeze_encoder:
            for param in self.encoder.parameters():
                param.requires_grad = False

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        """Forward pass.

        Parameters
        ----------
        x : torch.Tensor
            Input images of shape ``(B, C, H, W)``.
            If C == 1, the channel is replicated to 3.

        Returns
        -------
        torch.Tensor
            Predictions of shape ``(B, 1)``.
        """
        if x.shape[1] == 1:
            x = x.repeat(1, 3, 1, 1)

        features = self.encoder(x)              # (B, 512, 1, 1)
        features = features.flatten(start_dim=1)  # (B, 512)
        return self.fc(features)                   # (B, 1)

    def get_features(self, x: torch.Tensor) -> torch.Tensor:
        """Extract the 512-d feature vector (before the regression head)."""
        if x.shape[1] == 1:
            x = x.repeat(1, 3, 1, 1)
        features = self.encoder(x)
        return features.flatten(start_dim=1)


def build_baseline_model(config: dict[str, Any]) -> ResNet18Regressor:
    """Factory: construct a :class:`ResNet18Regressor` from a config dict."""
    model_cfg = config.get("model", config)
    return ResNet18Regressor(
        pretrained=model_cfg.get("pretrained", True),
        num_outputs=model_cfg.get("num_outputs", 1),
        freeze_encoder=model_cfg.get("freeze_encoder", False),
        dropout=model_cfg.get("dropout", 0.0),
    )

