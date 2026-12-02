# Individual reflection

Name: Yousef Qanadilo · Team: Group 3

## What I built

My main responsibility in the later weeks was the cloud side of our credit-risk system. I worked through Cloud Shell authentication, model-bucket setup, the API service account's access, image deployment, and checking the running service. I also helped with CI documentation and the monitoring alerts and limitations. In Week 7, I copied the champion's three bundle files into models/v1/ and configured Cloud Run to load that folder. I practiced the same-version rollback procedure and verified that model-info still reported version 1. The update and verification took 29 seconds.

## The hardest problem I worked on

The missing prediction logs were the most difficult problem to investigate. Both batches returned successful HTTP responses, but the first structured export matched only 885 applicants from Batch 1 and 916 from Batch 2. That left 199 expected records missing. Increasing the export limit and checking again did not fix it. This showed me why repeating a command without learning anything new is not a useful debugging strategy.

We compared expected applicant IDs with the records we actually had and separated successful API responses from complete monitoring evidence. The team later reported recovery of all batch records. In the Week 7 rehearsal, I also recovered 159 intact prediction records from plain-text Cloud Logging entries, bringing that send to 1,000 unique request records. In a future system, I would build request-to-log reconciliation from the beginning, preserve raw exports, and check telemetry completeness before producing drift reports.

## Something I understand now that I did not in Week 1

A working prediction endpoint is only one part of a dependable model. The service also needs a reproducible bundle, a quality gate, monitoring, and a way back to a known version. Batch 2 made this concrete: its mean predicted risk barely moved while the released outcomes showed a much higher default rate and cost. Monitoring can reveal changing inputs, but it cannot establish prediction accuracy before outcomes arrive.

The challenger also taught me that a higher AUC does not automatically justify deployment. Our recorded decision was KEEP because the model-test gate failed. The income-directionality test unexpectedly passed under a strict expected-failure marker. That needs investigation and a reviewed decision about test expectations, rather than silently changing a rule to get a green result.

## Completing the cloud loop

I deployed the private drift-check function, configured its permissions, and connected an authenticated hourly schedule. The income-drift demo exposed missing original amounts in the feature store. After a teammate supplied them, I restored the supporting columns while validating that the existing model features stayed unchanged. A separate sequential rehearsal produced 1,000 structured records. The function detected score drift and automatically launched a retraining build that completed successfully. I still need the build's recorded model decision before claiming a promotion.

## How the team worked

Splitting implementation, reporting and cloud operations let us work in parallel. The difficult handoffs involved local model exports, the MLflow registry, cloud logs and evidence that could not safely be committed to GitHub. Working from my phone also made terminal operations harder. Next time I would agree on one checklist of required artifacts, their owners, and their storage locations, and share complete command blocks earlier. I would distinguish implemented code, successful local tests and verified cloud deployment so the team always knows what remains.
