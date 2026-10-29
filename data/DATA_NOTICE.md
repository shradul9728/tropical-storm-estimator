# Data Notice

## Source
This project uses data from the DrivenData competition:
**"Wind-dependent Variables: Predict Wind Speeds of Tropical Storms"**
https://www.drivendata.org/competitions/72/predict-wind-speeds/

## Terms
- Data access requires a DrivenData account and acceptance of competition rules
- Raw competition data MUST NOT be committed to version control
- Data MUST NOT be shared in screenshots, logs, demos, or public artifacts
- Refer to the competition page for current terms and conditions

## Directory Structure
```
data/
├── raw/                  # Competition data files (gitignored)
│   ├── train_values.csv
│   ├── train_labels.csv
│   ├── test_values.csv
│   └── images/           # Satellite images (image_id.jpg)
├── processed/            # Generated processed files (gitignored)
└── manifests/            # Generated manifest files (gitignored)
```

## Setup
1. Register at https://www.drivendata.org/competitions/72/predict-wind-speeds/
2. Download competition data
3. Place files in `data/raw/` following the structure above
4. Run data preparation: `python -m storm_estimator.data.prepare`

