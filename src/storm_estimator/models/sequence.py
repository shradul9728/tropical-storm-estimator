"""CNN + GRU temporal sequence model for wind speed estimation."""

from __future__ import annotations

from typing import Any, Optional

import torch
import torch.nn as nn
from torch.nn.utils.rnn import pack_padded_sequence, pad_packed_sequence
from torchvision import models
from torchvision.models import ResNet18_Weights


class CNNGRURegressor(nn.Module):
    """Frozen CNN encoder → per-frame embeddings → GRU → regression head.

    Parameters
    ----------
    encoder_name : str
        Backbone name (only ``"resnet18"`` currently supported).
    encoder_pretrained : bool
        Load ImageNet-pretrained encoder weights.
    freeze_encoder : bool
        Freeze all CNN backbone parameters.
    gru_hidden_size : int
        GRU hidden dimension.
    gru_num_layers : int
        Number of stacked GRU layers.
    gru_dropout : float
        Dropout between GRU layers (only used when ``gru_num_layers > 1``).
    num_outputs : int
        Number of regression outputs.
    """

    def __init__(
        self,
        encoder_name: str = "resnet18",
        encoder_pretrained: bool = True,
        freeze_encoder: bool = True,
        gru_hidden_size: int = 256,
        gru_num_layers: int = 1,
        gru_dropout: float = 0.1,
        num_outputs: int = 1,
    ) -> None:
        super().__init__()

        # --- CNN encoder ---
        if encoder_name != "resnet18":
            raise ValueError(f"Unsupported encoder: {encoder_name}")

        weights = ResNet18_Weights.DEFAULT if encoder_pretrained else None
        backbone = models.resnet18(weights=weights)
        self.feature_dim: int = backbone.fc.in_features  # 512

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

        if freeze_encoder:
            for param in self.encoder.parameters():
                param.requires_grad = False

        # --- GRU ---
        self.gru = nn.GRU(
            input_size=self.feature_dim,
            hidden_size=gru_hidden_size,
            num_layers=gru_num_layers,
            dropout=gru_dropout if gru_num_layers > 1 else 0.0,
            batch_first=True,
        )

        # --- Regression head ---
        self.fc = nn.Linear(gru_hidden_size, num_outputs)

    def _encode_frames(self, x: torch.Tensor) -> torch.Tensor:
        """Encode a batch of image sequences into frame-level feature vectors.

        Parameters
        ----------
        x : torch.Tensor
            Shape ``(B, T, C, H, W)``.

        Returns
        -------
        torch.Tensor
            Shape ``(B, T, feature_dim)``.
        """
        B, T, C, H, W = x.shape

        # Replicate single channel to 3 for pretrained encoder
        if C == 1:
            x = x.repeat(1, 1, 3, 1, 1)
            C = 3

        # Flatten batch and time for efficient encoding
        x_flat = x.reshape(B * T, C, H, W)  # (B*T, 3, H, W)

        with torch.set_grad_enabled(not self._encoder_frozen()):
            features = self.encoder(x_flat)             # (B*T, 512, 1, 1)
            features = features.flatten(start_dim=1)    # (B*T, 512)

        return features.reshape(B, T, self.feature_dim)  # (B, T, 512)

    def _encoder_frozen(self) -> bool:
        """Check if the encoder parameters are frozen."""
        return not next(self.encoder.parameters()).requires_grad

    def forward(
        self,
        x: torch.Tensor,
        lengths: Optional[torch.Tensor] = None,
    ) -> torch.Tensor:
        """Forward pass.

        Parameters
        ----------
        x : torch.Tensor
            Input of shape ``(B, T, C, H, W)``.
        lengths : torch.Tensor, optional
            Actual sequence lengths per sample for packing, shape ``(B,)``.
            If ``None``, all sequences are assumed to be full length.

        Returns
        -------
        torch.Tensor
            Predictions of shape ``(B, 1)``.
        """
        frame_features = self._encode_frames(x)  # (B, T, 512)

        if lengths is not None:
            # Pack padded sequences for efficient GRU processing
            lengths_cpu = lengths.cpu().clamp(min=1)
            packed = pack_padded_sequence(
                frame_features, lengths_cpu, batch_first=True, enforce_sorted=False,
            )
            gru_out, _ = self.gru(packed)
            gru_out, _ = pad_packed_sequence(gru_out, batch_first=True)

            # Select the last valid hidden state for each sample
            B = x.shape[0]
            idx = (lengths_cpu.long() - 1).unsqueeze(1).unsqueeze(2)
            idx = idx.expand(-1, -1, gru_out.shape[2]).to(gru_out.device)
            last_hidden = gru_out.gather(1, idx).squeeze(1)  # (B, hidden)
        else:
            gru_out, _ = self.gru(frame_features)
            last_hidden = gru_out[:, -1, :]  # (B, hidden)

        return self.fc(last_hidden)  # (B, 1)


def build_sequence_model(config: dict[str, Any]) -> CNNGRURegressor:
    """Factory: construct a :class:`CNNGRURegressor` from a config dict."""
    model_cfg = config.get("model", config)
    return CNNGRURegressor(
        encoder_name=model_cfg.get("encoder", "resnet18"),
        encoder_pretrained=model_cfg.get("encoder_pretrained", True),
        freeze_encoder=model_cfg.get("freeze_encoder", True),
        gru_hidden_size=model_cfg.get("gru_hidden_size", 256),
        gru_num_layers=model_cfg.get("gru_num_layers", 1),
        gru_dropout=model_cfg.get("gru_dropout", 0.1),
        num_outputs=model_cfg.get("num_outputs", 1),
    )

