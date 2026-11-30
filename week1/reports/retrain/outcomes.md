# Real performance of the live model

Model version 1, threshold 0.085. Batches: the predictions the live service logged, joined with the true outcomes. Written by python run.py outcomes.

| Applicants | n | Default rate | Mean score | AUC | Cost per applicant | Approval rate | Bad rate among approved |
|---|---|---|---|---|---|---|---|
| validation (before going live) | 1000 | 8.1% | 0.081 | 0.746 | 0.524 | 74.7% | 4.3% |
| batch 1 (live) | 1000 | 10.0% | 0.090 | 0.735 | 0.652 | 72.1% | 6.0% |
| batch 2 (live) | 1000 | 16.0% | 0.092 | 0.700 | 0.900 | 68.8% | 9.9% |

## What the monitoring said in Week 6 (before the outcomes)

| Batch | Approval rate | Mean score | Score PSI | Features with major drift |
|---|---|---|---|---|
| 1 | 72.1% | 0.090 | 3.511 | 0 |
| 2 | 68.8% | 0.092 | 3.459 | 2 |
