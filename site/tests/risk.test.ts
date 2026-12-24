import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { BATCHES, TEAM_RULES, featureName, judge, outcomes, policies, results } from "@/lib/risk";

const reports = new URL("../../week1/reports/", import.meta.url);
const saved = JSON.parse(readFileSync(new URL("retrain/outcomes.json", reports), "utf8"));

describe("batches", () => {
  it("rebuild the reported cost exactly from the coin counts", () => {
    for (const b of BATCHES) expect(policies(b)[0].cost).toBeCloseTo(b.cost, 10);
  });
  it("match the saved report", () => {
    expect(BATCHES[2].defaults).toBe(saved.batches["2"].real.n_default);
    expect(BATCHES[2].predicted).toBe(saved.batches["2"].real.mean_score);
  });
  it("account for every applicant", () => {
    for (const b of BATCHES) {
      const o = outcomes(b);
      expect(o.approvedRepaid + o.approvedDefaults + o.declinedRepaid + o.declinedDefaults).toBe(b.n);
      expect(Math.min(...Object.values(o))).toBeGreaterThan(0);
    }
  });
  it("show declining everyone beat the model in batch 2 only", () => {
    const beaten = BATCHES.map((b) => { const [m, , d] = policies(b); return d.cost < m.cost; });
    expect(beaten).toEqual([false, false, true]);
  });
});

describe("promotion rule", () => {
  it("agrees with the project's recorded decision", () => {
    expect(judge(TEAM_RULES).promote).toBe(results.decision.verdict === "promote");
    expect(judge(TEAM_RULES).checks.filter((c) => !c.pass).map((c) => c.key)).toEqual(["allowedFailures"]);
  });
  it("promotes once the one failed test is allowed", () => expect(judge({ ...TEAM_RULES, allowedFailures: 1 }).promote).toBe(true));
  it("keeps the old model under a stricter cost limit", () => expect(judge({ ...TEAM_RULES, allowedFailures: 1, maxCost: 0.5 }).promote).toBe(false));
});

it("names every feature in plain words and holds no applicant ids", () => {
  for (const f of [...results.importance, ...results.drift["1"], ...results.drift["2"]]) expect(featureName(f.feature)).not.toBe(f.feature);
  expect(JSON.stringify(results)).not.toMatch(/SK_ID/);
});
