# Model card: credit-risk (Week 7 final)

**Team:** Group 3 — Shreem Dixit, Soumith Vallapalli, and Yousef  
**Last updated:** November 30, 2026  
**Status:** Academic prototype; Week 7 champion/challenger decision completed; production cloud automation requires separate evidence.

## Model details

- **Current serving champion:** MLflow `credit-risk` version **1**; model-folder deployment `gs://credit-risk-models-group3-513720/models/v1/`.
- **Challenger evaluated:** version **2**, registered in MLflow but **not promoted**.
- **Decision:** **KEEP champion v1**, because the challenger had one unexpected model-test failure under the existing quality gate. No override was used.
- **Algorithm:** tuned histogram-based gradient-boosted classifier with probability calibration, packaged with preprocessing.
- **Inputs:** 20 selected engineered features.
- **Champion threshold:** reject at predicted default probability **≥ 0.085**. The challenger threshold was **0.095**.
- **Relative cost setting:** approving a defaulter costs 10 units; rejecting a good applicant costs 1 unit.
- **Live service:** https://credit-risk-api-1007537952235.us-central1.run.app
- **Owner:** Group 3; assign named operational and compliance owners before any use outside this academic prototype.

## Intended use and prohibited interpretations

This prototype demonstrates risk scoring and decision support for a simulated credit-assessment workflow. It takes applicant features, estimates default probability, and returns a recommendation based on a cost-sensitive threshold. It is **not approved for real autonomous lending**, use with new populations without validation, or claims of regulatory compliance. Any real deployment would require human oversight, appropriate explanations, bias and privacy review, applicant consent and appeals, and review of permissible features.

## Training and production data

The modeling source is Kaggle's **Home Credit Default Risk** dataset. The original reproducible sample contains **5,000 applicants**, split into **4,000 training** and **1,000 validation** applicants. The original validation sample has **81 defaults**. Data preparation joins historical bureau, loan, installment and other related information into applicant-level features; preprocessing handles missing and sentinel values. The model uses 20 selected features after pruning.

Week 6 generated two simulated live batches of 1,000 applicants. Week 7 joined both batches' recorded predictions with the now-available outcomes. The initial log export was incomplete, but a later recovery produced 2,001 logs including all **2,000** batch predictions. The challenger was trained using **4,000 original training rows and 1,436 labeled production rows**. The remaining **564 production rows** served as a fixed recent evaluation slice.

Data limitations include a historical sample, possible dataset-selection effects, missing `EXT_SOURCE_*` values and employment-related sentinel values. Consult [data_card.md](data_card.md) for more detail and verify dataset usage rights independently.

## Performance and real-world behavior within the simulation

| Metric | Original validation | Live Batch 1 | Live Batch 2 |
|---|---:|---:|---:|
| Applicants | 1,000 | 1,000 | 1,000 |
| Default rate | 8.1% | 10.0% | 16.0% |
| Mean predicted risk | 8.1% | 9.0% | 9.2% |
| ROC AUC | 0.746 | 0.735 | 0.700 |
| Cost per applicant | 0.524 | 0.652 | 0.900 |
| Approval rate | 74.7% | 72.1% | 68.8% |
| Bad rate among approved | 4.3% | 6.0% | 9.9% |

The validation ROC AUC interval previously reported was approximately **[0.693, 0.801]**; subgroup and batch estimates are also subject to sampling uncertainty. Batch 2 demonstrates that apparently stable average predicted risk can conceal worsening realized outcomes: its default rate reached 16% while the mean risk score remained 9.2%. The Batch 2 realized cost was **0.376 units per applicant higher** than validation. See [outcomes.md](../reports/retrain/outcomes.md).

## Challenger evaluation and promotion gate

The challenger was evaluated under its own threshold of 0.095 and compared against champion v1 at 0.085. On validation, the champion/challenger AUC values were **0.746/0.750** and costs were **0.524/0.553**. On the 564-applicant recent holdout, AUC values were **0.742/0.740** and costs were **0.736/0.704**. The paired 95% confidence intervals for their differences included zero, so no reliable performance improvement was established.

The quality gate passed minimum validation AUC, maximum validation cost, and maximum AUC-drop rules. It **failed the model-test rule** with one strict unexpected pass treated as a test failure. The higher-income directionality test had previously been marked expected-to-fail; the challenger unexpectedly met it, prompting a required review rather than automatic promotion. A separate gender-invariance test remains a known expected failure. The rule therefore returned **KEEP**, leaving v1 active. See [comparison.md](../reports/retrain/comparison.md) and [decision_record.md](decision_record.md).

## Explanations

Global and local SHAP analysis was conducted on the underlying gradient-boosted estimator. Leading global drivers included `EXT_SOURCE_2`, `EXT_SOURCE_3`, and `EXT_SOURCE_1`. Local explanations were prepared for high-risk, typical and borderline declined cases. SHAP values reflect the behavior of the fitted estimator, **not causal effects** or guaranteed changes in calibrated probability. They are also not independently sufficient for legally compliant adverse-action notices. See [explanations.md](../reports/explain/explanations.md).

## Fairness and representation

On the original validation set, approval was **78.9% for F** and **66.2% for M**, a **12.76 percentage-point gap**. False-positive rates were **18.9% for F** and **29.5% for M**. Age-based approval ranged from **56.6% (18–29)** to **90.3% (60+)**. Several subgroup true-positive-rate estimates were based on fewer than 30 defaults and are unreliable. A model predicting gender from the remaining features achieved **AUC 0.742**, demonstrating that excluding an explicit sensitive column does not remove all related information. These results warrant investigation rather than a claim of fairness or unfairness established by one metric. See [fairness_analysis.md](fairness_analysis.md).

## Monitoring, alerting, and automation

The API logs request identifiers, timestamps, model metadata, supplied features, probabilities, decisions and thresholds to Cloud Logging. Monitoring compares production inputs and scores with reference data using PSI and additional drift diagnostics. Recovered Batch 2 analysis identified major changes in `EXT_SOURCE_3` (**PSI ~0.5345**) and `CREDIT_INCOME_RATIO` (**PSI ~0.2605**); missingness in `EXT_SOURCE_3` rose from **19.95% to 53.5%**.

The Week 7 drift configuration specifies **feature PSI ≥ 0.25**, **missingness increase ≥ 0.10**, **score PSI ≥ 0.10**, **minimum 1,000 requests**, a **60-minute window**, and a **6-hour cooldown**. A local automated retrain exercised the challenger training and gate and returned KEEP. Cloud Scheduler, the drift-check Cloud Run function and Cloud Build are designed to complete the automated workflow; **their live deployment status must be demonstrated with links and build evidence in [automation.md](automation.md)** rather than inferred from source code. Monitoring does not eliminate the need to wait for real outcome labels before judging a model's effectiveness.

## Limitations and safeguards

- The sample is small, dated and not representative of a particular lender's full population; subgroup estimates may be particularly unstable.
- The prototype uses simulated production batches; results should not be transferred directly to a real lending population.
- The original export lacked 199 batch records until further Cloud Logging recovery, showing the importance of log reconciliation.
- Some drift statistics changed considerably after recovery, especially score PSI; these require validation before setting operational thresholds.
- The reference monitors `AMT_INCOME_TOTAL` alongside `CREDIT_INCOME_RATIO`. Raw income is a monitoring input. Champion v1 scores its original 20 features. Live income coverage depends on the deployed logging code and supporting amount coverage in its bundle.
- Serialized model loading showed scikit-learn cross-version warnings in a local environment; reproduce inference with pinned compatible packages before interpreting new outputs.
- A passing local retrain pipeline does not prove that the scheduled live cloud trigger has executed successfully.
- SHAP is not causal; social and historical biases can persist through proxy features; regulatory, fairness, privacy, security and explainability reviews remain necessary.
- Serving-model changes require a reviewed quality gate, a recorded decision, and reversible versioned bundles. The recorded 29-second Cloud Run operation was a same-version restart, **not** a demonstrated v2-to-v1 rollback.

## Human oversight and governance

Before any lending use, require a designated model owner, approved operating thresholds, complete audit trails, restricted access to private applicant logs, incident response and rollback procedures, independent fairness testing, model-risk review, human review of adverse decisions, and a mechanism for applicants to request reconsideration. Do not automatically promote a model solely because drift occurred or a narrow cost metric improved.

**Related documentation:** [decision record](decision_record.md), [fairness analysis](fairness_analysis.md), [monitoring report](monitoring_report.md), [runbook](runbook.md), [automation evidence](automation.md), and [final report](final_report.md).
