"""Residual analysis and export utilities."""

from __future__ import annotations

from pathlib import Path
from typing import Any, Optional

import numpy as np
import pandas as pd

from ..data.schema import classify_intensity, get_default_bands
from .metrics import compute_metrics
from .bands import compute_band_metrics, format_band_report


def compute_residuals(
    sample_ids: list[str],
    y_true: np.ndarray,
    y_pred: np.ndarray,
    storm_ids: Optional[list[str]] = None,
) -> pd.DataFrame:
    """Build a residuals DataFrame for per-sample analysis.

    Parameters
    ----------
    sample_ids : list[str]
        Sample identifiers.
    y_true, y_pred : np.ndarray
        True and predicted values.
    storm_ids : list[str], optional
        Storm identifiers per sample.

    Returns
    -------
    pd.DataFrame
        Columns: sample_id, storm_id, y_true, y_pred, residual,
        abs_residual, intensity_band.
    """
    y_true = np.asarray(y_true, dtype=np.float64)
    y_pred = np.asarray(y_pred, dtype=np.float64)
    bands = get_default_bands()

    df = pd.DataFrame({
        "sample_id": sample_ids,
        "storm_id": storm_ids if storm_ids is not None else [""] * len(sample_ids),
        "y_true": y_true,
        "y_pred": y_pred,
        "residual": y_true - y_pred,
        "abs_residual": np.abs(y_true - y_pred),
        "intensity_band": [classify_intensity(yt, bands) for yt in y_true],
    })
    return df


def export_residuals(residuals_df: pd.DataFrame, path: str | Path) -> Path:
    """Save the residuals DataFrame to CSV."""
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    residuals_df.to_csv(path, index=False)
    return path


def residual_summary(residuals_df: pd.DataFrame) -> dict[str, Any]:
    """Compute summary statistics from a residuals DataFrame."""
    summary: dict[str, Any] = {
        "overall": {
            "n_samples": len(residuals_df),
            "mean_residual": float(residuals_df["residual"].mean()),
            "std_residual": float(residuals_df["residual"].std()),
            "mean_abs_residual": float(residuals_df["abs_residual"].mean()),
            "median_abs_residual": float(residuals_df["abs_residual"].median()),
            "max_abs_residual": float(residuals_df["abs_residual"].max()),
        },
        "per_band": {},
    }

    for band_name, group in residuals_df.groupby("intensity_band"):
        summary["per_band"][band_name] = {
            "count": len(group),
            "mean_abs_residual": float(group["abs_residual"].mean()),
            "std_residual": float(group["residual"].std()),
        }

    return summary


def generate_evaluation_report(
    residuals_df: pd.DataFrame,
    config: dict[str, Any],
    output_dir: str | Path,
) -> Path:
    """Write a markdown evaluation report with metrics tables.

    Parameters
    ----------
    residuals_df : pd.DataFrame
        Output of :func:`compute_residuals`.
    config : dict
        Experiment configuration for context.
    output_dir : str | Path
        Directory for the report file.

    Returns
    -------
    Path
        Path to the generated report.
    """
    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    report_path = output_dir / "evaluation_report.md"

    y_true = residuals_df["y_true"].values
    y_pred = residuals_df["y_pred"].values

    overall = compute_metrics(y_true, y_pred)
    band_metrics = compute_band_metrics(y_true, y_pred)
    band_table = format_band_report(band_metrics)
    summary = residual_summary(residuals_df)

    exp_name = config.get("experiment", {}).get("name", "unnamed")
    arch = config.get("model", {}).get("architecture", "unknown")

    lines = [
        f"# Evaluation Report: {exp_name}",
        "",
        f"**Architecture:** {arch}",
        f"**Target unit:** knots",
        f"**Samples evaluated:** {overall['n_samples']}",
        "",
        "---",
        "",
        "## Overall Metrics",
        "",
        f"| Metric | Value |",
        f"|--------|------:|",
        f"| RMSE | {overall['rmse']:.4f} |",
        f"| MAE | {overall['mae']:.4f} |",
        f"| R² | {overall['r_squared']:.4f} |",
        f"| Mean Error | {overall['mean_error']:.4f} |",
        f"| Std Error | {overall['std_error']:.4f} |",
        "",
        "## Per-Intensity-Band Metrics",
        "",
        band_table,
        "",
        "## Residual Summary",
        "",
        f"- Mean |residual|: {summary['overall']['mean_abs_residual']:.2f} kt",
        f"- Median |residual|: {summary['overall']['median_abs_residual']:.2f} kt",
        f"- Max |residual|: {summary['overall']['max_abs_residual']:.2f} kt",
        "",
        "---",
        "",
        "> ⚠️ **Disclaimer:** These are research estimates — not official forecasts.",
        "> Model predictions should not be used for emergency decisions.",
    ]

    report_path.write_text("\n".join(lines), encoding="utf-8")
    return report_path

