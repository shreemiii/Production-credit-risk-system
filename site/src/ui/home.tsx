"use client";

import Link from "next/link";
import { useState } from "react";

import { BATCHES, COST_RATIO, percent, policies, type Batch } from "@/lib/risk";
import { Coins } from "@/ui/coins";
import { GateLab } from "@/ui/gate";
import { Picker } from "@/ui/bits";

const SAYS: Record<string, string> = {
  validation: "Before launch, the model expected 8.1% to default. 8.1% did.",
  "1": "First live batch: it expected 9.0%, and 10.0% defaulted.",
  "2": "Second live batch: it still expected only 9.2%. This time 16.0% defaulted.",
};

export function Home() {
  const [batch, setBatch] = useState<Batch>(BATCHES[2]);
  const [model, , decline] = policies(BATCHES[2]);
  return (
    <>
      <section className="hero">
        <Coins batch={batch} />
        <div className="hero-text">
          <h1>The model said nothing had changed.</h1>
          <p>Every coin is one real loan applicant. Gold repaid. Turquoise defaulted. Switch batches and watch what our credit model missed.</p>
          <Link className="button is-primary" href="/dashboard/">Open the dashboard</Link>
        </div>
        <div className="hero-foot">
          <Picker batch={batch} onPick={setBatch} />
          <p aria-live="polite">{SAYS[batch.key]}</p>
          <ul className="legend"><li><i className="is-gold" />Repaid</li><li><i className="is-teal" />Defaulted</li></ul>
        </div>
      </section>

      <section className="band paper split">
        <div>
          <h2>Its forecast barely moved. The losses did.</h2>
          <p>Between launch and the second batch, the model’s average forecast rose by about one point. Real defaults almost doubled. Anyone watching only the scores would have seen very little.</p>
        </div>
        <Lines />
      </section>

      <section className="band split is-wide-left">
        <div className="verdict-figure" aria-hidden="true">
          <p><b>{model.cost.toFixed(3)}</b><span>using the model</span></p>
          <p><b className="is-teal">{decline.cost.toFixed(3)}</b><span>declining everyone</span></p>
        </div>
        <div>
          <h2>In batch 2, saying no to everyone would have cost less</h2>
          <p>
            A default counts as {COST_RATIO} times worse than turning away someone who would have repaid. On that scale the model cost {model.cost.toFixed(3)} per applicant, and declining all 1,000 would have cost {decline.cost.toFixed(3)}.
            Nobody could see that until the real outcomes arrived.
          </p>
          <p><Link className="more" href="/dashboard/#cost">Try other costs in the dashboard</Link></p>
        </div>
      </section>

      <section className="band is-deep">
        <div className="band-head">
          <h2>A new model has to earn its place</h2>
          <p>The team retrained on the newer applicants. The new model had to clear five checks before replacing the old one. Change the rules and see whether you would have let it through.</p>
        </div>
        <GateLab />
      </section>

      <section className="band">
        <div className="band-head">
          <h2>The loop behind it</h2>
          <p>Each stage feeds the next, and the last one leads back to the first.</p>
        </div>
        <Loop />
        <p><Link className="more" href="/method/">How each stage works, and what we would not trust yet</Link></p>
      </section>
    </>
  );
}

function Lines() {
  const W = 640, H = 330, x = (i: number) => 60 + i * 215, y = (v: number) => 285 - (v / 0.18) * 255;
  const path = (get: (b: Batch) => number) => BATCHES.map((b, i) => `${i ? "L" : "M"}${x(i)} ${y(get(b))}`).join("");
  const actual = (b: Batch) => b.defaults / b.n, predicted = (b: Batch) => b.predicted;
  return (
    <figure className="lines">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Predicted against actual default rate. Validation 8.1% and 8.1%. Batch 1 9.0% and 10.0%. Batch 2 9.2% and 16.0%.">
        {[0, 0.05, 0.1, 0.15].map((v) => <g key={v}><path d={`M44 ${y(v)}H${W}`} className="grid" /><text x="36" y={y(v) + 5} textAnchor="end">{v * 100}%</text></g>)}
        <path className="gap" d={`${path(actual)}${[...BATCHES].reverse().map((b, i) => `L${x(2 - i)} ${y(predicted(b))}`).join("")}Z`} />
        <path className="is-predicted" d={path(predicted)} /><path className="is-actual" d={path(actual)} />
        {BATCHES.map((b, i) => <g key={b.key}><circle className="is-predicted" cx={x(i)} cy={y(b.predicted)} r="6" />{i ? <circle className="is-actual" cx={x(i)} cy={y(actual(b))} r="6" /> : null}<text x={x(i)} y={H - 12} textAnchor={i ? "middle" : "start"} className="tick">{b.name}</text></g>)}
        <text className="name" x={x(2) + 16} y={y(0.16) - 12}>Actual</text><text className="value" x={x(2) + 16} y={y(0.16) + 20}>{percent(0.16)}</text>
        <text className="name" x={x(2) + 16} y={y(0.092) - 2}>Forecast</text><text className="value" x={x(2) + 16} y={y(0.092) + 30}>{percent(BATCHES[2].predicted)}</text>
      </svg>
      <figcaption>Share of applicants who default</figcaption>
    </figure>
  );
}

const STAGES = [["Prepare", "Seven tables become one row per applicant"], ["Train", "Tuned and calibrated, with a cost-based cutoff"], ["Check", "Tests and a quality gate on every change"], ["Serve", "A live API on Google Cloud"], ["Watch", "Compare new applicants with the old ones"], ["Retrain", "A challenger meets the current model"]];

function Loop() {
  return (
    <div className="loop">
      <svg viewBox="0 0 1200 150" preserveAspectRatio="none" aria-hidden="true">
        <path id="track" d="M20 75C120 75 110 25 200 25S300 125 400 125 500 25 600 25 700 125 800 125 900 25 1000 25 1100 75 1180 75" />
        <path className="spark" d="M20 75C120 75 110 25 200 25S300 125 400 125 500 25 600 25 700 125 800 125 900 25 1000 25 1100 75 1180 75" pathLength="100" />
      </svg>
      <ol>{STAGES.map(([name, what]) => <li key={name}><h3>{name}</h3><p>{what}</p></li>)}</ol>
    </div>
  );
}
