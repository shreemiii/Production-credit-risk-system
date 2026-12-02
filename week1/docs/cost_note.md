# Cost note

Team: Group 3 — Shreem, Soumith, Yousef. Intended project: credit-risk-group3-513720.
Period shown in supplied Billing → Reports screenshot: November 1–30, 2026.
Status: measured visible rows plus planning estimates; full project/service breakdown still requires confirmation.

## What we spent

The screenshot is grouped by service and shows the following values. It does not expose the project filter or every service row, so it cannot establish a complete project-only cost breakdown.

| Service | Usage cost | Savings | Subtotal | Evidence scope |
|---|---:|---:|---:|---|
| Cloud Run | $0.03 | -$0.03 | $0.00 | Visible row; API versus function charges are not separated. |
| Cloud Storage | $0.00 | $0.00 | $0.00 | Visible row, rounded to cents. |
| Cloud Build | Not visible | Not visible | Not verified | CI and any retraining builds. |
| Artifact Registry | Not visible | Not visible | Not verified | Stored API images. |
| Cloud Logging | Not visible | Not visible | Not verified | Prediction and operational logs. |
| Cloud Scheduler | Not visible | Not visible | Not verified | Hourly drift-check schedule if deployed. |
| Displayed account/report total | — | — | $0.00 | Summary for the selected report; project filter not visible. |

The summary shows $300.00 remaining out of $300.00 in free-trial credits and a $0.00 forecast. Its displayed savings do not identify their exact type, so we do not assume the $0.03 offset consumed promotional credits. A displayed $0.00 is not evidence of zero resource usage. Confirm the credit-risk project filter and obtain the complete table or CSV before treating these numbers as final project spend.

## What it would cost per month

For unchanged observed activity, the screenshot's monthly net forecast is $0.00. This is not a forecast for an unverified deployment of the full automated loop. A transparent planning scenario uses a 30-day month, 3,000 API calls, 1 vCPU and 1 GiB, one billed second per call, and no request overlap. At the published us-central1 request-based rates, gross API cost before free allowances is:

- CPU: 3,000 × $0.000024 = $0.072.
- Memory: 3,000 × $0.0000025 = $0.0075.
- Requests: 3,000 / 1,000,000 × $0.40 = $0.0012.
- Gross API subtotal: $0.0807, approximately $0.08.

If an hourly function uses an assumed 1 vCPU and 0.5 GiB for 10 billed seconds per invocation, 24 × 30 = 720 invocations cost approximately 720 × 10 × ($0.000024 + 0.5 × $0.0000025) + 720 / 1,000,000 × $0.40 = $0.1821 gross compute/request charges. That scenario therefore has about $0.26 in API/function gross charges, plus Scheduler, builds, storage, logging and networking. The durations are assumptions, not measured latency or runtime. An illustrative four retrains of ten build-minutes add 40 × the applicable build-minute price, plus any CI builds; use the actual builder and billing report to price them.

For a real lender at 10,000 applications per day, 10,000 × 30 = 300,000 monthly predictions. Under the same simplified one-second allocation, gross API cost is 300,000 × ($0.000024 + $0.0000025) + 300,000 / 1,000,000 × $0.40 = $8.07. This is an API-only scenario, not an all-in lender budget. A five-second runtime makes it $39.87. Request concurrency, cold starts and rounded billed time change the result. Eligible free allowances may reduce charges, but are shared across the billing account and must not be assumed available indefinitely.

API compute and log volume grow with traffic; a fixed hourly schedule is less traffic-sensitive. Retraining frequency, data size, log retention, external data vendors, security, availability requirements and staff can dominate the real system. The current evidence does not establish which service would be largest. Measure billed instance time, log bytes and build duration before forecasting production costs.

Pricing source, checked November 30, 2026: https://cloud.google.com/run/pricing . Rates above assume request-based billing; verify the deployed billing configuration. Other service rates and actual billed usage remain to be confirmed.

## How we kept it cheap

The recorded API deployment uses minimum instances 0 and maximum instances 2. Version-folder switching avoids rebuilding an image just to change a model. The configured six-hour retrain cooldown limits repeated launches; drift thresholds and a 1,000-request minimum reduce noisy retrain attempts. Keep the required service, function and schedule running until grades are out.

Verify the budget alert is configured; its presence is not established by this screenshot. In the planned loop, avoiding unnecessary retraining is a useful first optimization, but identify the largest measured line item before claiming the biggest saving. Retain only justified model images and logs under a documented policy, and do not remove grading evidence or disable required components to obtain a lower bill.
