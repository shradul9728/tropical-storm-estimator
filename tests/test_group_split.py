"""Tests for storm-grouped splitting and leakage prevention."""

from __future__ import annotations

import json

import pandas as pd
import pytest

from storm_estimator.data.split import (
    apply_split,
    create_storm_grouped_split,
    load_split,
    save_split,
    verify_no_leakage,
)


class TestStormGroupedSplit:
    def test_split_creates_train_val(self, sample_manifest_df: pd.DataFrame) -> None:
        result = create_storm_grouped_split(sample_manifest_df, val_fraction=0.33, seed=42)
        assert "train_ids" in result
        assert "val_ids" in result
        assert len(result["train_ids"]) > 0
        assert len(result["val_ids"]) > 0

    def test_no_overlap_in_ids(self, sample_manifest_df: pd.DataFrame) -> None:
        result = create_storm_grouped_split(sample_manifest_df, val_fraction=0.33, seed=42)
        assert set(result["train_ids"]).isdisjoint(set(result["val_ids"]))

    def test_all_samples_assigned(self, sample_manifest_df: pd.DataFrame) -> None:
        result = create_storm_grouped_split(sample_manifest_df, val_fraction=0.33, seed=42)
        all_assigned = set(result["train_ids"]) | set(result["val_ids"])
        assert all_assigned == set(sample_manifest_df["sample_id"])

    def test_deterministic(self, sample_manifest_df: pd.DataFrame) -> None:
        r1 = create_storm_grouped_split(sample_manifest_df, seed=42)
        r2 = create_storm_grouped_split(sample_manifest_df, seed=42)
        assert sorted(r1["train_ids"]) == sorted(r2["train_ids"])
        assert sorted(r1["val_ids"]) == sorted(r2["val_ids"])


class TestLeakageCheck:
    def test_no_leakage_passes(
        self, sample_manifest_df: pd.DataFrame, sample_split_dict: dict
    ) -> None:
        # Should not raise
        verify_no_leakage(sample_manifest_df, sample_split_dict)

    def test_leakage_detected(self, sample_manifest_df: pd.DataFrame) -> None:
        # Create a split with storm overlap
        leaky_split = {
            "train_ids": sample_manifest_df["sample_id"].tolist(),  # all samples
            "val_ids": sample_manifest_df[
                sample_manifest_df["storm_id"] == "storm_A"
            ]["sample_id"].tolist(),
        }
        with pytest.raises(ValueError, match="LEAKAGE DETECTED"):
            verify_no_leakage(sample_manifest_df, leaky_split)

    def test_storm_disjointness(
        self, sample_manifest_df: pd.DataFrame, sample_split_dict: dict
    ) -> None:
        train_storms = set(
            sample_manifest_df[
                sample_manifest_df["sample_id"].isin(sample_split_dict["train_ids"])
            ]["storm_id"]
        )
        val_storms = set(
            sample_manifest_df[
                sample_manifest_df["sample_id"].isin(sample_split_dict["val_ids"])
            ]["storm_id"]
        )
        assert train_storms.isdisjoint(val_storms)


class TestSplitIO:
    def test_save_and_load(self, sample_split_dict: dict, tmp_dir) -> None:
        path = tmp_dir / "test_split.json"
        save_split(sample_split_dict, path)

        loaded = load_split(path)
        assert sorted(loaded["train_ids"]) == sorted(sample_split_dict["train_ids"])
        assert sorted(loaded["val_ids"]) == sorted(sample_split_dict["val_ids"])

    def test_apply_split(
        self, sample_manifest_df: pd.DataFrame, sample_split_dict: dict
    ) -> None:
        df = apply_split(sample_manifest_df, sample_split_dict)
        assert "split" in df.columns
        assert set(df["split"].unique()) <= {"train", "val", "unassigned"}
        assert (df["split"] == "train").sum() == len(sample_split_dict["train_ids"])
        assert (df["split"] == "val").sum() == len(sample_split_dict["val_ids"])

