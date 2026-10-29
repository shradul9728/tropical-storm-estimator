# Decision Log

| # | Date | Decision | Rationale | Impact | Status |
|---|------|----------|-----------|--------|--------|
| D-001 | TBD | Use ResNet-18 as baseline | Lightweight, well-understood, pretrained weights available. Good starting point before exploring larger architectures. | Defines Phase 3 baseline model | Confirmed |
| D-002 | TBD | Storm-grouped train/val split | Prevents temporal/event leakage. Images from same storm must not appear in both train and val. | Split strategy for all experiments | Confirmed |
| D-003 | TBD | Single-channel → 3-channel replication | Pretrained ImageNet weights expect 3 channels. Replicating single IR band is simplest approach. | Preprocessing pipeline design | Confirmed |
| D-004 | TBD | RMSE as primary metric | Matches DrivenData competition metric. Also report MAE and per-band errors. | Evaluation framework | Confirmed |
| D-005 | TBD | CNN+GRU for temporal model | Simple temporal architecture. Frozen CNN encoder + GRU captures temporal evolution without massive compute. | Phase 4 conditional experiment | Pending approval |
| D-006 | TBD | FastAPI + Next.js stack | FastAPI for Python ML backend, Next.js for modern React frontend. Clean separation of concerns. | System architecture | Confirmed |
| D-007 | TBD | Saffir-Simpson-adjacent intensity bands | TD(0-33), TS(34-63), Cat1(64-82), Cat2(83-95), Cat3+(96+) — well-understood domain standard. | Evaluation reporting | Confirmed |
| D-008 | TBD | Target unit: knots (integer) | Matches DrivenData competition specification. All displays must show "knots". | Units everywhere | Confirmed |

