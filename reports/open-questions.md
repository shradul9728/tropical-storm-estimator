# Open Questions

| # | Question | Context | Blocking? | Resolution |
|---|----------|---------|-----------|------------|
| Q-001 | What are the exact competition submission rules for test set? | Need to verify if we can submit predictions | No — internal eval uses train/val split | Check competition page |
| Q-002 | Are there storms with very few images (<3)? | Affects temporal model minimum sequence length | Phase 4 | Resolved during data preparation |
| Q-003 | What is the actual distribution of wind speeds? | Affects class balance, loss weighting decisions | Phase 1 | Resolved during data exploration |
| Q-004 | Hardware available for training? | GPU/CPU determines batch size, precision, feasibility | Phase 2 — blocking for training | Preflight check |
| Q-005 | Should target scaling (standardize/minmax) be applied? | Can help training convergence | No | Start with none, experiment if needed |
| Q-006 | Dataset image format? | Need to confirm .jpg vs .png | Phase 1 | Auto-detected during data preparation |

