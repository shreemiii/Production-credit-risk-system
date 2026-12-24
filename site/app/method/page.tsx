import type { Metadata } from "next";

import { REPOSITORY } from "@/lib/risk";

export const metadata: Metadata = { title: "How it works", description: "The seven stages of the credit risk system, the tools behind each one, and the limits of what it shows." };

const STAGES = [
  ["Get the data ready", "A fixed sample of 5,000 applicants from the Home Credit data: 4,000 to learn from and 1,000 held back. Seven tables become one row per applicant, and every step is checked for mistakes such as duplicate people.", "pandas, Pandera"],
  ["Train the model", "59 recorded runs, from a simple baseline to a tuned gradient-boosted model with 20 inputs. Its scores are calibrated, so a 10% score should mean about 1 in 10 default.", "scikit-learn, Optuna, MLflow"],
  ["Choose a cutoff", "Approving a default counts as 10 times worse than declining someone who would have repaid. That cost puts the cutoff at 8.5% risk.", "A written cost rule"],
  ["Check every change", "Each code change runs the tests and a quality gate before it can be merged. A model that ranks worse or costs too much is stopped.", "pytest, Ruff, Cloud Build"],
  ["Serve it", "A live service answers with a risk score and a decision. Half of 100 test requests came back within 67 milliseconds.", "FastAPI, Docker, Cloud Run"],
  ["Watch it", "New applicants are compared with the training data. When the real outcomes arrive, the model is scored again on what it really cost.", "Cloud Logging, Evidently, SHAP"],
  ["Retrain it, carefully", "A new model is trained on newer applicants and compared with the current one. Going live takes a pass on every check, and a person makes the final move.", "Cloud Scheduler, Cloud Build"],
];

const LIMITS = [
  ["The sample is small", "Only 81 of the 1,000 validation applicants defaulted, so the ranking score of 0.746 could plausibly be anywhere from 0.69 to 0.80."],
  ["The new model was not clearly better or worse", "Its differences from the old one were all within the range of chance."],
  ["The live traffic was replayed", "The two batches are historical applicants sent to the service, not people applying today."],
  ["The score alarm needs work", "One drift measure, on the scores themselves, gave results the team could not explain. It is left out of this site until it is understood."],
  ["Fairness is measured, not solved", "Approval rates differ by gender and age, and both are inputs to the model. A real lender would need legal review and a way to appeal."],
];

export default function Page() {
  return (
    <>
      <header className="page-head wide"><h1>How it works</h1><p>Seven stages, from raw tables to a model that has to defend its job.</p></header>
      <ol className="stages wide">
        {STAGES.map(([name, text, tools], i) => <li key={name}><span className="coin-number" aria-hidden="true">{i + 1}</span><div><h2>{name}</h2><p>{text}</p></div><p className="tools">{tools}</p></li>)}
      </ol>
      <section className="band paper">
        <div className="band-head"><h2>What we would not trust yet</h2></div>
        <dl className="limits">{LIMITS.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}</dl>
        <p><a className="more" href={REPOSITORY}>Read the code and the full reports on GitHub</a></p>
      </section>
    </>
  );
}
