"""Inspect downloaded CSV files to understand schema."""
import pandas as pd

tv = pd.read_csv("data/raw/csv/train_values.csv")
tl = pd.read_csv("data/raw/csv/train_labels.csv")
te = pd.read_csv("data/raw/csv/test_values.csv")

print("=== train_values.csv ===")
print(f"Shape: {tv.shape}")
print(f"Columns: {list(tv.columns)}")
print(tv.head(3).to_string())
print(f"Unique storms: {tv['Storm ID'].nunique()}")
print(f"Ocean values: {sorted(tv['Ocean'].unique())}")

print("\n=== train_labels.csv ===")
print(f"Shape: {tl.shape}")
print(f"Columns: {list(tl.columns)}")
print(tl.head(3).to_string())
ws = tl["Wind Speed"]
print(f"Wind speed range: {ws.min()} - {ws.max()} knots")
print(f"Wind speed dtype: {ws.dtype}")
print(f"Wind speed mean: {ws.mean():.1f}")
print(f"Wind speed median: {ws.median():.1f}")

print("\n=== test_values.csv ===")
print(f"Shape: {te.shape}")
print(f"Columns: {list(te.columns)}")
print(te.head(3).to_string())
print(f"Unique test storms: {te['Storm ID'].nunique()}")

# Verify image_id is join key
merged = tv.merge(tl, on="Image ID", how="inner")
print(f"\n=== Merged train ===")
print(f"Shape after join: {merged.shape}")
print(f"All train values have labels: {len(merged) == len(tv)}")

# Sample image IDs
print(f"\nSample image IDs: {list(tv['Image ID'][:5])}")
print(f"Expected image filenames: <image_id>.jpg")

