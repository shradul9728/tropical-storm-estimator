"""Tests for evaluation metrics."""

from __future__ import annotations

import numpy as np
import pytest

from storm_estimator.evaluation.metrics import compute_mae, compute_metrics, compute_rmse
from storm_estimator.evaluation.bands import compute_band_metrics, format_band_report
from storm_estimator.evaluation.residuals import compute_residuals, residual_summary


class TestRMSE:
    def test_perfect_predictions(self) -> None:
        y = np.array([10.0, 20.0, 30.0])
        assert compute_rmse(y, y) == pytest.approx(0.0)

    def test_known_answer(self) -> None:
        y_true = np.array([1.0, 2.0, 3.0])
        y_pred = np.array([1.5, 2.5, 3.5])
        expected = np.sqrt(np.mean([0.25, 0.25, 0.25]))
        assert compute_rmse(y_true, y_pred) == pytest.approx(expected)

    def test_single_element(self) -> None:
        assert compute_rmse(np.array([5.0]), np.array([8.0])) == pytest.approx(3.0)


class TestMAE:
    def test_perfect_predictions(self) -> None:
        y = np.array([10.0, 20.0, 30.0])
        assert compute_mae(y, y) == pytest.approx(0.0)

    def test_known_answer(self) -> None:
        y_true = np.array([1.0, 2.0, 3.0])
        y_pred = np.array([2.0, 3.0, 5.0])
        assert compute_mae(y_true, y_pred) == pytest.approx(4.0 / 3.0)


class TestComputeMetrics:
    def test_all_keys_present(self) -> None:
        y = np.array([10.0, 20.0, 30.0, 40.0, 50.0])
        metrics = compute_metrics(y, y)
        assert "rmse" in metrics
        assert "mae" in metrics
        assert "r_squared" in metrics
        assert "mean_error" in metrics
        assert "std_error" in metrics
        assert "n_samples" in metrics

    def test_perfect_r_squared(self) -> None:
        y = np.array([10.0, 20.0, 30.0])
        metrics = compute_metrics(y, y)
        assert metrics["r_squared"] == pytest.approx(1.0)

    def test_n_samples(self) -> None:
        y = np.random.randn(100)
        metrics = compute_metrics(y, y + 0.1)
        assert metrics["n_samples"] == 100


class TestBandMetrics:
    def test_band_metrics_structure(self) -> None:
        y_true = np.array([20, 50, 70, 90, 120])
        y_pred = np.array([25, 45, 75, 85, 110])
        results = compute_band_metrics(y_true, y_pred)
        assert len(results) == 5  # 5 default bands
        for bm in results:
            assert "name" in bm
            assert "count" in bm

    def test_format_band_report(self) -> None:
        y_true = np.array([20, 50])
        y_pred = np.array([25, 55])
        results = compute_band_metrics(y_true, y_pred)
        table = format_band_report(results)
        assert "Band" in table
        assert "RMSE" in table


class TestResiduals:
    def test_compute_residuals(self) -> None:
        ids = ["s1", "s2", "s3"]
        y_true = np.array([30, 60, 100])
        y_pred = np.array([35, 55, 95])
        df = compute_residuals(ids, y_true, y_pred, storm_ids=["A", "A", "B"])
        assert len(df) == 3
        assert "residual" in df.columns
        assert "abs_residual" in df.columns
        assert "intensity_band" in df.columns

    def test_residual_summary(self) -> None:
        ids = ["s1", "s2", "s3"]
        y_true = np.array([30, 60, 100])
        y_pred = np.array([35, 55, 95])
        df = compute_residuals(ids, y_true, y_pred)
        summary = residual_summary(df)
        assert "overall" in summary
        assert "per_band" in summary
        assert summary["overall"]["n_samples"] == 3

