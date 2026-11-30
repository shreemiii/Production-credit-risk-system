# Champion / challenger decision record (Week 7)

Team: Group 3 · Date: November 29, 2026 · Contributors: Shreem, Soumith, Yousef

## 1. What the outcomes showed

The production predictions from champion version 1 were joined with the released repayment outcomes. Both production batches contained 1,000 applicants.

| Metric | Validation | Batch 1 | Batch 2 |
|---|---:|---:|---:|
| Applicants | 1,000 | 1,000 | 1,000 |
| Default rate | 8.1% | 10.0% | 16.0% |
| Mean predicted risk | 8.1% | 9.0% | 9.2% |
| AUC | 0.746 | 0.735 | 0.700 |
| Cost per applicant | 0.524 | 0.652 | 0.900 |
| Approval rate | 74.7% | 72.1% | 68.8% |
| Bad rate among approved | 4.3% | 6.0% | 9.9% |

Batch 2 showed substantial model deterioration. AUC decreased by 0.046 compared with validation, and cost increased by 0.376 per applicant, equivalent to approximately 376 additional cost units per 1,000 applicants, or a 71.8% increase. The bad rate among approved applicants increased by 5.6 percentage points.

Week 6 monitoring identified major feature drift in EXT_SOURCE_3 and CREDIT_INCOME_RATIO during Batch 2. The recovered monitoring results recorded PSI values of 0.5345 and 0.2605, respectively. Missingness in EXT_SOURCE_3 increased from 19.95% to 53.5%.

Although monitoring identified changes in the input distributions, it could not directly measure repayment outcomes, realized costs, or discrimination performance before labels became available. Mean predicted risk increased only slightly between batches, while the actual default rate increased from 10% to 16%.

The recovered monitoring summary reported score PSI values of 3.511 and 3.459 for Batches 1 and 2. These differ substantially from the earlier partial-export monitoring report and require further investigation before being interpreted confidently.

The original prediction export contained 1,802 records. We recovered 2,001 records and regenerated the outcomes report using all 2,000 labeled production applicants.

Evidence: [outcomes.md](../reports/retrain/outcomes.md) and [monitoring summary](../reports/monitoring/summary.json).

## 2. The challenger

Challenger version 2 was trained using the champion's existing modeling recipe, feature set, hyperparameters, calibration procedure, and threshold-selection rule.

The training dataset consisted of:

- 4,000 original training applicants.
- 1,436 labeled production applicants.
- 5,436 total training applicants.

A fixed recent holdout of 564 production applicants was excluded from training and reserved for comparison. The retraining configuration specified a 30% recent holdout and a fixed seed of 2027.

The challenger was registered in MLflow as version 2 and assigned the challenger alias. Its selected decision threshold was 0.095, compared with the champion's threshold of 0.085.

Training on production applicants allows the model to learn from more recent applicant characteristics and repayment outcomes. However, Batch 2 contains substantial missing-value and distribution drift. Training on these observations may cause the model to learn temporary data-quality problems rather than persistent changes in credit risk. Retraining therefore requires independent evaluation before deployment.

Evidence: [challenger.json](../reports/retrain/challenger.json).

## 3. The comparison

Both models were evaluated on the original validation slice and the fixed recent production slice.

### Validation slice (1,000 applicants, 81 defaults)

| Metric | Champion v1 | Challenger v2 | Difference and 95% CI |
|---|---:|---:|---|
| AUC | 0.746 | 0.750 | +0.004 [-0.022, +0.030] |
| Cost per applicant | 0.524 | 0.553 | +0.029 [-0.031, +0.084] |
| Approval rate | 74.7% | 71.8% | — |
| Bad rate among approved | 4.3% | 4.5% | — |

### Recent slice (564 applicants, 72 defaults)

| Metric | Champion v1 | Challenger v2 | Difference and 95% CI |
|---|---:|---:|---|
| AUC | 0.742 | 0.740 | -0.002 [-0.029, +0.025] |
| Cost per applicant | 0.736 | 0.704 | -0.032 [-0.145, +0.067] |
| Approval rate | 72.2% | 65.6% | — |
| Bad rate among approved | 7.4% | 6.8% | — |

The challenger achieved slightly higher validation AUC and lower recent-slice cost. However, all four paired bootstrap confidence intervals include zero. Therefore, the observed differences could be due to sampling variation, and there is insufficient evidence of statistically significant improvement.

Each model uses its own decision threshold because retraining and calibration can change the distribution of predicted probabilities. Applying the same threshold to both models would not necessarily represent their intended operating conditions or cost-minimizing decisions.

Evidence: [comparison.md](../reports/retrain/comparison.md).

## 4. The gate

The challenger was evaluated against the Week 4 quality gate without relaxing any thresholds.

| Gate rule | Requirement | Challenger result | Verdict |
|---|---|---|---|
| Minimum validation AUC | At least 0.70 | 0.750 | PASS |
| Maximum validation cost | At most 0.70 | 0.553 | PASS |
| Maximum AUC drop | No more than 0.02 | AUC increased by approximately 0.004 | PASS |
| Unexpected model test failures | 0 | 1 | FAIL |

The challenger model tests produced two passes, one expected failure, and one strict unexpected pass.

- test_minimum_auc: PASS.
- test_application_weekday_does_not_change_the_score: PASS.
- test_gender_does_not_change_the_score: XFAIL.
- test_higher_income_does_not_raise_risk: XPASS(strict), counted as FAIL.

The income directionality test was previously marked as an expected failure because champion v1 exhibited 11 directional violations among 1,000 validation applicants. Challenger v2 unexpectedly satisfied the test assertion.

Although this represents potentially improved behavior, the strict expected-failure marker treats an unexpected pass as a failure requiring investigation. We retained the marker and did not modify the gate merely to obtain a promotion.

The gender-invariance test remains an unresolved known failure. Further fairness investigation and remediation are necessary before considering real lending use.

Evidence: [test findings](test_findings.md) and [gate configuration](../config/gate.yaml).

## 5. The decision

**Decision: KEEP version 1.**

We followed the decision rule recorded in decision.json without overriding it.

The challenger reduced recent-slice cost from approximately 0.736 to 0.704, satisfying the recent-cost requirement of no increase. However, the quality gate runs before the recent-cost comparison and rejected the challenger because it recorded one unexpected model-test failure.

Additionally, the confidence intervals do not establish that either model is consistently superior across the evaluated slices.

We would reconsider promotion after investigating the unexpected income-directionality pass, updating the documented test expectations through a reviewed change if justified, addressing the unresolved gender-invariance issue, and verifying the challenger against additional representative production outcomes.

Evidence: [decision.json](../reports/retrain/decision.json).

## 6. What we did

The challenger was registered but not promoted. Champion version 1 remained the serving model at threshold 0.085.

The team copied the existing champion bundle into the private Google Cloud Storage folder:

`gs://credit-risk-models-group3-513720/models/v1/`

The bundle contains model.joblib, model_info.json, and feature_store.parquet.

Cloud Run was configured to load the versioned champion folder:

```bash
gcloud run services update credit-risk-api \
  --project=credit-risk-group3-513720 \
  --region=us-central1 \
  --update-env-vars=MODEL_BUCKET=gs://credit-risk-models-group3-513720/models/v1
```

The cloud rollback practice used the same versioned folder because no challenger was promoted. The measured update and model-version verification took 29 seconds. This was a same-version restart exercise, not a measured rollback from version 2 to version 1.

The rollback-practice revision was credit-risk-api-00005-ckw, receiving 100% of service traffic at the time of the recorded exercise.

We verified the service using:

```bash
curl -fsS https://credit-risk-api-1007537952235.us-central1.run.app/model-info
curl -fsS https://credit-risk-api-1007537952235.us-central1.run.app/health
python run.py check --stage mon
```

The model-info endpoint confirmed version 1, threshold 0.085, and 20 features. The health endpoint reported status ok and confirmed that the model was loaded. All required Monday checkpoint checks passed.

The Wednesday automated retraining pipeline was also tested locally using a simulated bucket. It trained a challenger on 5,436 applicants, registered version 3 locally, and independently returned KEEP because of the model-test gate failure. This verified the local automated decision process without changing the live Cloud Run deployment.

Live deployment of the Wednesday automated loop requires separate verification.

## 7. Known Week 7 checker compatibility limitation

The provided Week 7 checker requires monitoring AMT_INCOME_TOTAL. However, our Week 3 feature-pruning process removed this raw feature from the champion's selected 20 features while retaining CREDIT_INCOME_RATIO.

The provided drift reference generator rejects extra features that are not part of the model. Additionally, the deployed feature store does not contain AMT_INCOME_TOTAL.

Our drift configuration therefore monitors EXT_SOURCE_3 and CREDIT_INCOME_RATIO, both of which exhibited major drift during Batch 2, alongside the other selected model features.

All seven Wednesday unit tests passed, and the local automated retraining pipeline completed successfully. We retained the original checker and did not fabricate reference statistics or modify the deployed model to satisfy a hardcoded check.

Monitoring raw income independently would require extending the feature store, prediction logging, and drift reference generation. This remains a future improvement.