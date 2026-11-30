# The automated loop (Week 7)

Team: Group 3 — Shreem, Soumith, Yousef.

## Deployment evidence and status

The implementation is committed, and the team documented a successful local retraining exercise with a simulated bucket. That is not evidence of a finished Cloud Build run, a deployed drift-check function, or an enabled Cloud Scheduler job. The following live values still require authenticated Cloud Console evidence before submission:

| Part | Verified value or outstanding evidence |
|---|---|
| Drift-check function URL | Not verified; obtain serviceConfig.uri from the deployed Gen 2 function. |
| Function identity | Intended drift-check@credit-risk-group3-513720.iam.gserviceaccount.com; actual deployment and grants not verified. |
| Schedule | Intended job drift-check, cron 0 * * * *, us-central1; enabled status and successful execution not verified. |
| Retrain trigger | Intended manual trigger retrain on main using week1/cloudbuild_retrain.yaml; actual trigger ID, working directory and build identity require verification. |
| Finished cloud retrain build | Not supplied; a local pipeline run does not substitute for this link. |
| Recorded local decision | Challenger v2: KEEP because one model test failed the gate. The separate local automated exercise registered v3 and also returned KEEP, as documented in the decision record. |
| Last evidenced live champion | v1, threshold 0.085, 20 features; November 23 rollback practice revision credit-risk-api-00005-ckw. Recheck /model-info for submission-day state. |

## Alert thresholds and rationale

The authoritative settings are in [config/alerts.yaml](../config/alerts.yaml); they must match the uploaded [drift reference](../reports/monitoring/drift_reference.json).

| Setting | Value | Reason and tradeoff |
|---|---:|---|
| psi_alert | 0.25 | Investigate major feature changes. Recovered Batch 2 EXT_SOURCE_3 PSI 0.5345 and CREDIT_INCOME_RATIO PSI 0.2605 exceed it. It avoids triggering retraining on every small distribution difference. |
| missing_increase | 0.10 | Detect a rise of ten percentage points in missing values. EXT_SOURCE_3 rose from 19.95% to 53.5%; the available values alone would hide the lost coverage. |
| score_psi_alert | 0.10 | Review moderate score-distribution drift. The recovered score PSI values differ sharply from the earlier partial export, so investigate their reference and recovery provenance before interpreting them as business deterioration. |
| min_requests | 1000 | Require enough observations before assessing drift; below this the implementation returns no alerts. Low traffic is therefore inconclusive, not evidence of a healthy model. |
| window_minutes | 60 | Compare the latest hour to the frozen reference, balancing detection delay against sample size. Quiet hours may not reach the minimum. |
| cooldown_hours | 6 | Suppress repeated build launches for the same ongoing change and limit build costs; it can delay reaction to a second distinct incident. |
| top_features | 20 | Monitor the selected serving features. This bundle uses 20 features, not the generic course example's 164. |
| extra_features | EXT_SOURCE_3, CREDIT_INCOME_RATIO | Explicitly retain the two features implicated in Batch 2. Raw AMT_INCOME_TOTAL is absent from the serving schema and cannot be assigned fabricated reference statistics. |

The unmodified final checker hardcodes AMT_INCOME_TOTAL as a watched feature. The provided reference generator only accepts model features, and this model's feature pruning removed raw income. This remains an unresolved checker compatibility failure; documenting it does not make that line pass. Any resolution must preserve the actual feature schema and the instructor's checker.

## The implemented loop, end to end

Cloud Scheduler is intended to call the private drift-check HTTP function each hour using OIDC. The function reads monitoring/drift_reference.json from the private bucket and structured prediction records from Cloud Logging for credit-risk-api. It computes feature PSI, missing shares and score PSI, then calls the implemented alerts function. At most 5,000 recent records are retrieved by the provided function; a higher-volume system would need pagination and window-completeness handling.

Every check writes monitoring/last_check.json. A sufficiently populated window with an alert emits a WARNING drift_alert event. When the six-hour cooldown permits, the function runs the retrain trigger against main and writes monitoring/state.json with the launch time and build ID. Cooldown records a launch, not successful retraining; inspect the build result separately.

The build first downloads training/features.parquet, training/store_extension.parquet and training/labels.parquet and discovers the API's current MODEL_BUCKET. The retrain step trains a challenger, compares fixed slices, runs model tests and the quality gate, records a decision, and writes a versioned bundle. The deploy step updates Cloud Run only when promote.txt exists. KEEP leaves the approved champion serving. The API identity reads the chosen private bundle on startup.

The intended function identity needs Logs Viewer, Cloud Build Editor, bucket Object Admin, and Service Account User on the build identity. The build identity needs bucket access, Cloud Run Developer, and permission to act as the API identity. Scheduler needs permission to invoke the private function. Verify the actual identities and scope of grants; source code alone cannot establish those permissions.

A person can pause the scheduler, cancel an unwanted build before deployment, or use the [runbook](runbook.md) to restore an approved model folder. Preserve evidence and record any manual override. Keep the approved service, function and schedule running through grading once correctly deployed; do not disable them simply to reduce the final cost estimate.

## Changes for a real lender

Wait for mature repayment outcomes before using a drifted period as supervised training data. Require a human to approve promotions, investigate fairness and data-quality findings, and record reasons. Use canary traffic and automatic rollback criteria before full rollout. Deliver actionable incident notifications and reconcile logs with answered requests. Store immutable bundle checksums and dataset/feature-pipeline versions, evaluate calibration and subgroup uncertainty, and replace the simple cooldown state with concurrency-safe orchestration.

## Evidence to collect

Follow [the provided cloud procedure](cloud_shell_week7_wednesday.md). Supply the actual function URL and identity, enabled job configuration, retrain trigger ID and build identity, finished cloud build link and decision, a drift_alert event and last_check.json timestamp, and the live model-info response. These values must replace the unverified entries above; do not insert example URLs merely to satisfy the document checker.
