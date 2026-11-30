# Individual reflection

**Name:** Shreem Dixit  
**Team:** Group 3 — Production Credit Risk System  
**Course:** MLOps, Fall 2026

## What I built

My contributions focused on making our credit-risk model easier to validate, understand, and operate as a complete system. In the earlier weeks, I helped with feature-table construction, running validation checks, testing the data pipeline, and coordinating the team's work on GitHub. I also worked with the reports that connected our model metrics to what the live service was actually doing. This helped me understand how every phase of the project depends on the quality of the previous one.

In Week 7, I set up the new starter files on a separate Git worktree to avoid accidentally modifying the completed Week 6 files. I ran the Monday tests, implemented the `performance()` function in `src/outcomes.py`, and checked that all three of its unit tests passed. The function calculates the default rate, mean risk score, AUC, expected cost, approval rate, and bad rate among approved applicants. I committed and pushed the change separately so the other team members could continue working on retraining and cloud deployment. I also helped organize the final documentation and submission workflow.

## The hardest problem I solved

The most frustrating problem for me was getting the production outcome analysis to run in a clean Week 7 workspace. The initial tests could not import MLflow and Optuna. After installing the dependencies, the expected unfinished-function tests ran successfully. Then the outcomes command failed because the new worktree did not contain several private local artifacts: the prediction logs, labels, model bundle, feature table, and production batches. Instead of rebuilding everything or committing private data into GitHub, I traced each missing path and copied the necessary artifacts from our original project workspace.

I learned another important lesson when the first outcome report ran successfully but used an older, incomplete prediction export. It only covered 885 and 916 applicants rather than the full 1,000 in each batch. A program completing without errors does not mean its evidence is complete. We needed the recovered Week 6 logs and regenerated reports before treating the results as final. In the future, I would create a reproducible local setup checklist and a data-completeness check before running downstream analysis.

## Something I understand now that I did not in Week 1

I used to think that evaluating an ML model mostly meant checking AUC and accuracy. This project taught me why real decision costs and delayed labels matter. In Batch 2, the average predicted risk was about 9.2%, but the actual default rate was 16.0%, and expected cost increased to 0.900 per applicant. A monitoring dashboard could not tell us that story until the outcomes arrived. I also learned why a challenger should not automatically replace a working model: even when it seems better on one slice, the quality gate may reveal a problem requiring investigation.

## How the team worked

We divided the work into data analysis, modeling, and Google Cloud operations, then coordinated through commits and pull requests. Keeping changes on branches made it easier to work independently without overwriting one another. Our biggest coordination challenge was making sure local files, cloud evidence, and generated reports reflected the same version of the system. I would improve future teamwork by agreeing earlier on file ownership, artifact handoffs, dependency versions, and one final integration checklist. Overall, I learned that production ML depends as much on reproducibility, clear responsibilities, and trustworthy evidence as on training a strong model.
