# Model Card — Tropical Storm Intensity Estimator

## Model Details

| Field | Value |
|-------|-------|
| **Model name** | Storm Estimator (ResNet-18 Baseline) |
| **Version** | 0.1.0 |
| **Type** | Image regression |
| **Architecture** | ResNet-18 (ImageNet pretrained) with linear regression head |
| **Input** | 366×366 single-band IR satellite image → resized 224×224, replicated to 3 channels |
| **Output** | Predicted max sustained wind speed (knots), scalar |
| **Framework** | PyTorch |
| **License** | MIT |

## Intended Use

- **Primary use:** Research and demonstration of satellite-based tropical storm intensity estimation
- **Intended users:** Researchers, students, ML practitioners
- **Out of scope:** Operational weather forecasting, emergency management decisions, official advisories

## Training Data

- **Source:** DrivenData Competition #72 — "Wind-dependent Variables: Predict Wind Speeds of Tropical Storms"
- **Imagery:** GOES ABI Band 13 infrared (~10.3 µm)
- **Volume:** ~70,257 training images across ~494 storms
- **Labels:** Maximum sustained wind speed in knots (integer)
- **Split:** Storm-grouped (no storm appears in both train and validation)

## Evaluation

- **Primary metric:** RMSE (knots)
- **Secondary metrics:** MAE, R², per-intensity-band errors
- **Intensity bands:** TD (0–33 kt), TS (34–63 kt), Cat1 (64–82 kt), Cat2 (83–95 kt), Cat3+ (96+ kt)
- **Results:** *To be filled after training*

## Limitations

- Single input modality (IR imagery only)
- No uncertainty quantification
- Trained on historical data; may not generalize to novel storm patterns
- Reference labels are analyst estimates, not ground truth measurements
- Band thresholds are approximate (Saffir-Simpson-adjacent)
- Point estimates only — no ensemble or probabilistic output

## Ethical Considerations

- **NOT for operational use.** All outputs carry a "Research estimate — not an official forecast" disclaimer.
- Must not replace trained meteorologists or official forecast products (NHC, JTWC, etc.)
- Users should understand that errors can be large, especially for extreme storms (Cat3+)

## Caveats and Recommendations

- Always display the disclaimer when showing predictions
- Compare predictions against reference/analyst values when available
- Consider per-band error rates: model may be less accurate at intensity extremes
- Validate on held-out storms, not held-out images from the same storms

