# Individual reflection

Name: Soumith Vallapalli · Team: Group 3

## What I built

Throughout this project, I contributed to feature engineering, continuous integration, model deployment, production monitoring, and automated retraining. During Week 4, I worked on the quality gate and CI checks. During Week 5, I helped complete and verify the model deployment. In Week 6, I worked on recovering production prediction logs, validating monitoring results, and completing SHAP explanations and fairness analysis.

During Week 7, I trained and registered the challenger model using 5,436 applicants and implemented the champion/challenger decision logic. I also integrated the Wednesday starter files, implemented the drift alert function, configured alert thresholds, generated the drift reference, and tested the automated retraining pipeline locally. All 15 Monday and Wednesday implementation tests passed.

## The hardest problem I solved

One of the hardest problems I encountered was recovering incomplete production prediction logs during Week 6. Although both production batches returned 1,000 successful HTTP responses, the original logging export contained only 1,802 records. This affected the reliability of our monitoring and made it difficult to evaluate the model's actual production performance.

I worked on recovering the missing records and obtained a complete export containing 2,001 records. During Week 7, I also discovered that the outcomes pipeline was still using the older, incomplete file. After replacing it with the recovered logs, I successfully generated performance reports covering all 2,000 labeled production applicants.

In a future project, I would implement automated logging completeness checks earlier rather than discovering missing records during evaluation.

## Something I understand now that I did not in Week 1

Before this project, I mainly evaluated machine learning models based on metrics such as accuracy and AUC. I now understand that deploying a model requires considering business costs, fairness, statistical uncertainty, and behavioral tests.

Our Week 7 challenger achieved a slightly higher validation AUC and reduced the cost per applicant on the recent production slice from 0.736 to 0.704. However, the confidence intervals included zero, and the challenger triggered a strict unexpected pass on the income-directionality test. Consequently, our quality gate rejected promotion.

I also tested the automated retraining pipeline locally, which registered another challenger as version 3 but correctly retained champion version 1. This taught me that successful retraining does not necessarily mean deploying a new model. Sometimes, retaining the existing model is the appropriate decision until additional evidence becomes available.

## How the team worked

Our team divided responsibilities across model development, software implementation, monitoring, documentation, and cloud infrastructure. Working on separate Git branches allowed each member to contribute independently without directly modifying the protected main branch.

One challenge was coordinating tasks that depended on another member's work. Some integration tasks could not be completed until other components were ready. I addressed this during Week 7 by developing and testing the Wednesday automation on a separate branch.

In future team projects, I would establish earlier internal deadlines, communicate dependencies more clearly, and integrate completed changes more frequently. This would reduce last-minute integration difficulties and provide more time for end-to-end testing.