"""Data preparation script — build manifest and split from raw competition files.

Usage::

    python -m storm_estimator.data.prepare --data-dir data --val-fraction 0.2 --seed 42
"""

from __future__ import annotations

import argparse
import hashlib
import logging
import sys
from pathlib import Path

import pandas as pd
from PIL import Image

from .schema import ManifestRecord, ManifestSummary, classify_intensity, get_default_bands
from .split import create_storm_grouped_split, save_split, verify_no_leakage

logging.basicConfig(level=logging.INFO, format="%(levelname)s | %(message)s")
logger = logging.getLogger(__name__)


def _compute_fingerprint(image_ids: list[str]) -> str:
    """MD5 hash of sorted image IDs for lineage tracking."""
    content = "\n".join(sorted(image_ids))
    return hashlib.md5(content.encode()).hexdigest()


def _validate_image(path: Path) -> tuple[int, int] | None:
    """Open an image and return (width, height), or None on failure."""
    try:
        with Image.open(path) as img:
            return img.size  # (width, height)
    except Exception as exc:
        logger.warning("Cannot open image %s: %s", path.name, exc)
        return None


def prepare(
    data_dir: str | Path = "data",
    val_fraction: float = 0.2,
    seed: int = 42,
) -> pd.DataFrame:
    """Read raw competition CSVs, validate images, build manifest, create split.

    Parameters
    ----------
    data_dir : str | Path
        Root data directory containing ``raw/``, ``manifests/``, etc.
    val_fraction : float
        Fraction of storms held out for validation.
    seed : int
        Random seed for the split.

    Returns
    -------
    pd.DataFrame
        The final manifest DataFrame.
    """
    data_dir = Path(data_dir)
    raw_dir = data_dir / "raw"
    images_dir = raw_dir / "images"
    manifest_dir = data_dir / "manifests"
    splits_dir = Path("splits")

    # ------------------------------------------------------------------
    # 1. Load CSVs
    # ------------------------------------------------------------------
    # Check both possible locations for CSV files
    csv_dir = raw_dir / "csv"
    if csv_dir.exists():
        train_values_path = csv_dir / "train_values.csv"
        train_labels_path = csv_dir / "train_labels.csv"
    else:
        train_values_path = raw_dir / "train_values.csv"
        train_labels_path = raw_dir / "train_labels.csv"

    if not train_values_path.exists():
        logger.error("Missing %s — download competition data first.", train_values_path)
        sys.exit(1)
    if not train_labels_path.exists():
        logger.error("Missing %s — download competition data first.", train_labels_path)
        sys.exit(1)

    logger.info("Reading %s", train_values_path)
    train_values = pd.read_csv(train_values_path)
    logger.info("Reading %s", train_labels_path)
    train_labels = pd.read_csv(train_labels_path)

    # Normalize column names: "Image ID" → "image_id", "Storm ID" → "storm_id", etc.
    def _norm_cols(df: pd.DataFrame) -> pd.DataFrame:
        df.columns = [c.lower().replace(" ", "_") for c in df.columns]
        return df

    train_values = _norm_cols(train_values)
    train_labels = _norm_cols(train_labels)

    logger.info(
        "train_values: %d rows, columns: %s", len(train_values), list(train_values.columns)
    )
    logger.info(
        "train_labels: %d rows, columns: %s", len(train_labels), list(train_labels.columns)
    )

    # ------------------------------------------------------------------
    # 2. Merge
    # ------------------------------------------------------------------
    df = train_values.merge(train_labels, on="image_id", how="left")
    logger.info("Merged DataFrame: %d rows", len(df))

    # Check for duplicates
    dupes = df["image_id"].duplicated().sum()
    if dupes > 0:
        logger.warning("Found %d duplicate image_ids — dropping duplicates", dupes)
        df = df.drop_duplicates(subset="image_id", keep="first")

    # ------------------------------------------------------------------
    # 3. Validate images
    # ------------------------------------------------------------------
    missing_images: list[str] = []
    bad_images: list[str] = []
    image_sizes: dict[str, tuple[int, int]] = {}

    logger.info("Validating images in %s ...", images_dir)
    for _, row in df.iterrows():
        img_id = row["image_id"]
        img_path = images_dir / f"{img_id}.jpg"
        if not img_path.exists():
            # Try .png
            img_path = images_dir / f"{img_id}.png"
        if not img_path.exists():
            missing_images.append(img_id)
            continue
        size = _validate_image(img_path)
        if size is None:
            bad_images.append(img_id)
        else:
            image_sizes[img_id] = size

    if missing_images:
        logger.warning("Missing images: %d (first 5: %s)", len(missing_images), missing_images[:5])
    if bad_images:
        logger.warning("Corrupt images: %d (first 5: %s)", len(bad_images), bad_images[:5])

    # Filter to only valid images
    valid_ids = set(image_sizes.keys())
    df = df[df["image_id"].isin(valid_ids)].copy()
    logger.info("Valid samples after image check: %d", len(df))

    # ------------------------------------------------------------------
    # 4. Determine image path suffix
    # ------------------------------------------------------------------
    # Detect whether images are .jpg or .png
    sample_id = df["image_id"].iloc[0]
    if (images_dir / f"{sample_id}.jpg").exists():
        img_ext = ".jpg"
    elif (images_dir / f"{sample_id}.png").exists():
        img_ext = ".png"
    else:
        img_ext = ".jpg"  # fallback

    # ------------------------------------------------------------------
    # 5. Build manifest columns
    # ------------------------------------------------------------------
    fingerprint = _compute_fingerprint(df["image_id"].tolist())

    # Sort by storm_id then relative_time
    df = df.sort_values(["storm_id", "relative_time"]).reset_index(drop=True)

    # Compute sequence position within each storm
    df["sequence_position_in_storm"] = df.groupby("storm_id").cumcount()

    # Determine image dimensions from first available
    first_size = next(iter(image_sizes.values()), (366, 366))

    manifest_rows: list[dict] = []
    for _, row in df.iterrows():
        img_id = str(row["image_id"])
        ws = row.get("wind_speed")
        is_labeled = pd.notna(ws)
        size = image_sizes.get(img_id, first_size)

        record = ManifestRecord(
            sample_id=img_id,
            image_id=img_id,
            storm_id=str(row["storm_id"]),
            relative_time=int(row["relative_time"]),
            wind_speed=float(ws) if is_labeled else None,
            target_unit="knots",
            split=None,
            image_path=f"images/{img_id}{img_ext}",
            image_width=size[0],
            image_height=size[1],
            image_channels=1,
            source_fingerprint=fingerprint,
            is_labeled=is_labeled,
            sequence_position_in_storm=int(row["sequence_position_in_storm"]),
        )
        manifest_rows.append(record.model_dump())

    manifest = pd.DataFrame(manifest_rows)
    logger.info("Manifest built: %d records", len(manifest))

    # ------------------------------------------------------------------
    # 6. Quality checks
    # ------------------------------------------------------------------
    labeled = manifest[manifest["is_labeled"]]
    ws = labeled["wind_speed"]
    logger.info(
        "Wind speed range: [%.0f, %.0f] knots, mean=%.1f, std=%.1f",
        ws.min(), ws.max(), ws.mean(), ws.std(),
    )

    storms = manifest["storm_id"].nunique()
    logger.info("Unique storms: %d", storms)

    # Per-storm sample counts
    storm_counts = manifest.groupby("storm_id").size()
    logger.info(
        "Samples per storm: min=%d, max=%d, median=%.0f",
        storm_counts.min(), storm_counts.max(), storm_counts.median(),
    )

    # ------------------------------------------------------------------
    # 7. Create split
    # ------------------------------------------------------------------
    labeled_manifest = manifest[manifest["is_labeled"]].copy()
    split = create_storm_grouped_split(labeled_manifest, val_fraction=val_fraction, seed=seed)
    verify_no_leakage(labeled_manifest, split)

    # Apply split to manifest
    train_ids = set(split["train_ids"])
    val_ids = set(split["val_ids"])
    manifest.loc[manifest["sample_id"].isin(train_ids), "split"] = "train"
    manifest.loc[manifest["sample_id"].isin(val_ids), "split"] = "val"

    # Save split
    splits_dir.mkdir(parents=True, exist_ok=True)
    save_split(split, splits_dir / "split_v1.json")

    # ------------------------------------------------------------------
    # 8. Save manifest
    # ------------------------------------------------------------------
    manifest_dir.mkdir(parents=True, exist_ok=True)
    manifest_path = manifest_dir / "manifest.csv"
    manifest.to_csv(manifest_path, index=False)
    logger.info("Manifest saved to %s", manifest_path)

    # ------------------------------------------------------------------
    # 9. Print summary
    # ------------------------------------------------------------------
    bands = get_default_bands()
    band_counts = {}
    for band in bands:
        count = int(
            labeled["wind_speed"]
            .apply(lambda x, b=band: b.min_speed <= x <= b.max_speed)
            .sum()
        )
        band_counts[band.name] = count

    split_counts = manifest["split"].value_counts().to_dict()

    summary = ManifestSummary(
        total_samples=len(manifest),
        labeled_samples=int(manifest["is_labeled"].sum()),
        unlabeled_samples=int((~manifest["is_labeled"]).sum()),
        unique_storms=storms,
        split_counts=split_counts,
        wind_speed_stats={
            "min": float(ws.min()),
            "max": float(ws.max()),
            "mean": float(ws.mean()),
            "std": float(ws.std()),
        },
        intensity_band_counts=band_counts,
    )

    logger.info("=" * 60)
    logger.info("MANIFEST SUMMARY")
    logger.info("=" * 60)
    logger.info("Total samples:    %d", summary.total_samples)
    logger.info("Labeled samples:  %d", summary.labeled_samples)
    logger.info("Unlabeled:        %d", summary.unlabeled_samples)
    logger.info("Unique storms:    %d", summary.unique_storms)
    logger.info("Split counts:     %s", summary.split_counts)
    logger.info("Wind speed stats: %s", summary.wind_speed_stats)
    logger.info("Intensity bands:  %s", summary.intensity_band_counts)
    logger.info("Fingerprint:      %s", fingerprint)

    return manifest


def main() -> None:
    parser = argparse.ArgumentParser(description="Prepare storm dataset manifest and split")
    parser.add_argument("--data-dir", type=str, default="data", help="Root data directory")
    parser.add_argument("--val-fraction", type=float, default=0.2, help="Validation fraction")
    parser.add_argument("--seed", type=int, default=42, help="Random seed")
    args = parser.parse_args()
    prepare(data_dir=args.data_dir, val_fraction=args.val_fraction, seed=args.seed)


if __name__ == "__main__":
    main()

