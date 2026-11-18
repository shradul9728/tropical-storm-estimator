"""FastAPI application factory for the Storm Estimator API."""

from __future__ import annotations

import logging
import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import AsyncIterator

import pandas as pd
import yaml
from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .routes import router

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Application startup/shutdown lifecycle."""
    load_dotenv()

    app.state.version = "0.1.0"
    app.state.loaded_at = datetime.now(timezone.utc).isoformat()

    # --- Load manifest ---
    manifest_path = os.getenv("MANIFEST_PATH", "data/manifests/manifest.csv")
    if Path(manifest_path).exists():
        app.state.manifest = pd.read_csv(manifest_path)
        logger.info("Manifest loaded: %d records from %s", len(app.state.manifest), manifest_path)
    else:
        app.state.manifest = None
        logger.warning("Manifest not found at %s — API will run without data", manifest_path)

    # --- Image root ---
    data_dir = os.getenv("DATA_DIR", "data")
    app.state.image_root = str(Path(data_dir) / "raw")

    # --- Load model (optional — API can run without it) ---
    checkpoint_path = os.getenv("CHECKPOINT_PATH", "artifacts/checkpoints/best_model.pt")
    config_path = os.getenv("CONFIG_PATH", "configs/baseline.yaml")
    app.state.checkpoint_path = checkpoint_path

    if Path(checkpoint_path).exists():
        try:
            # Try loading config from checkpoint first (it stores the exact config used for training)
            import torch as _torch_tmp
            _ckpt_peek = _torch_tmp.load(checkpoint_path, map_location="cpu", weights_only=False)
            if "config" in _ckpt_peek and _ckpt_peek["config"]:
                config = _ckpt_peek["config"]
                logger.info("Using config from checkpoint (dropout=%s)", config.get("model", {}).get("dropout"))
            elif Path(config_path).exists():
                with open(config_path) as f:
                    config = yaml.safe_load(f)
            else:
                raise FileNotFoundError(f"No config in checkpoint and {config_path} not found")
            del _ckpt_peek

            from ..inference.predict import StormPredictor

            import torch
            device = "cpu"
            if torch.cuda.is_available():
                try:
                    # Force CUDA initialization and verify it works
                    torch.cuda.init()
                    _ = torch.zeros(1, device="cuda")
                    device = "cuda"
                    logger.info("CUDA initialized successfully — using GPU: %s", torch.cuda.get_device_name(0))
                except Exception as cuda_err:
                    logger.warning("CUDA available but failed init (%s) — falling back to CPU", cuda_err)
                    device = "cpu"
            else:
                logger.info("CUDA not available — using CPU")

            app.state.predictor = StormPredictor(
                checkpoint_path=checkpoint_path,
                config=config,
                device=device,
            )

            # Print GPU info prominently so it's visible in logs
            if device == "cuda":
                gpu_name = torch.cuda.get_device_name(0)
                vram_used = torch.cuda.memory_allocated() / 1024 / 1024
                vram_total = torch.cuda.get_device_properties(0).total_memory / 1024 / 1024
                print(f"\n{'='*60}")
                print(f"  GPU MODEL LOADED SUCCESSFULLY")
                print(f"  Device:     {gpu_name}")
                print(f"  VRAM Used:  {vram_used:.1f} MiB / {vram_total:.0f} MiB")
                print(f"  Model:      {app.state.predictor.model_version}")
                print(f"  Checkpoint: {checkpoint_path}")
                print(f"{'='*60}\n")
                app.state.gpu_name = gpu_name
                app.state.gpu_vram_mib = round(vram_used, 1)
            else:
                print(f"\n  Model loaded on CPU (no GPU available)\n")
                app.state.gpu_name = "CPU"
                app.state.gpu_vram_mib = 0

            logger.info("Model loaded from %s on %s", checkpoint_path, device)
        except Exception as exc:
            app.state.predictor = None
            logger.warning("Failed to load model: %s", exc)
    else:
        app.state.predictor = None
        logger.info("No checkpoint found — API running without prediction capability")

    yield

    # Cleanup
    logger.info("Application shutdown complete")


def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    app = FastAPI(
        title="Storm Estimator API",
        description=(
            "Tropical storm intensity estimation from satellite imagery. "
            "⚠️ Research tool — not an official forecast system."
        ),
        version="0.1.0",
        lifespan=lifespan,
    )

    # CORS middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=os.getenv("CORS_ORIGINS", "*").split(","),
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Include API routes
    app.include_router(router)

    # Root endpoint
    @app.get("/")
    async def root() -> dict:
        return {
            "service": "Storm Estimator API",
            "docs": "/docs",
            "health": "/health",
            "disclaimer": "Research estimate — not an official forecast",
        }

    # Global exception handler
    @app.exception_handler(Exception)
    async def global_exception_handler(request: Request, exc: Exception) -> JSONResponse:
        logger.error("Unhandled error: %s", exc, exc_info=True)
        return JSONResponse(
            status_code=500,
            content={"detail": "Internal server error", "error_code": "INTERNAL_ERROR"},
        )

    return app


# ---------------------------------------------------------------------------
# CLI entry point
# ---------------------------------------------------------------------------

app = create_app()

if __name__ == "__main__":
    import uvicorn

    host = os.getenv("API_HOST", "0.0.0.0")
    port = int(os.getenv("API_PORT", "8000"))
    log_level = os.getenv("LOG_LEVEL", "info").lower()

    logging.basicConfig(level=logging.INFO, format="%(levelname)s | %(name)s | %(message)s")

    uvicorn.run(
        "storm_estimator.api.app:app",
        host=host,
        port=port,
        log_level=log_level,
        reload=False,
    )

