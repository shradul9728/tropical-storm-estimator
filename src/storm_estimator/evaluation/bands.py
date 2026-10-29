"""Per-intensity-band error analysis."""

from __future__ import annotations

from typing import Any

import numpy as np

from ..data.schema import IntensityBand, get_default_bands
from .metrics import compute_rmse, compute_mae


def compute_band_metrics(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    bands: list[IntensityBand] | None = None,
) -> list[dict[str, Any]]:
    """Compute RMSE and MAE for each intensity band.

    Samples are binned by *y_true* into the bands.

    Parameters
    ----------
    y_true, y_pred : np.ndarray
        True and predicted wind speeds.
    bands : list[IntensityBand], optional
        Intensity bands; defaults to :func:`get_default_bands`.

    Returns
    -------
    list[dict]
        One dict per band with keys ``name``, ``count``, ``rmse``, ``mae``.
    """
    if bands is None:
        bands = get_default_bands()

    y_true = np.asarray(y_true, dtype=np.float64)
    y_pred = np.asarray(y_pred, dtype=np.float64)

    results: list[dict[str, Any]] = []
    for band in bands:
        mask = (y_true >= band.min_speed) & (y_true <= band.max_speed)
        count = int(mask.sum())
        if count == 0:
            results.append({
                "name": band.name,
                "range": f"{band.min_speed}–{band.max_speed} kt",
                "count": 0,
                "rmse": None,
                "mae": None,
            })
        else:
            results.append({
                "name": band.name,
                "range": f"{band.min_speed}–{band.max_speed} kt",
                "count": count,
                "rmse": round(compute_rmse(y_true[mask], y_pred[mask]), 4),
                "mae": round(compute_mae(y_true[mask], y_pred[mask]), 4),
            })

    return results


def format_band_report(band_metrics: list[dict[str, Any]]) -> str:
    """Format per-band metrics as a readable markdown table."""
    lines = [
        "| Band | Range | Count | RMSE | MAE |",
        "|------|-------|------:|-----:|----:|",
    ]
    for bm in band_metrics:
        rmse_str = f"{bm['rmse']:.2f}" if bm["rmse"] is not None else "—"
        mae_str = f"{bm['mae']:.2f}" if bm["mae"] is not None else "—"
        lines.append(
            f"| {bm['name']} | {bm['range']} | {bm['count']} | {rmse_str} | {mae_str} |"
        )
    return "\n".join(lines)

