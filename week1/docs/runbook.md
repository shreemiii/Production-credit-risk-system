# Runbook: credit-risk service (Week 7)

**Team:** Group 3 — Shreem, Soumith, Yousef  
**Cloud operations lead:** Yousef; contact the project team and course staff for unresolved incidents. No 24/7 staffed rotation exists for this academic prototype.  
**Google Cloud project:** `credit-risk-group3-513720`  
**Region:** `us-central1`  
**Service:** `credit-risk-api`  
**Service URL:** https://credit-risk-api-1007537952235.us-central1.run.app  
**Model bucket:** `gs://credit-risk-models-group3-513720`  
**Expected champion:** version 1, threshold 0.085, 20 features; decision KEEP.

> This runbook covers the existing live prototype and the planned automated monitoring loop. Check [automation.md](automation.md) for the actual deployed drift-check URL, scheduler job, retrain trigger, and finished build evidence. Do not assume an automation component is live until its entry is verified.

## Who and where

- [Cloud Run services](https://console.cloud.google.com/run?project=credit-risk-group3-513720) — API revisions, request metrics, logs and environment variables.
- [Logs Explorer](https://console.cloud.google.com/logs/query?project=credit-risk-group3-513720) — prediction records, errors and any emitted `drift_alert` event.
- [Cloud Build history](https://console.cloud.google.com/cloud-build/builds?project=credit-risk-group3-513720) — retrain build status and errors.
- [Cloud Storage buckets](https://console.cloud.google.com/storage/browser?project=credit-risk-group3-513720) — versioned model bundles and monitoring evidence.
- [Cloud Scheduler](https://console.cloud.google.com/cloudscheduler?project=credit-risk-group3-513720) — hourly check if deployment is complete.
- [Decision record](decision_record.md) — reason for keeping the current champion.

In Cloud Shell, initialize these variables each time a new session starts:

```bash
gcloud config set project credit-risk-group3-513720
PROJECT=credit-risk-group3-513720
REGION=us-central1
BUCKET=credit-risk-models-group3-513720
URL=https://credit-risk-api-1007537952235.us-central1.run.app
```

### First check for any incident

```bash
curl -fsS "$URL/health"
curl -fsS "$URL/model-info"
gcloud run services describe credit-risk-api --region="$REGION" \
  --format='value(status.latestReadyRevisionName,status.url)'
```

**Expected:** health `ok`, model loaded, and `/model-info` reporting version `1`, threshold `0.085`, and the expected features. If an endpoint fails, continue with Section 2.

## 1. A drift alert fires

1. Open Logs Explorer. Search the last hour for the drift-check function's entries, including `drift_alert` where that event is emitted. Check the corresponding `last_check.json` object in the bucket if automation has created one.
2. Check the observed request count and window. The configured thresholds are `psi_alert: 0.25`, `missing_increase: 0.10`, `score_psi_alert: 0.10`, `min_requests: 1000`, `window_minutes: 60`, and `cooldown_hours: 6`. Extra monitored features include `EXT_SOURCE_3` and `CREDIT_INCOME_RATIO`. The small academic traffic volume may not produce 1,000 requests in a typical hour; a low count can make the check inconclusive.
3. Determine **which** features drifted, their PSI values, whether missingness increased, and whether scores or approvals shifted. Compare with `reports/monitoring/summary.json`. In Week 6 Batch 2, `EXT_SOURCE_3` PSI was approximately 0.5345 and its missingness rose to 53.5%; `CREDIT_INCOME_RATIO` PSI was about 0.2605.
4. Identify whether this is an input-pipeline problem (missing columns, type conversion, sentinel values, batch formatting) or a genuine change in applicants. If the input is invalid, stop the defective batch and fix data processing **before** relying on retraining.
5. Check Cloud Build history if the drift function triggered retraining. A new model must remain a challenger until it passes the quality gate. The correct action can be KEEP even when drift is severe; drift is not permission to override a failed model test.
6. Tell the cloud owner and the rest of the team what changed, which batch was affected, and whether a build started. Record the issue in `docs/automation.md` or a PR/incident note, including links to logs and builds.

**If no drift event appears:** verify the drift-check function is deployed, Cloud Scheduler is enabled, the job targets the correct authenticated URL, log permissions are available, and the expected window has enough prediction requests. For raw-income alerts, confirm the current API logs contain `jsonPayload.features.AMT_INCOME_TOTAL` and the private bucket holds the updated reference.

## 2. The service is slow or failing

Use the actual Week 5 measured latency baseline and Cloud Run metrics to define a slowdown; do not invent an absolute p95 threshold. Investigate a sustained p95 increase, an elevated error rate, or unsuccessful `/health` requests.

```bash
curl -fsS "$URL/health"
curl -fsS "$URL/model-info"
gcloud run services describe credit-risk-api --region="$REGION" \
  --format='yaml(status, spec.template.spec.containers)'
gcloud run services logs read credit-risk-api --region="$REGION" --limit=50
```

- **Cold start or instance pressure:** Check request concurrency, instance count, CPU/memory and latency graphs in Cloud Run. Sudden traffic can cause queueing. Confirm the service is reaching ready state and stay within the approved resource budget.
- **Bad or incomplete model bundle:** Confirm the configured `MODEL_BUCKET` path and three expected files: `model.joblib`, `model_info.json`, `feature_store.parquet`.

```bash
gcloud storage ls "gs://$BUCKET/models/v1/"
```

- **Storage permission failure:** Look for HTTP 403 or `storage.objects.get` errors in Cloud Run logs. Verify the service identity can read the private model bucket; do not make the bucket public.
- **Incorrect model version:** Inspect `/model-info`; if it differs from the approved champion, use the rollback procedure below.
- **Application error:** Review the relevant traceback and the last deployment revision. Revert the offending change through the project's PR process; avoid hot-editing files or deleting production evidence.

## 3. A bad model is serving: roll back

**Approved target:** champion **v1**, unless a newer approved champion and its associated decision record have been established.

**In Cloud Shell:**

```bash
gcloud config set project credit-risk-group3-513720
REGION=us-central1
BUCKET=credit-risk-models-group3-513720
URL=https://credit-risk-api-1007537952235.us-central1.run.app

gcloud storage ls "gs://$BUCKET/models/v1/"
gcloud run services update credit-risk-api --region="$REGION" \
  --update-env-vars="MODEL_BUCKET=gs://$BUCKET/models/v1"

curl -fsS "$URL/model-info"
curl -fsS "$URL/health"
```

The model-folder listing must contain the three bundle files. Wait until Cloud Run reports a ready new revision and `/model-info` reports version `1`, threshold `0.085`. Confirm `/health` is healthy and inspect the ready revision and traffic routing in Cloud Run. If the update fails, read the service logs and confirm both bucket permissions and bundle completeness.

**Local alias/bundle reset if needed:** From the repository's `week1` directory, run `python run.py rollback --version 1`, then confirm local outputs and only upload an approved bundle if the cloud artifact must be restored. Do not overwrite approved cloud models casually.

**Practice evidence:** The Week 7 decision record documents a **29-second same-version Cloud Run restart and verification**. Because the team kept v1 and did not serve v2, that measurement is **not** evidence of a v2-to-v1 rollback. Record a genuine cross-version rollback time separately if one is performed.

## 4. After an incident

Record the UTC time, operator, service revision, active model and threshold, affected request window, symptoms, logs/build links, checks run, decision and owner. Note whether data was corrupted, whether a challenger was promoted, how service was restored, and how long the incident lasted. Link the follow-up issue or PR and add preventive tests or alerts. Never paste applicant data, tokens, service-account keys, or private logs into a public issue.

Useful evidence and procedures: [automation.md](automation.md), [decision_record.md](decision_record.md), [cloud_shell_week7.md](cloud_shell_week7.md), and [monitoring_report.md](monitoring_report.md).
