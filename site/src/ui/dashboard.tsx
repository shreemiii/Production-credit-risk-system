"use client";

import { useState } from "react";

import { BATCHES, COST_RATIO, featureName, outcomes, percent, policies, results, type Batch } from "@/lib/risk";
import { Picker, useTip } from "@/ui/bits";
import { GateLab } from "@/ui/gate";

const first = BATCHES[0];

export function Dashboard() {
  const [batch, setBatch] = useState<Batch>(BATCHES[2]);
  return (
    <div className="dash">
      <header className="page-head wide">
        <h1>Dashboard</h1>
        <p>Pick a batch. Everything down to the promotion gate follows it.</p>
      </header>
      <div className="dash-bar"><div className="wide"><Picker batch={batch} onPick={setBatch} /><span>{batch.key === "validation" ? "1,000 applicants held back before launch" : "1,000 applicants sent to the live service"}</span></div></div>
      <div className="wide panels">
        <Figures batch={batch} />
        <Decisions batch={batch} />
        <CostLab batch={batch} />
        <Drift batch={batch} />
        <Drivers />
        <section className="panel is-full" aria-labelledby="gate-title">
          <h2 id="gate-title">Would you have promoted the new model?</h2>
          <p className="lead">Retrained on 1,436 newer applicants, then compared with the old model. Move a rule and the gate answers.</p>
          <GateLab />
        </section>
        <Fairness />
        <Tables />
      </div>
    </div>
  );
}

function Figures({ batch }: { batch: Batch }) {
  const items = [
    { name: "Approved", value: batch.approved / batch.n, base: first.approved / first.n, show: (v: number) => percent(v), unit: "points" },
    { name: "Forecast to default", value: batch.predicted, base: first.predicted, show: (v: number) => percent(v), unit: "points" },
    { name: "Really defaulted", value: batch.defaults / batch.n, base: first.defaults / first.n, show: (v: number) => percent(v), unit: "points", bad: true },
    { name: "Cost per applicant", value: batch.cost, base: first.cost, show: (v: number) => v.toFixed(3), unit: "", bad: true },
    { name: "Ranking score (AUC)", value: batch.auc, base: first.auc, show: (v: number) => v.toFixed(3), unit: "" },
  ];
  return (
    <dl className="figures">
      {items.map((i) => {
        const change = i.value - i.base, size = i.unit ? Math.abs(change * 100).toFixed(1) : Math.abs(change).toFixed(3);
        return (
          <div key={i.name}>
            <dt>{i.name}</dt><dd>{i.show(i.value)}</dd>
            <dd className="change">{batch === first ? "The starting point" : Number(size) === 0 ? "Same as validation" : `${change > 0 ? "Up" : "Down"} ${size}${i.unit ? " points" : ""} since validation`}</dd>
          </div>
        );
      })}
    </dl>
  );
}

function Decisions({ batch }: { batch: Batch }) {
  const o = outcomes(batch), tip = useTip();
  const rows = [
    { name: "Approved", total: batch.approved, repaid: o.approvedRepaid, bad: o.approvedDefaults, good: "repaid", worse: "defaulted" },
    { name: "Declined", total: o.declined, repaid: o.declinedRepaid, bad: o.declinedDefaults, good: "would have repaid", worse: "would have defaulted" },
  ];
  return (
    <section className="panel is-five" aria-labelledby="decisions-title">
      <h2 id="decisions-title">What it decided</h2>
      <p className="lead">{o.approvedDefaults} of the {batch.approved} people it approved went on to default.</p>
      <div className="decisions">
        {rows.map((r) => (
          <div key={r.name}>
            <h3>{r.name}<b>{r.total}</b></h3>
            <div className="stack" style={{ width: `${(r.total / 750) * 100}%` }}>
              <i className="is-gold" style={{ flexGrow: r.repaid }} aria-label={`${r.repaid} ${r.good}`} role="img" {...tip.show(<><strong>{r.repaid} {r.good}</strong><span>{percent(r.repaid / r.total)} of the {r.name.toLowerCase()}</span></>)} />
              <i className="is-teal" style={{ flexGrow: r.bad }} aria-label={`${r.bad} ${r.worse}`} role="img" {...tip.show(<><strong>{r.bad} {r.worse}</strong><span>{percent(r.bad / r.total)} of the {r.name.toLowerCase()}</span></>)} />
            </div>
            <p>{r.repaid} {r.good}, {r.bad} {r.worse}</p>
          </div>
        ))}
      </div>
      <ul className="legend"><li><i className="is-gold" />Repaid</li><li><i className="is-teal" />Defaulted</li></ul>
      {tip.node}
    </section>
  );
}

function CostLab({ batch }: { batch: Batch }) {
  const [ratio, setRatio] = useState(COST_RATIO);
  const all = policies(batch, ratio), best = all.reduce((a, b) => (b.cost < a.cost ? b : a)), top = Math.max(...all.map((p) => p.cost));
  return (
    <section className="panel is-seven" id="cost" aria-labelledby="cost-title">
      <h2 id="cost-title">What a mistake costs</h2>
      <label className="ratio">
        <span>One default hurts as much as turning away <output>{ratio}</output> {ratio === 1 ? "person" : "people"} who would have repaid</span>
        <input type="range" min="1" max="30" value={ratio} onChange={(e) => setRatio(Number(e.target.value))} />
      </label>
      <ul className="bars">
        {all.map((p) => (
          <li key={p.key} data-best={p === best || undefined}>
            <span>{p.name}</span><div><i style={{ width: `${(p.cost / top) * 100}%` }} /></div><b>{p.cost.toFixed(3)}</b>
          </li>
        ))}
      </ul>
      <p className="finding" role="status">
        {best.key === "model" ? "Here the model is the cheapest choice." : `Here it would be cheaper to ${best.key === "approve" ? "approve everyone" : "decline everyone"} than to use the model.`}
        {ratio === COST_RATIO ? " This is the setting the team used." : ` The team used ${COST_RATIO}, and the model’s cutoff was chosen for that.`}
      </p>
    </section>
  );
}

function Drift({ batch }: { batch: Batch }) {
  const tip = useTip();
  const key = batch.key === "validation" ? "1" : batch.key as "1" | "2";
  const list = results.drift[key].slice(0, 8), alarm = 0.25, top = 0.7;
  const over = results.drift[key].filter((d) => d.psi >= alarm).length;
  return (
    <section className="panel is-seven" aria-labelledby="drift-title">
      <h2 id="drift-title">What changed about the applicants</h2>
      <p className="lead">
        {batch.key === "validation" ? "Validation is the baseline, so this shows batch 1. Nothing crossed the alarm line." : over ? `${over} of 20 inputs crossed the alarm line. The biggest: outside credit score 3 went missing for 53.5% of people, up from 20.0%.` : "None of the 20 inputs crossed the alarm line."}
      </p>
      <div className="drift">
        <p className="alarm-line" style={{ left: `calc(var(--name) + (100% - var(--name)) * ${alarm / top})` }}><span>Alarm at 0.25</span></p>
        <ul>
          {list.map((d) => (
            <li key={d.feature} data-over={d.psi >= alarm || undefined} {...tip.show(
              <><strong>{featureName(d.feature)}</strong><span>Shift {d.psi.toFixed(3)}</span>
                {d.missingBefore !== null && d.missingNow !== null ? <span>Missing: {percent(d.missingBefore)} before, {percent(d.missingNow)} now</span> : null}
                {d.meanBefore !== null && d.meanNow !== null && Math.abs(d.meanBefore) < 100 ? <span>Average: {d.meanBefore.toFixed(2)} before, {d.meanNow.toFixed(2)} now</span> : null}</>)}>
              <span>{featureName(d.feature)}</span><div><i style={{ width: `${Math.max(0.6, (d.psi / top) * 100)}%` }} /></div><b>{d.psi.toFixed(2)}</b>
            </li>
          ))}
        </ul>
      </div>
      <p className="note">Shift is the population stability index: 0 means the applicants look the same as in training. The 8 largest are shown.</p>
      {tip.node}
    </section>
  );
}

function Drivers() {
  const tip = useTip(), list = results.importance.slice(0, 8), top = list[0].value;
  const place = results.importance.findIndex((f) => f.feature === "CODE_GENDER") + 1;
  return (
    <section className="panel is-five" aria-labelledby="drivers-title">
      <h2 id="drivers-title">What the model listens to</h2>
      <p className="lead">Three outside credit scores matter most, and one of them is the score that went missing.</p>
      <ul className="bars is-tight">
        {list.map((f) => (
          <li key={f.feature} {...tip.show(<><strong>{featureName(f.feature)}</strong><span>Moves the risk score by {f.value.toFixed(3)} on average</span></>)}>
            <span>{featureName(f.feature)}</span><div><i style={{ width: `${(f.value / top) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
      <p className="note">The top 8 of 20 inputs. Gender is also an input, number {place} of 20.</p>
      {tip.node}
    </section>
  );
}

const GROUPS: Record<string, string> = { F: "Women", M: "Men" };

function Fairness() {
  const [by, setBy] = useState<"gender" | "age_band">("gender"), tip = useTip();
  const list = results.fairness[by], low = Math.min(...list.map((g) => g.approval)), high = Math.max(...list.map((g) => g.approval));
  return (
    <section className="panel is-seven" aria-labelledby="fair-title">
      <h2 id="fair-title">Who gets approved</h2>
      <p className="lead">{by === "gender" ? "Women were approved more often than men, and fewer of them defaulted (5.7% against 13.0%)." : "Older applicants were approved more often, and fewer of them defaulted (4.8% over 60 against 11.2% under 30)."} The approval gap is {((high - low) * 100).toFixed(1)} points.</p>
      <div className="segmented" role="group" aria-label="Compare by"><button type="button" aria-pressed={by === "gender"} onClick={() => setBy("gender")}>Gender</button><button type="button" aria-pressed={by === "age_band"} onClick={() => setBy("age_band")}>Age</button></div>
      <ul className="ranges">
        {list.map((g) => (
          <li key={g.group} {...tip.show(<><strong>{GROUPS[g.group] ?? g.group}: {percent(g.approval)} approved</strong><span>{g.n} people, {percent(g.defaultRate)} defaulted</span><span>{percent(g.wronglyDeclined)} of those who repaid were declined</span></>)}>
            <span>{GROUPS[g.group] ?? g.group}</span>
            <div><i className="reach" style={{ left: `${(g.low - 0.4) / 0.6 * 100}%`, width: `${(g.high - g.low) / 0.6 * 100}%` }} /><i className="point" style={{ left: `${(g.approval - 0.4) / 0.6 * 100}%` }} /></div>
            <b>{percent(g.approval)}</b>
          </li>
        ))}
        <li className="axis" aria-hidden="true"><span /><div>{[40, 60, 80, 100].map((v) => <em key={v} style={{ left: `${(v - 40) / 0.6}%` }}>{v}%</em>)}</div><b /></li>
      </ul>
      <p className="note">Validation applicants. Lines show the 95% range. Removing gender would not settle it: a small test model guessed gender from the other inputs far better than chance (AUC {results.proxyAuc.toFixed(2)}, where 0.50 is guessing).</p>
      {tip.node}
    </section>
  );
}

const TABLES: Record<string, string> = { application: "Application form only", "+bureau": "+ credit elsewhere", "+previous_application": "+ past applications", "+bureau_balance": "+ monthly balances", "+POS_CASH": "+ store and cash loans", "+installments": "+ payment history", "+credit_card": "+ card history", "+ratios": "+ ratios" };

function Tables() {
  const tip = useTip(), at = (v: number) => `${((v - 0.62) / 0.18) * 100}%`;
  return (
    <section className="panel is-five" aria-labelledby="tables-title">
      <h2 id="tables-title">What more data bought</h2>
      <p className="lead">Adding six more tables lifted the ranking score from {results.tables[0].auc.toFixed(2)} to {results.tables[6].auc.toFixed(2)}. The ranges overlap heavily, so some or all of that gain could be chance.</p>
      <ul className="ranges is-tight">
        {results.tables.map((t) => (
          <li key={t.name} {...tip.show(<><strong>{TABLES[t.name]}</strong><span>{t.features} inputs, score {t.auc.toFixed(3)}</span><span>95% range {t.low.toFixed(2)} to {t.high.toFixed(2)}</span></>)}>
            <span>{TABLES[t.name]}</span><div><i className="reach" style={{ left: at(t.low), width: `${((t.high - t.low) / 0.18) * 100}%` }} /><i className="point" style={{ left: at(t.auc) }} /></div><b>{t.auc.toFixed(3)}</b>
          </li>
        ))}
      </ul>
      {tip.node}
    </section>
  );
}
