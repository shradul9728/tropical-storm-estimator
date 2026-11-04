# Hardware / GPU Preflight Report

Generated: 2026-11-04T05:23:11.294552+00:00


## 1. System Information

- **os**: Windows 11 (10.0.26300)
- **cpu_model**: AMD64 Family 25 Model 116 Stepping 1, AuthenticAMD
- **cpu_cores_physical**: 8
- **cpu_cores_logical**: 16
- **ram_total_gb**: 15.29
- **ram_available_gb**: 3.79
- **disk_total_gb**: 585.94
- **disk_free_gb**: 131.04

## 2. Python & PyTorch Environment

- **python_version**: 3.14.6 (tags/v3.14.6:c63aec6, Jun 10 2026, 10:26:10) [MSC v.1944 64 bit (AMD64)]
- **torch_version**: 2.15.0+cpu
- **torchvision_version**: 0.29.2+cpu
- **cuda_available**: False
- **cuda_version**: N/A
- **gpu_count**: 0

## 3. Dataset Inspection

- **images_found**: True
- **image_count**: 4770
- **sample_dimensions**: [(366, 366), (366, 366), (366, 366), (366, 366), (366, 366)]...
- **sample_file_sizes_kb**: [16.1, 16.3, 16.5, 16.4, 16.0]...
- **total_dataset_size_gb**: 0.06
- **train_values.csv_exists**: True
- **train_values.csv_size_mb**: 1.46
- **train_labels.csv_exists**: True
- **train_labels.csv_size_mb**: 0.81
- **test_values.csv_exists**: True
- **test_values.csv_size_mb**: 0.93

## 4. Memory Estimation

- **input_batch_mb**: 18.4
- **model_params_mb**: 45.0
- **optimizer_state_mb**: 90.0
- **estimated_activations_mb**: 55.1
- **total_estimated_mb**: 208.5
- **total_estimated_gb**: 0.2

## 5. Smoke Test

- **forward_time_ms**: 94.2
- **loss_value**: 846.2406005859375
- **loss_is_finite**: True
- **backward_time_ms**: 129.8
- **gradients_finite**: True
- **checkpoint_reload_match**: False
- **status**: PASS

## 6. Recommendations

- **Recommended device**: cpu
- **Recommended batch_size**: 8
- **Recommended precision**: fp32
- **Recommended num_workers**: 4
- **Fallback**: If VRAM is insufficient, use gradient accumulation or reduce batch size to 4

## 7. Verdict


### **CONDITIONAL GO**

No GPU detected. Training on CPU is possible but will be very slow. Consider reducing epochs, using a smaller model, or obtaining GPU access.

**Issues:**
- ⚠️ No GPU available — training will be slow

---
⚠️ **Full training remains BLOCKED until an authorized human reviews this report and explicitly approves.**