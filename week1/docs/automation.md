# The automated loop (Week 7)

Team: Group 3 — Shreem, Soumith, Yousef.

## Deployment evidence and status

The following deployment and rehearsal results were observed in Yousef's authenticated Cloud Shell. Yousef confirmed that the alert-triggered build completed with SUCCESS. Its promote/keep decision and resulting serving version remain to be retrieved.

| Part | Observed value |
|---|---|
| Private Gen 2 function | https://drift-check-3xn3ifetvq-uc.a.run.app — ACTIVE; entry point check, Python 3.11, 512 MiB, timeout 300 seconds. |
| Function identity | drift-check@credit-risk-group3-513720.iam.gserviceaccount.com |
| Schedule | drift-check, us-central1, cron `0 * * * *`, UTC, ENABLED; OIDC audience is the function URL. Scheduler status returned an empty success status with last attempt 2026-12-02T15:00:02Z. |
| Retrain trigger | retrain, global, ID d8626a7c-87c5-49e9-a4d3-ff573a9c6ee2; main; root custom configuration cloudbuild_retrain_group3.yaml, each step runs in week1. |
| Build identity | id-cloud-build-ci@credit-risk-group3-513720.iam.gserviceaccount.com |
| Successful manual cloud retrain | [Build 8fe107e9](https://console.cloud.google.com/cloud-build/builds/8fe107e9-43c5-4ca2-8122-4ba03a311166?project=1007537952235), SUCCESS confirmed by Yousef. Its final model decision was not supplied. |
| Alert-triggered cloud retrain | [Build 43496fe6](https://console.cloud.google.com/cloud-build/builds/43496fe6-dcdf-4610-90be-762e24320d53?project=1007537952235), launched by the function at the December 2 rehearsal; SUCCESS confirmed by Yousef after the initial WORKING status. |
| Live champion at rehearsal | Version 1, private models/v1 folder; revision credit-risk-api-00007-pdj serving 100% of traffic. |
| Earlier rollback practice | Same-version restart and model-info verification, 29 seconds; this was not a challenger-to-champion rollback. |

## December 2 rehearsal and logging recovery

The first income-drift send answered 1,000/1,000 requests with HTTP 200 in 48.1 seconds, ending 2026-12-02T04:27:23Z. Only 841 appeared as structured prediction entries. Reading the actual stdout/stderr entries and decoding intact JSON from textPayload recovered 159 additional records, giving 1,000 unique request IDs. No predictions were fabricated or re-scored during recovery. These observations establish a structured-log coverage problem; the exact mechanism was not independently proven.

The hourly function reads only structured predictions, so 841 records did not meet its 1,000-request minimum. Recovery into a local file does not repair that automated query. A separate, documented second rehearsal preserved the earlier send receipt, set API concurrency to 1, and sent requests sequentially with --workers 1. All 1,000 answered HTTP 200 in 67 seconds. The immediate function check at 2026-12-02T15:16:30Z read 1,000 records, reported score PSI 3.2351, emitted the alert "scores: PSI 3.24", and started build 43496fe6-dcdf-4610-90be-762e24320d53. CREDIT_INCOME_RATIO PSI was 0.2107, below the feature threshold 0.25; the score alert triggered the build. Yousef subsequently confirmed build status SUCCESS, establishing a completed alert-triggered retrain run. This does not establish that a challenger was promoted; a successful KEEP is also valid.

Before the sends, the stores lacked raw AMT_INCOME_TOTAL and AMT_CREDIT. A teammate supplied original amounts for the applicants. The repair validated coverage for all 8,000 live applicants and 3,000 production applicants, added only missing columns, and asserted equality of every pre-existing feature. Original remote files were backed up under backups/amount-repair-20261202T032834Z/. The service restarted on revision credit-risk-api-00006-8gn and its health response confirmed version 1. The sender used the latest provided script from main; no provided script or checker was edited. Future export/retrain bundles must also preserve these supporting amounts before claiming income overrides work after promotion.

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
| extra_features | EXT_SOURCE_3, CREDIT_INCOME_RATIO, AMT_INCOME_TOTAL | Retain the two Batch 2 signals and monitor annual income directly. |

The reference includes annual-income bins from the 4,000 training applicants. Champion v1 still scores its original 20 features. The updated API logs the effective income from the feature store or request override alongside the scoring features. Export and retrain preserve complete supporting amounts in new model bundles.

## Enable income monitoring in the cloud

From a checkout containing this change, build and deploy the API image with the existing v1 bundle configuration. Use a time when the previous revision's traffic is below the alert minimum, or wait for those logs to leave the one-hour window before uploading the new reference.

```bash
(
  set -euo pipefail
  cd "$(git rev-parse --show-toplevel)"
  CREDIT_PROJECT=credit-risk-group3-513720
  CREDIT_IMAGE="us-central1-docker.pkg.dev/$CREDIT_PROJECT/credit-risk/api:income-$(git rev-parse --short HEAD)"
  CREDIT_SOURCE=$(mktemp -d)
  git archive HEAD week1/Dockerfile week1/requirements-api.txt week1/api |
    tar -x -C "$CREDIT_SOURCE"
  gcloud builds submit "$CREDIT_SOURCE/week1" --project="$CREDIT_PROJECT" --tag="$CREDIT_IMAGE"
  gcloud run services update credit-risk-api --project="$CREDIT_PROJECT" \
    --region=us-central1 --image="$CREDIT_IMAGE"
  curl --fail-with-body -sS https://credit-risk-api-1007537952235.us-central1.run.app/health
)
```

Confirm health still reports model version 1. Send a sample prediction and verify its structured log contains `jsonPayload.features.AMT_INCOME_TOTAL`. Upload the checked-in reference from the repository root once that field appears.

```bash
gcloud storage cp week1/reports/monitoring/drift_reference.json \
  gs://credit-risk-models-group3-513720/monitoring/drift_reference.json
```

## The implemented loop, end to end

Cloud Scheduler calls the private drift-check HTTP function each hour using OIDC. The function reads monitoring/drift_reference.json from the private bucket and structured prediction records from Cloud Logging for credit-risk-api. It computes feature PSI, missing shares and score PSI, then calls the implemented alerts function. At most 5,000 recent records are retrieved by the provided function; a higher-volume system would need pagination and window-completeness handling.

Every check writes monitoring/last_check.json. A sufficiently populated window with an alert emits a WARNING drift_alert event. When the six-hour cooldown permits, the function runs the retrain trigger against main and writes monitoring/state.json with the launch time and build ID. Cooldown records a launch, not successful retraining; inspect the build result separately.

The build first downloads training/features.parquet, training/store_extension.parquet and training/labels.parquet and discovers the API's current MODEL_BUCKET. The retrain step trains a challenger, compares fixed slices, runs model tests and the quality gate, records a decision, and writes a versioned bundle. The deploy step updates Cloud Run only when promote.txt exists. KEEP leaves the approved champion serving. The API identity reads the chosen private bundle on startup.

The deployed function identity was granted Logs Viewer, Cloud Build Editor, bucket Object Admin, and Service Account User on the build identity. The build identity needs bucket access, Cloud Run Developer, and permission to act as the API identity. The function identity also has roles/run.invoker on the drift-check Cloud Run service for authenticated Scheduler calls. Verify the actual identities and scope of grants; source code alone cannot establish those permissions.

A person can pause the scheduler, cancel an unwanted build before deployment, or use the [runbook](runbook.md) to restore an approved model folder. Preserve evidence and record any manual override. Keep the approved service, function and schedule running through grading once correctly deployed; do not disable them simply to reduce the final cost estimate.

## Changes for a real lender

Wait for mature repayment outcomes before using a drifted period as supervised training data. Require a human to approve promotions, investigate fairness and data-quality findings, and record reasons. Use canary traffic and automatic rollback criteria before full rollout. Deliver actionable incident notifications and reconcile logs with answered requests. Store immutable bundle checksums and dataset/feature-pipeline versions, evaluate calibration and subgroup uncertainty, and replace the simple cooldown state with concurrency-safe orchestration.

## Remaining submission verification

Preserve the original and second rehearsal receipts, alert details, and build result. Verify the serving model and run the tests, lint and full checker in the environment that contains the original challenger registry. Keep the API, function and hourly schedule running through grading.
