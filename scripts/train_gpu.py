"""
GPU Training Script — supports resume from checkpoint.
  - Saves full state (model, optimizer, scheduler, scaler, epoch, best_rmse) every epoch
  - On restart, loads last_model.pt and continues from where it stopped
  - num_workers=0: no CPU subprocess spam, all work in one process
"""
import sys, os, time

def main():
    sys.path.insert(0, r"D:\CSE276\tropical-storm-estimator\src")
    os.chdir(r"D:\CSE276\tropical-storm-estimator")

    import torch
    import torch.nn as nn
    import yaml
    import subprocess
    import numpy as np

    # ---- Force CUDA ----
    assert torch.cuda.is_available(), "CUDA not available!"
    torch.cuda.init()
    device = torch.device("cuda")

    torch.backends.cudnn.benchmark = True
    torch.backends.cudnn.deterministic = False

    gpu_name = torch.cuda.get_device_name(0)
    vram_gb = torch.cuda.get_device_properties(0).total_memory / 1024**3
    print(f"GPU: {gpu_name}")
    print(f"VRAM: {vram_gb:.1f} GB")

    # ---- Config ----
    with open("configs/maxacc.yaml") as f:
        config = yaml.safe_load(f)

    config["training"]["num_workers"] = 0
    config["training"]["batch_size"] = 64
    config["data"]["augmentation"] = "heavy"

    TOTAL_EPOCHS = config["training"]["epochs"]  # 80
    PATIENCE = config["training"]["early_stopping_patience"]  # 15
    BEST_PATH = "artifacts/checkpoints/best_model.pt"
    LAST_PATH = "artifacts/checkpoints/last_model.pt"

    # ---- Build model ----
    from storm_estimator.models.baseline import build_baseline_model
    model = build_baseline_model(config).to(device)
    num_params = sum(p.numel() for p in model.parameters())
    print(f"Model: ResNet-18 + dropout head, {num_params:,} params, on {device}")

    # ---- Dataloaders ----
    from storm_estimator.data.loader import create_dataloaders_from_config
    loaders = create_dataloaders_from_config(
        config,
        manifest_path=config["data"]["manifest_path"],
        split_path=config["data"].get("split_path"),
    )
    train_loader = loaders["train"]
    val_loader = loaders["val"]
    print(f"Train: {len(train_loader)} batches × 64 = {len(train_loader)*64} images")
    print(f"Val:   {len(val_loader)} batches")

    # ---- Optimizer, loss, scheduler, scaler ----
    optimizer = torch.optim.AdamW(model.parameters(), lr=5e-4, weight_decay=1e-3)
    criterion = nn.HuberLoss()
    scaler = torch.amp.GradScaler()
    scheduler = torch.optim.lr_scheduler.CosineAnnealingWarmRestarts(optimizer, T_0=20, T_mult=2)

    from storm_estimator.evaluation.metrics import compute_rmse, compute_mae

    # ---- Resume from checkpoint if exists ----
    start_epoch = 1
    best_rmse = 999.0
    no_improve = 0

    if os.path.exists(LAST_PATH):
        print(f"\n>>> Found checkpoint: {LAST_PATH}")
        ckpt = torch.load(LAST_PATH, map_location=device, weights_only=False)
        model.load_state_dict(ckpt["model_state_dict"])
        optimizer.load_state_dict(ckpt["optimizer_state_dict"])
        if "scheduler_state_dict" in ckpt:
            scheduler.load_state_dict(ckpt["scheduler_state_dict"])
        if "scaler_state_dict" in ckpt:
            scaler.load_state_dict(ckpt["scaler_state_dict"])
        start_epoch = ckpt["epoch"] + 1
        best_rmse = ckpt.get("best_rmse", ckpt.get("metrics", {}).get("val_rmse", 999.0))
        no_improve = ckpt.get("no_improve", 0)
        prev_rmse = ckpt.get("metrics", {}).get("val_rmse", "?")
        prev_mae = ckpt.get("metrics", {}).get("val_mae", "?")
        print(f">>> Resuming from epoch {start_epoch} (last RMSE={prev_rmse}, MAE={prev_mae}, best_rmse={best_rmse:.2f}, no_improve={no_improve})")
    else:
        print("\n>>> No checkpoint found — starting fresh training")

    if start_epoch > TOTAL_EPOCHS:
        print(f">>> Already completed {TOTAL_EPOCHS} epochs. Nothing to do.")
        return

    def gpu_stats():
        mem = torch.cuda.memory_allocated() / 1024**2
        try:
            result = subprocess.run(
                ["nvidia-smi", "--query-gpu=utilization.gpu", "--format=csv,noheader,nounits"],
                capture_output=True, text=True, timeout=3
            )
            util = result.stdout.strip().split("\n")[0]
            return f"{mem:.0f}MiB, GPU={util}%"
        except Exception:
            return f"{mem:.0f}MiB"

    print(f"\n{'='*70}")
    print(f"  TRAINING ON {gpu_name}")
    print(f"  Epochs {start_epoch}→{TOTAL_EPOCHS} | batch=64 | fp16 | num_workers=0")
    print(f"  Best RMSE so far: {best_rmse:.2f}")
    print(f"  Ctrl+C to stop — resume anytime with the same command")
    print(f"{'='*70}\n")

    for epoch in range(start_epoch, TOTAL_EPOCHS + 1):
        model.train()
        epoch_loss = 0.0
        t0 = time.time()

        for i, batch in enumerate(train_loader):
            if batch is None:
                continue
            images = batch[0].to(device, non_blocking=True)
            targets = batch[1].to(device, non_blocking=True).unsqueeze(1)

            optimizer.zero_grad(set_to_none=True)
            with torch.amp.autocast(device_type="cuda", dtype=torch.float16):
                preds = model(images)
                loss = criterion(preds, targets)
            scaler.scale(loss).backward()
            scaler.unscale_(optimizer)
            nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            scaler.step(optimizer)
            scaler.update()
            epoch_loss += loss.item()

            if i % 100 == 0:
                print(f"  [{epoch}] {i}/{len(train_loader)} loss={loss.item():.3f} GPU={gpu_stats()}", flush=True)

        scheduler.step()
        train_loss = epoch_loss / max(len(train_loader), 1)

        # ---- Validate ----
        model.eval()
        all_p, all_t = [], []
        with torch.no_grad():
            for batch in val_loader:
                if batch is None: continue
                imgs = batch[0].to(device, non_blocking=True)
                tgts = batch[1].to(device, non_blocking=True)
                p = model(imgs).squeeze(-1)
                all_p.extend(p.cpu().tolist())
                all_t.extend(tgts.cpu().tolist())

        yt, yp = np.array(all_t), np.array(all_p)
        rmse = float(compute_rmse(yt, yp))
        mae = float(compute_mae(yt, yp))
        dt = time.time() - t0
        lr = optimizer.param_groups[0]["lr"]

        best_mark = ""
        if rmse < best_rmse:
            best_rmse = rmse
            no_improve = 0
            best_mark = " ★ NEW BEST"
            torch.save({"epoch": epoch, "model_state_dict": model.state_dict(),
                         "optimizer_state_dict": optimizer.state_dict(),
                         "scheduler_state_dict": scheduler.state_dict(),
                         "scaler_state_dict": scaler.state_dict(),
                         "best_rmse": best_rmse, "no_improve": no_improve,
                         "metrics": {"val_rmse": rmse, "val_mae": mae},
                         "config": config}, BEST_PATH)
        else:
            no_improve += 1

        # Always save last checkpoint (for resume)
        torch.save({"epoch": epoch, "model_state_dict": model.state_dict(),
                     "optimizer_state_dict": optimizer.state_dict(),
                     "scheduler_state_dict": scheduler.state_dict(),
                     "scaler_state_dict": scaler.state_dict(),
                     "best_rmse": best_rmse, "no_improve": no_improve,
                     "metrics": {"val_rmse": rmse, "val_mae": mae},
                     "config": config}, LAST_PATH)

        print(f"Epoch {epoch:2d}/{TOTAL_EPOCHS} | loss={train_loss:.4f} | RMSE={rmse:.2f} MAE={mae:.2f} | lr={lr:.6f} | {dt:.0f}s | GPU={gpu_stats()}{best_mark}", flush=True)

        if no_improve >= PATIENCE:
            print(f"\n  Early stopping at epoch {epoch} (no improvement for {PATIENCE} epochs)")
            break

    print(f"\n{'='*70}")
    print(f"  DONE — Best val_rmse = {best_rmse:.2f}")
    print(f"  Best model: {BEST_PATH}")
    print(f"  Last model: {LAST_PATH}")
    print(f"{'='*70}")


if __name__ == "__main__":
    from multiprocessing import freeze_support
    freeze_support()
    main()
