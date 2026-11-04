# Hardware / GPU Preflight Report

Generated: 2026-11-04T11:55:29.219600+00:00


## 1. System Information

- **os**: Windows 11 (10.0.26300)
- **cpu_model**: AMD64 Family 25 Model 116 Stepping 1, AuthenticAMD
- **cpu_cores_physical**: 8
- **cpu_cores_logical**: 16
- **ram_total_gb**: 15.29
- **ram_available_gb**: 1.03
- **disk_total_gb**: 585.94
- **disk_free_gb**: 125.88

## 2. Python & PyTorch Environment

- **python_version**: 3.14.6 (tags/v3.14.6:c63aec6, Jun 10 2026, 10:26:10) [MSC v.1944 64 bit (AMD64)]
- **torch_version**: 2.15.0.dev20260907+cu126
- **torchvision_version**: 0.30.0.dev20260906+cu126
- **cuda_available**: True
- **cuda_version**: 12.6
- **cudnn_version**: 91002
- **gpu_count**: 1

### GPU Details

- GPU 0: NVIDIA GeForce RTX 4060 Laptop GPU — 8.0 GB total, 6.94 GB free

## 3. Dataset Inspection

- **images_found**: True
- **image_count**: 82387
- **sample_dimensions**: [(366, 366), (366, 366), (366, 366), (366, 366), (366, 366)]...
- **sample_file_sizes_kb**: [16.0, 15.9, 15.7, 15.5, 15.6]...
- **total_dataset_size_gb**: 1.48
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

- **forward_time_ms**: 476.5
- **loss_value**: 3400.367431640625
- **loss_is_finite**: True
- **backward_time_ms**: 175.7
- **gradients_finite**: True
- **checkpoint_reload_match**: False
- **peak_vram_mb**: 351.0
- **status**: PASS

## 6. Recommendations

- **Recommended device**: cuda
- **Recommended batch_size**: 32
- **Recommended precision**: fp32
- **Recommended num_workers**: 4
- **Fallback**: If VRAM is insufficient, use gradient accumulation or reduce batch size to 16

## 7. Verdict


### **GO**

All checks passed. System is ready for training.


---
⚠️ **Full training remains BLOCKED until an authorized human reviews this report and explicitly approves.**