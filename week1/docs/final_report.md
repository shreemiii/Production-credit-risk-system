# Final report: A production credit-risk system

**Team:** Group 3 — Shreem Dixit, Soumith Vallapalli, and Yousef  
**Repository:** https://github.com/shreemiii/Production-credit-risk-system (final submission tag: `week7`, created after all PRs merge)  
**Service:** https://credit-risk-api-1007537952235.us-central1.run.app  
**Course:** MLOps — Final Project, Week 7  
**Report date:** November 30, 2026

## 1. The problem and the decision

This project investigates what is required to turn a credit-risk classification model into an operational machine-learning system. A lender must estimate the probability that an applicant will default, then decide whether to approve or reject the application. Those are related but different tasks: ranking applicants by risk does not itself specify what decision to make. In our prototype, an applicant is rejected if the predicted probability of default reaches the selected decision threshold. The project uses a cost-sensitive decision objective: approving an applicant who defaults has a relative cost of 10, while rejecting a good applicant has a relative cost of 1. We therefore evaluate not only discrimination (ROC AUC) but also expected cost per applicant, approval rate, and the actual bad rate among approved applicants.

The goal was not to build an autonomous lender. Our system is a controlled academic demonstration using historical Home Credit data, a simulated production population, and a publicly reachable inference API. Credit decisions can affect access to essential financial services, so a production lender would require human oversight, regulatory review, privacy controls, applicant-facing explanations, and more representative testing than this project can provide.

## 2. The system: from data to an automated decision loop

The project grew through seven connected weekly stages:

1. **Data foundation:** We sampled the Home Credit Default Risk dataset and organized reproducible project commands, data files, and checks.
2. **Feature engineering:** We joined related tables into applicant-level features, applied schema validation, and tested that applicant identifiers remained unique. Our model ultimately used 20 selected features.
3. **Modeling and decision costs:** We compared modeling approaches, tuned a gradient-boosted classifier, calibrated estimated probabilities, and chose a cost-sensitive threshold.
4. **Quality assurance:** We built automated tests, evaluation artifacts, a quality gate, and a pull-request workflow. Protected `main` requires changes to pass review and checks.
5. **Live serving:** We packaged the model and preprocessing for a Cloud Run API. The `/health` endpoint reports service health, and `/model-info` identifies the active model and threshold. Model bundles reside in private Cloud Storage.
6. **Monitoring and responsible AI:** We logged inference requests, analyzed feature and score drift, generated SHAP explanations, and audited disparities in performance and approval rates across selected groups.
7. **Retraining and automation:** After production labels became available, we measured realized outcomes, trained a challenger, applied the same quality gate, recorded a KEEP/PROMOTE decision, and implemented code for a drift-triggered retraining pipeline.

The operating flow is: **applicant features → Cloud Run API → calibrated score → threshold-based decision → Cloud Logging → drift analysis → new outcome labels → retraining → challenger evaluation → quality gate → KEEP or PROMOTE → model version in Cloud Storage**. Cloud Scheduler, a Cloud Run drift-check function, and Cloud Build are the intended cloud components for automating the final part of this flow. The code and local pipeline have been tested; live deployment evidence must be recorded separately in [automation.md](automation.md) by the cloud owner. We do not treat a locally successful pipeline as proof that scheduling and cloud triggers have run end-to-end.

The main operational commands include `python run.py test`, `python run.py lint`, `python run.py evaluate`, `python run.py outcomes`, `python run.py retrain`, `python run.py champion`, and `python run.py check`. The project separates private data and serialized model bundles from source-controlled code and reports. The production API URL is https://credit-risk-api-1007537952235.us-central1.run.app.

## 3. The trained model and the original champion

We used the Home Credit dataset to construct a fixed original modeling sample of 5,000 applicants, with 4,000 for training and 1,000 for validation. Our modeling procedure included feature selection, tuned histogram-based gradient boosting, probability calibration, and a threshold selected using the project's relative cost assumptions. The pipeline exports the preprocessing and estimator together, reducing the chance of different feature handling in training and serving.

The original champion, **version 1**, has **20 input features** and a decision threshold of **0.085**. On the 1,000-applicant validation set, the final Week 7 outcome report records **ROC AUC 0.746**, a **default rate of 8.1%**, **cost per applicant 0.524**, **approval rate 74.7%**, and **bad rate among approved 4.3%**. Its ROC AUC confidence interval is reported in the [model card](model_card.md) as approximately **[0.693, 0.801]**. These estimates are subject to finite-sample uncertainty: only 81 validation applicants defaulted.

A calibrated risk score is useful only if it continues to describe the population receiving decisions. Comparing predicted scores with delayed outcomes is essential. A model can appear stable from a dashboard while the actual rate of default or cost changes substantially.

## 4. Production monitoring, outcomes, and retraining

### Production logging and drift

We sent two labeled production batches of 1,000 applicants each to the live service. An initial Cloud Logging export appeared incomplete: it contained 1,802 records, of which only 885 and 916 matched the two expected batches. Investigation recovered 199 missing prediction records from genuine Cloud Logging entries, yielding 2,001 records in total, including one outside the two batches. The corrected monitoring and Week 7 outcomes analyses use all **2,000 labeled production applicants**.

Week 6 monitoring identified major drift in `EXT_SOURCE_3` and `CREDIT_INCOME_RATIO` in Batch 2. The recovered report records PSI values of approximately **0.5345** and **0.2605**, respectively. Missingness in `EXT_SOURCE_3` increased from **19.95% to 53.5%**. These measurements suggested that production inputs were changing, but input drift alone could not tell us how much the live decisions actually cost.

### Real performance after the labels arrived

| Metric | Validation | Batch 1 | Batch 2 |
|---|---:|---:|---:|
| Applicants | 1,000 | 1,000 | 1,000 |
| Default rate | 8.1% | 10.0% | 16.0% |
| Mean predicted risk | 8.1% | 9.0% | 9.2% |
| ROC AUC | 0.746 | 0.735 | 0.700 |
| Cost per applicant | 0.524 | 0.652 | 0.900 |
| Approval rate | 74.7% | 72.1% | 68.8% |
| Bad rate among approved | 4.3% | 6.0% | 9.9% |

The critical finding was Batch 2. Its mean predicted risk remained near 9%, while the true default rate reached 16%. AUC dropped to 0.700, and cost rose by **0.376 per applicant** compared with validation, an increase of about **71.8%**. The bad rate among approved applicants more than doubled. This demonstrated why monitoring probabilities and input distributions does not replace measuring realized outcomes. The detailed evidence is in [outcomes.md](../reports/retrain/outcomes.md) and [decision_record.md](decision_record.md).

### Challenger and the decision

We retrained a challenger using the champion's recipe on **4,000 original training applicants plus 1,436 labeled production applicants**. A fixed recent holdout of **564 production applicants** was reserved for comparison. The challenger was registered in MLflow as **version 2**, with threshold **0.095**. Both models were evaluated at their own thresholds.

On the original validation slice, AUC changed from **0.746 to 0.750**, while cost increased from **0.524 to 0.553**. On the recent slice, AUC changed from **0.742 to 0.740**, while cost improved from **0.736 to 0.704**. The reported 95% paired-bootstrap intervals on the differences all included zero, so these results did not establish a reliable improvement.

Our Week 4 quality gate checked validation AUC, cost, the maximum allowable AUC drop, and model-test failures. The challenger passed the numeric AUC and cost conditions but had **one unexpected model-test failure**. Specifically, a strict expected-failure test about income directionality unexpectedly passed, which the test framework treated as a failure that required investigation. The decision rule therefore returned **KEEP**. We did not override the gate merely because the challenger's recent-slice cost was slightly lower. **Champion version 1 remains the serving model.** This choice is recorded in [comparison.md](../reports/retrain/comparison.md) and [decision.json](../reports/retrain/decision.json).

### Serving versions and the automated loop

The cloud deployment uses versioned model directories, for example `gs://credit-risk-models-group3-513720/models/v1/`. The service can be pointed to a model folder using the `MODEL_BUCKET` environment variable rather than rebuilding the container. The Week 7 decision record reports a same-version Cloud Run restart and verification taking **29 seconds**. Since version 2 was not promoted, this was **not** a measured v2-to-v1 rollback.

For automation, we implemented alert thresholds, a drift-check function, a reference report, and a Cloud Build retraining pipeline. The local test retrained and registered a version 3 challenger and independently returned KEEP. PR #17 reports **235 passing tests, two documented expected failures, 15/15 Week 7 implementation tests passing, and Ruff lint passing**. Actual Cloud Scheduler execution, trigger permissions, and finished cloud builds must be substantiated by the deployment owner in [automation.md](automation.md); they are not asserted here without live evidence.

## 5. Explanations, fairness, and responsible AI

To make individual decisions more interpretable, we produced global and local SHAP explanations for the underlying gradient-boosted model. The highest-ranked global features were `EXT_SOURCE_2`, `EXT_SOURCE_3`, and `EXT_SOURCE_1`. We also prepared local explanations for three declined validation applicants: high-risk, typical, and borderline. These explanations describe model behavior rather than causal reasons or a legally sufficient explanation for rejecting a loan.

Our validation audit found a gender-associated approval difference: **78.9% for the F group versus 66.2% for the M group**. The false-positive rates were **18.9% and 29.5%**, respectively. Across the examined age groups, approval ranged from **56.6% for ages 18–29 to 90.3% for ages 60+**. Small subgroup default counts make several true-positive-rate estimates unreliable. A gender-proxy model trained on remaining features obtained **AUC 0.742**, demonstrating that merely dropping a sensitive field would not necessarily remove related information.

Before a real lending deployment, we would require expanded fairness testing, an independent legal/compliance review, secure logging, human review of adverse decisions, an appeal process, documented thresholds, ongoing calibration checks, and monitoring against changes in the applicant population. See [fairness_analysis.md](fairness_analysis.md), [explanations](../reports/explain/explanations.md), and [model_card.md](model_card.md).

## 6. What went wrong and what we learned

**Incomplete observability:** Our first export was missing 199 expected production predictions. The problem was in log retrieval, not necessarily in missing API responses. Recovering additional Cloud Logging `textPayload` records changed the completeness evidence and forced us to regenerate downstream monitoring and outcome reports. We learned to reconcile request counts with structured and unstructured logs instead of relying on an initial export.

**Drift without visible score deterioration:** Batch 2's mean score remained around 0.092 even though actual defaults increased to 16%. Monitoring input drift was useful, but it did not quantify the eventual losses. We learned that delayed outcomes are an essential part of monitoring, not an optional extra.

**A surprising quality-gate failure:** The challenger improved a previously expected-failing income test, but strict test configuration turned that unexpected pass into a failure. Rather than silently change the rule to get a promotion, we kept the champion and documented why. We learned that gates are governed policies and sometimes need human review when assumptions change.

**Version and environment compatibility:** During local Week 7 report generation, loading a model saved with scikit-learn 1.9.1 under scikit-learn 1.8.0 produced compatibility warnings. The reports still ran, but the warnings demonstrated the need for reproducible pinned environments and model serialization checks.

**Checker and feature-set compatibility:** The supplied Week 7 checker expected monitoring of `AMT_INCOME_TOTAL`, while our pruned 20-feature model retained `CREDIT_INCOME_RATIO` but not the original raw-income field. We documented this mismatch rather than invent statistics for an unavailable field. This highlighted how component interfaces can drift as a system evolves.

## 7. Next steps

With another month, our priorities would be to finish and independently verify cloud-triggered end-to-end retraining, tighten pinned build environments, and add explicit log-completeness alerts. We would investigate the income-test expectation and gender-related model behavior, then require manual approval and shadow/canary traffic before any promoted challenger receives full service traffic. We would also test feature-schema changes, monitor performance separately by applicant segment, record on-call actions and rollback results, and measure cloud spending and latency under larger workloads.

Our most important outcome is that we built and evaluated a **decision process**, not only a classifier. Newer data and a newer model are not automatically safer. A reliable production ML system must show its evidence, enforce gates, retain a stable champion, and make it possible for people to diagnose and reverse harmful changes.

## Supporting artifacts

- [Data card](data_card.md) and [model card](model_card.md)
- [Fairness analysis](fairness_analysis.md) and [SHAP explanations](../reports/explain/explanations.md)
- [Monitoring report](monitoring_report.md) and [monitoring summary](../reports/monitoring/summary.json)
- [Production outcomes](../reports/retrain/outcomes.md)
- [Champion/challenger comparison](../reports/retrain/comparison.md), [decision record](decision_record.md), and [decision JSON](../reports/retrain/decision.json)
- [Automation evidence](automation.md), [runbook](runbook.md), and [cost note](cost_note.md)
