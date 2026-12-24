# Production Credit Risk

**What happens to a credit model after launch.** A complete machine learning system that predicts loan defaults, watches itself in use, and makes every new model earn its place.

### [Open the live site](https://production-credit-risk.onrender.com) · [Dashboard](https://production-credit-risk.onrender.com/dashboard/)

[![Every coin is one loan applicant: gold repaid, turquoise defaulted](docs/images/home.jpg)](https://production-credit-risk.onrender.com)

A group project by Shreem Dixit, Soumith Vallapalli and Yousef Qanadilo.

## What we found

- **The forecast barely moved, but the losses did.** In the second batch the model expected 9.2% of applicants to default. 16.0% did.
- **The model cost more than having no model.** In that batch it cost 0.900 per applicant. Declining everyone would have cost 0.840.
- **The data gave a warning.** One of the model's three most important inputs went missing for 53.5% of applicants, up from 20.0%.
- **The new model was not promoted.** A retrained model passed four of five checks and failed one behavior test, so the old model stayed.

Cost counts approving someone who defaults as 10 times worse than declining someone who would have repaid.

| | |
|---|---|
| ![Dashboard with a batch picker, decisions and costs](docs/images/dashboard.jpg) | ![What changed about the applicants, and what the model listens to](docs/images/drift.jpg) |
| ![Set the promotion rules and see whether the new model gets through](docs/images/gate.jpg) | ![Approval rates by gender and age, and what each data table added](docs/images/fairness.jpg) |

## Results

| | Validation | Batch 1 | Batch 2 |
|---|---:|---:|---:|
| Applicants | 1,000 | 1,000 | 1,000 |
| Expected to default | 8.1% | 9.0% | 9.2% |
| Really defaulted | 8.1% | 10.0% | 16.0% |
| Approved | 74.7% | 72.1% | 68.8% |
| Cost per applicant | 0.524 | 0.652 | 0.900 |
| Ranking score (ROC AUC) | 0.746 | 0.735 | 0.700 |

The full story is in the [final report](week1/docs/final_report.md), the [model card](week1/docs/model_card.md) and the [fairness analysis](week1/docs/fairness_analysis.md).

## How it works

```mermaid
flowchart LR
  A[Seven data tables] --> B[Features] --> C[Model + cost-based cutoff]
  C --> D{Tests and quality gate}
  D --> E[Live API on Cloud Run] --> F[Drift and outcome checks]
  F --> G[Retrained challenger] --> D
```

| Stage | Built with |
|---|---|
| Data and features | pandas, Pandera |
| Training and tracking | scikit-learn, Optuna, MLflow |
| Tests and quality gate | pytest, Ruff, Cloud Build |
| Serving | FastAPI, Docker, Google Cloud Run |
| Monitoring and fairness | Cloud Logging, Evidently, SHAP |
| Retraining | Cloud Scheduler, Cloud Build |
| Live site | Next.js, TypeScript, WebGL2 |

## Run it

**The site** needs Node.js 22 and nothing else:

```bash
cd site
npm ci
npm run dev
```

**The model** needs Python 3.11 and a Kaggle account that has accepted the [Home Credit competition rules](https://www.kaggle.com/competitions/home-credit-default-risk/rules):

```bash
cd week1
python run.py setup
source .venv/bin/activate
python run.py sample
python run.py all
```

`python run.py` lists every command. The [setup notes](week1/README.md) cover the data download.

## What's in the repo

| Folder | What you'll find |
|---|---|
| [`site`](site) | The live site. Its numbers come straight from `week1/reports` |
| [`week1/src`](week1/src) | Features, training, evaluation, fairness and retraining |
| [`week1/api`](week1/api) | The prediction service |
| [`week1/functions`](week1/functions) | The scheduled drift check |
| [`week1/config`](week1/config) | Costs, gate rules and alert settings |
| [`week1/reports`](week1/reports) | Every saved result |
| [`week1/docs`](week1/docs) | Reports, model card and runbook |
| [`week1/tests`](week1/tests) | Tests for the code, the data and the model |

## Limits

- The sample is small. Only 81 validation applicants defaulted, so the ranking score could plausibly be anywhere from 0.69 to 0.80.
- The live batches are historical applicants replayed through the service, not people applying today.
- The alarm on the model's scores gave results we could not explain, so the site leaves it out.
- Approval rates differ by gender and age, and both are inputs to the model. This is a student project and should not be used for real credit decisions.

Built for an MLOps course on its starter code. Applicant data stays off GitHub, as the Kaggle rules require.
