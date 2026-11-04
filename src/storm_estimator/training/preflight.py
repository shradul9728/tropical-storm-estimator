"""Hardware / GPU preflight check — mandatory gate before full training.

Usage::

    python -m storm_estimator.training.preflight --data-dir data --batch-size 32
"""

from __future__ import annotations

import argparse
import logging
import os
import platform
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import psutil

logging.basicConfig(level=logging.INFO, format="%(levelname)s | %(message)s")
logger = logging.getLogger(__name__)


def _bytes_to_gb(b: int) -> float:
    return b / (1024 ** 3)


def collect_system_info() -> dict[str, Any]:
    """Gather OS, CPU, RAM, and disk information."""
    info: dict[str, Any] = {}
    info["os"] = f"{platform.system()} {platform.release()} ({platform.version()})"
    info["cpu_model"] = platform.processor() or "unknown"
    info["cpu_cores_physical"] = psutil.cpu_count(logical=False)
    info["cpu_cores_logical"] = psutil.cpu_count(logical=True)

    mem = psutil.virtual_memory()
    info["ram_total_gb"] = round(_bytes_to_gb(mem.total), 2)
    info["ram_available_gb"] = round(_bytes_to_gb(mem.available), 2)

    disk = psutil.disk_usage(os.getcwd())
    info["disk_total_gb"] = round(_bytes_to_gb(disk.total), 2)
    info["disk_free_gb"] = round(_bytes_to_gb(disk.free), 2)

    return info


def collect_python_info() -> dict[str, Any]:
    """Gather Python and PyTorch version information."""
    import torch
    import torchvision

    info: dict[str, Any] = {}
    info["python_version"] = sys.version
    info["torch_version"] = torch.__version__
    info["torchvision_version"] = torchvision.__version__
    info["cuda_available"] = torch.cuda.is_available()

    if torch.cuda.is_available():
        info["cuda_version"] = torch.version.cuda
        info["cudnn_version"] = str(torch.backends.cudnn.version())
        info["gpu_count"] = torch.cuda.device_count()
        info["gpus"] = []
        for i in range(torch.cuda.device_count()):
            gpu = {
                "index": i,
                "name": torch.cuda.get_device_name(i),
                "total_vram_gb": round(_bytes_to_gb(torch.cuda.get_device_properties(i).total_memory), 2),
            }
            # Attempt to measure free VRAM
            try:
                free, total = torch.cuda.mem_get_info(i)
                gpu["free_vram_gb"] = round(_bytes_to_gb(free), 2)
            except Exception:
                gpu["free_vram_gb"] = "unknown"
            info["gpus"].append(gpu)
    else:
        info["cuda_version"] = "N/A"
        info["gpu_count"] = 0
        info["gpus"] = []

    return info


def inspect_dataset(data_dir: str | Path) -> dict[str, Any]:
    """Inspect the dataset directory without exposing restricted content."""
    from PIL import Image

    data_dir = Path(data_dir)
    images_dir = data_dir / "raw" / "images"
    info: dict[str, Any] = {}

    if not images_dir.exists():
        info["images_found"] = False
        info["note"] = f"Images directory not found: {images_dir}"
        return info

    image_files = list(images_dir.glob("*.jpg")) + list(images_dir.glob("*.png"))
    info["images_found"] = True
    info["image_count"] = len(image_files)

    # Sample dimensions
    sample_dims: list[tuple[int, int]] = []
    sample_sizes: list[int] = []
    for img_path in image_files[:10]:
        try:
            with Image.open(img_path) as img:
                sample_dims.append(img.size)
            sample_sizes.append(img_path.stat().st_size)
        except Exception:
            pass

    info["sample_dimensions"] = sample_dims
    info["sample_file_sizes_kb"] = [round(s / 1024, 1) for s in sample_sizes]
    info["total_dataset_size_gb"] = round(
        sum(f.stat().st_size for f in image_files) / (1024 ** 3), 2
    ) if image_files else 0

    # Check CSV files
    csv_dir = data_dir / "raw" / "csv"
    if not csv_dir.exists():
        csv_dir = data_dir / "raw"
    for csv_name in ["train_values.csv", "train_labels.csv", "test_values.csv"]:
        csv_path = csv_dir / csv_name
        info[f"{csv_name}_exists"] = csv_path.exists()
        if csv_path.exists():
            info[f"{csv_name}_size_mb"] = round(csv_path.stat().st_size / (1024 ** 2), 2)

    return info


def estimate_memory(
    batch_size: int = 32,
    image_size: tuple[int, int] = (224, 224),
    channels: int = 3,
    dtype_bytes: int = 4,
    sequence_length: int = 1,
) -> dict[str, float]:
    """Estimate GPU memory for a batch of images."""
    per_image_bytes = channels * image_size[0] * image_size[1] * dtype_bytes
    batch_bytes = batch_size * sequence_length * per_image_bytes

    # Rough model memory: ResNet-18 ~ 45MB params
    model_bytes = 45 * 1024 * 1024

    # Optimizer state ~ 2x model (Adam)
    optimizer_bytes = 2 * model_bytes

    # Activations ~ 2-4x batch input (rough estimate)
    activation_bytes = 3 * batch_bytes

    total_bytes = batch_bytes + model_bytes + optimizer_bytes + activation_bytes

    return {
        "input_batch_mb": round(batch_bytes / (1024 ** 2), 1),
        "model_params_mb": round(model_bytes / (1024 ** 2), 1),
        "optimizer_state_mb": round(optimizer_bytes / (1024 ** 2), 1),
        "estimated_activations_mb": round(activation_bytes / (1024 ** 2), 1),
        "total_estimated_mb": round(total_bytes / (1024 ** 2), 1),
        "total_estimated_gb": round(total_bytes / (1024 ** 3), 2),
    }


def smoke_test(device: str = "cpu", batch_size: int = 4) -> dict[str, Any]:
    """Run a tiny forward/backward pass on synthetic data.

    Parameters
    ----------
    device : str
        ``"cpu"`` or ``"cuda"``.
    batch_size : int
        Batch size for the test.

    Returns
    -------
    dict
        Smoke test results.
    """
    import torch
    from ..models.baseline import ResNet18Regressor
    from .checkpoint import save_checkpoint, load_checkpoint

    results: dict[str, Any] = {}
    logger.info("Running smoke test on %s (batch_size=%d) ...", device, batch_size)

    try:
        model = ResNet18Regressor(pretrained=False, num_outputs=1)
        model = model.to(device)

        optimizer = torch.optim.Adam(model.parameters(), lr=1e-3)
        criterion = torch.nn.MSELoss()

        # Synthetic data
        x = torch.randn(batch_size, 3, 224, 224, device=device)
        y = torch.randn(batch_size, 1, device=device) * 50 + 50  # ~wind speed range

        # Forward
        start = time.time()
        preds = model(x)
        loss = criterion(preds, y)
        forward_time = time.time() - start

        results["forward_time_ms"] = round(forward_time * 1000, 1)
        results["loss_value"] = loss.item()
        results["loss_is_finite"] = bool(torch.isfinite(loss))

        # Backward
        start = time.time()
        loss.backward()
        backward_time = time.time() - start
        results["backward_time_ms"] = round(backward_time * 1000, 1)

        # Check gradients
        grad_finite = all(
            torch.isfinite(p.grad).all().item()
            for p in model.parameters()
            if p.grad is not None
        )
        results["gradients_finite"] = grad_finite

        # Optimizer step
        optimizer.step()

        # Checkpoint save/reload
        ckpt_path = Path("artifacts/checkpoints/_smoke_test.pt")
        save_checkpoint(
            ckpt_path, model, optimizer, epoch=0,
            metrics={"smoke_loss": loss.item()},
            config={"test": True},
        )
        model2 = ResNet18Regressor(pretrained=False, num_outputs=1).to(device)
        load_checkpoint(ckpt_path, model2, device=device)

        # Verify reloaded model produces same output
        with torch.no_grad():
            preds2 = model2(x)
        results["checkpoint_reload_match"] = bool(
            torch.allclose(preds.detach(), preds2, atol=1e-4)
        )

        # Cleanup
        ckpt_path.unlink(missing_ok=True)

        # VRAM usage
        if device == "cuda":
            results["peak_vram_mb"] = round(
                torch.cuda.max_memory_allocated() / (1024 ** 2), 1
            )
            torch.cuda.reset_peak_memory_stats()

        results["status"] = "PASS"

    except Exception as exc:
        results["status"] = "FAIL"
        results["error"] = str(exc)
        logger.error("Smoke test failed: %s", exc)

    return results


def run_preflight(
    data_dir: str | Path = "data",
    batch_size: int = 32,
    output_path: str | Path = "reports/preflight_report.md",
) -> str:
    """Execute the full preflight check and generate a markdown report.

    Returns
    -------
    str
        ``"GO"``, ``"CONDITIONAL GO"``, or ``"NO-GO"`` with rationale.
    """
    import torch

    report_lines: list[str] = []

    def section(title: str) -> None:
        report_lines.append(f"\n## {title}\n")

    def line(text: str) -> None:
        report_lines.append(text)

    report_lines.append("# Hardware / GPU Preflight Report")
    report_lines.append(f"\nGenerated: {datetime.now(timezone.utc).isoformat()}\n")

    # 1. System info
    section("1. System Information")
    sys_info = collect_system_info()
    for k, v in sys_info.items():
        line(f"- **{k}**: {v}")

    # 2. Python / PyTorch
    section("2. Python & PyTorch Environment")
    py_info = collect_python_info()
    for k, v in py_info.items():
        if k != "gpus":
            line(f"- **{k}**: {v}")
    if py_info["gpus"]:
        line("\n### GPU Details\n")
        for gpu in py_info["gpus"]:
            line(f"- GPU {gpu['index']}: {gpu['name']} — {gpu['total_vram_gb']} GB total, {gpu.get('free_vram_gb', '?')} GB free")

    # 3. Dataset
    section("3. Dataset Inspection")
    ds_info = inspect_dataset(data_dir)
    for k, v in ds_info.items():
        if k in ("sample_dimensions", "sample_file_sizes_kb"):
            line(f"- **{k}**: {v[:5]}{'...' if len(v) > 5 else ''}")
        else:
            line(f"- **{k}**: {v}")

    # 4. Memory estimate
    section("4. Memory Estimation")
    mem_est = estimate_memory(batch_size=batch_size)
    for k, v in mem_est.items():
        line(f"- **{k}**: {v}")

    # 5. Smoke test
    section("5. Smoke Test")
    device = "cuda" if torch.cuda.is_available() else "cpu"
    smoke_bs = min(batch_size, 4)  # small batch for smoke test
    smoke_results = smoke_test(device=device, batch_size=smoke_bs)
    for k, v in smoke_results.items():
        line(f"- **{k}**: {v}")

    # 6. Recommendations
    section("6. Recommendations")
    if torch.cuda.is_available() and py_info["gpus"]:
        gpu_vram = py_info["gpus"][0].get("total_vram_gb", 0)
        if isinstance(gpu_vram, (int, float)):
            if gpu_vram >= 8:
                rec_bs = 32
                rec_precision = "fp32"
            elif gpu_vram >= 4:
                rec_bs = 16
                rec_precision = "fp16"
            else:
                rec_bs = 8
                rec_precision = "fp16"
        else:
            rec_bs = 16
            rec_precision = "fp32"
        rec_device = "cuda"
    else:
        rec_bs = 8
        rec_precision = "fp32"
        rec_device = "cpu"

    line(f"- **Recommended device**: {rec_device}")
    line(f"- **Recommended batch_size**: {rec_bs}")
    line(f"- **Recommended precision**: {rec_precision}")
    line(f"- **Recommended num_workers**: {min(4, sys_info.get('cpu_cores_physical', 2) or 2)}")
    line(f"- **Fallback**: If VRAM is insufficient, use gradient accumulation or reduce batch size to {rec_bs // 2}")

    # 7. Verdict
    section("7. Verdict")
    issues: list[str] = []
    if smoke_results.get("status") != "PASS":
        issues.append("Smoke test FAILED")
    if not ds_info.get("images_found"):
        issues.append("Dataset images not found")
    if not py_info["cuda_available"] and rec_device == "cpu":
        issues.append("No GPU available — training will be slow")

    if smoke_results.get("status") != "PASS":
        verdict = "NO-GO"
        rationale = f"Smoke test failed: {smoke_results.get('error', 'unknown error')}. Fix before proceeding."
    elif not ds_info.get("images_found"):
        verdict = "NO-GO"
        rationale = "Dataset images not found. Download competition data before training."
    elif not py_info["cuda_available"]:
        verdict = "CONDITIONAL GO"
        rationale = (
            "No GPU detected. Training on CPU is possible but will be very slow. "
            "Consider reducing epochs, using a smaller model, or obtaining GPU access."
        )
    else:
        verdict = "GO"
        rationale = "All checks passed. System is ready for training."

    line(f"\n### **{verdict}**\n")
    line(f"{rationale}\n")
    if issues:
        line("**Issues:**")
        for issue in issues:
            line(f"- ⚠️ {issue}")

    line("\n---")
    line("⚠️ **Full training remains BLOCKED until an authorized human reviews this report and explicitly approves.**")

    # Write report
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    report_text = "\n".join(report_lines)
    output_path.write_text(report_text, encoding="utf-8")
    logger.info("Preflight report written to %s", output_path)
    logger.info("VERDICT: %s — %s", verdict, rationale)

    return verdict


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def main() -> None:
    parser = argparse.ArgumentParser(description="Hardware / GPU preflight check")
    parser.add_argument("--data-dir", type=str, default="data", help="Root data directory")
    parser.add_argument("--batch-size", type=int, default=32, help="Proposed batch size")
    parser.add_argument("--output", type=str, default="reports/preflight_report.md", help="Report output path")
    args = parser.parse_args()

    run_preflight(
        data_dir=args.data_dir,
        batch_size=args.batch_size,
        output_path=args.output,
    )


if __name__ == "__main__":
    main()

