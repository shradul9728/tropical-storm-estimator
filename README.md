# 🌀 Tropical Storm Intensity Estimator

Estimate tropical storm wind speed from satellite imagery using deep learning.

> ⚠️ **Disclaimer:** This is a research/demo tool — **not an official forecast system**.
> Predictions should not be used for emergency decisions without professional meteorological guidance.

## Overview

This project predicts maximum sustained wind speed (in knots) from single-band infrared satellite imagery, based on the [DrivenData competition](https://www.drivendata.org/competitions/72/predict-wind-speeds/).

**Key Features:**
- 🧠 ResNet-18 baseline single-frame regression model
- 🔄 Optional CNN+GRU temporal sequence model
- 📊 Per-intensity-band evaluation (TD, TS, Cat1–Cat3+)
- 🌐 REST API (FastAPI) for predictionsa
- 💻 Interactive web dashboard (Next.js)
- 🔒 Storm-grouped splits to prevent data leakage

## Architecture

```
┌─────────────────┐     ┌──────────────┐     ┌─────────────────┐
│   Next.js Web   │────▶│  FastAPI      │────▶│  PyTorch Model  │
│   Dashboard     │◀────│  REST API     │◀────│  (ResNet-18)    │
└─────────────────┘     └──────────────┘     └─────────────────┘
                              │
                        ┌─────┴─────┐
                        │ Manifest  │
                        │ (CSV)     │
                        └───────────┘
```

## Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+ and pnpm
- Competition data from DrivenData (placed in `data/raw/`)

### 1. Setup Python Environment
```bash
cd tropical-storm-estimator
python -m venv .venv

# Windows
.venv\Scripts\activate

# Linux/Mac
source .venv/bin/activate

pip install -e ".[dev]"
```

### 2. Download & Prepare Data
```bash
# Place competition files in data/raw/:
#   train_values.csv, train_labels.csv, test_values.csv, images/

python -m storm_estimator.data.prepare --data-dir data
```

### 3. Hardware Preflight Check
```bash
python -m storm_estimator.training.preflight --data-dir data
# Review reports/preflight_report.md before proceeding
```

### 4. Train Baseline Model
```bash
# ⚠️ Only after preflight GO approval
python -m storm_estimator.training.train --config configs/baseline.yaml
```

### 5. Start API Server
```bash
python -m storm_estimator.api.app
# API available at http://localhost:8000
# Docs at http://localhost:8000/docs
```

### 6. Start Dashboard
```bash
cd dashboard
pnpm install
pnpm dev
# Dashboard at http://localhost:3000
```

### One-Command Start (API + Dashboard)
```powershell
# Windows
.\scripts\start.ps1

# Linux/Mac
./scripts/start.sh
```

## Project Structure

```
tropical-storm-estimator/
├── configs/                  # Experiment configurations
│   ├── baseline.yaml         # ResNet-18 single-frame config
│   └── temporal.yaml         # CNN+GRU sequence config
├── dashboard/                # Next.js web frontend
│   ├── src/
│   │   ├── app/              # App Router pages
│   │   ├── components/       # React components
│   │   ├── hooks/            # Custom React hooks
│   │   └── lib/              # API client, utilities
│   └── package.json
├── data/                     # Data directory (gitignored)
│   ├── raw/                  # Competition data
│   ├── processed/            # Processed artifacts
│   └── manifests/            # Generated manifests
├── src/storm_estimator/      # Python package
│   ├── api/                  # FastAPI application
│   ├── data/                 # Data loading & validation
│   ├── evaluation/           # Metrics & residual analysis
│   ├── inference/            # Prediction pipeline
│   ├── models/               # Model architectures
│   └── training/             # Training loop & preflight
├── tests/                    # Test suite
├── reports/                  # Decision log, preflight reports
├── splits/                   # Split definitions (JSON)
├── artifacts/                # Checkpoints & run logs (gitignored)
└── scripts/                  # Startup & utility scripts
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| GET | `/api/v1/samples` | List samples (filterable) |
| GET | `/api/v1/samples/{id}/image` | Get sample image |
| GET | `/api/v1/storms` | List all storms |
| GET | `/api/v1/storms/{id}/timeline` | Storm timeline |
| GET | `/api/v1/models/active` | Active model info |
| POST | `/api/v1/predictions` | Run predictions |

## Evaluation

Metrics reported in verified units (knots):
- **RMSE** — primary metric (matches competition)
- **MAE** — mean absolute error
- **R²** — coefficient of determination
- **Per-band errors** — TD, TS, Cat1, Cat2, Cat3+

## Running Tests
```bash
pytest tests/ -v
pytest tests/ -v -m "not slow"  # skip slow tests
pytest tests/ --cov=storm_estimator --cov-report=html
```

## License
MIT

