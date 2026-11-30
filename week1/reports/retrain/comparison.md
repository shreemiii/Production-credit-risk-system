# Champion or challenger

Champion version 1 (threshold 0.085), challenger version 2 (threshold 0.095). Each model at its own threshold. Intervals: 95% paired bootstrap of challenger minus champion. Written by python run.py champion.

## The validation slice (1000 applicants, 81 defaults)

| | AUC | Cost per applicant | Approval rate | Bad rate among approved |
|---|---|---|---|---|
| champion | 0.746 | 0.524 | 74.7% | 4.3% |
| challenger | 0.750 | 0.553 | 71.8% | 4.5% |
| difference [95% interval] | +0.004 [-0.022, +0.030] | +0.029 [-0.031, +0.084] | | |

## The recent slice (564 applicants, 72 defaults)

| | AUC | Cost per applicant | Approval rate | Bad rate among approved |
|---|---|---|---|---|
| champion | 0.742 | 0.736 | 72.2% | 7.4% |
| challenger | 0.740 | 0.704 | 65.6% | 6.8% |
| difference [95% interval] | -0.002 [-0.029, +0.025] | -0.032 [-0.145, +0.067] | | |

## Quality gate on the challenger

FAILED: 1 model tests failed, exceeding the allowed 0
(model tests: {'passed': 2, 'failed': 1, 'xfail': 1, 'skipped': 0})

## Decision: KEEP

- gate: 1 model tests failed, exceeding the allowed 0
