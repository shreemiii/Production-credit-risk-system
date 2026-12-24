import results from "./results.json";

export type Batch = (typeof results.batches)[number];
export const BATCHES = results.batches;
export const TEAM = ["Shreem Dixit", "Soumith Vallapalli", "Yousef Qanadilo"];
export const REPOSITORY = "https://github.com/shreemiii/Production-credit-risk-system";
export { results };

/** Approving someone who defaults counts this many times as much as declining someone who would repay. */
export const COST_RATIO = 10;

export function outcomes(b: Batch) {
  const declined = b.n - b.approved;
  const declinedDefaults = b.defaults - b.approvedDefaults;
  return { approvedRepaid: b.approved - b.approvedDefaults, approvedDefaults: b.approvedDefaults, declinedRepaid: declined - declinedDefaults, declinedDefaults, declined };
}

/** Average cost per applicant for the model and for two rules that need no model at all. */
export function policies(b: Batch, ratio = COST_RATIO) {
  const o = outcomes(b);
  return [
    { key: "model", name: "Use the model", cost: (o.approvedDefaults * ratio + o.declinedRepaid) / b.n },
    { key: "approve", name: "Approve everyone", cost: (b.defaults * ratio) / b.n },
    { key: "decline", name: "Decline everyone", cost: (b.n - b.defaults) / b.n },
  ];
}

export type Rules = { minAuc: number; maxCost: number; maxDrop: number; allowedFailures: number; maxIncrease: number };
export const TEAM_RULES: Rules = { minAuc: 0.7, maxCost: 0.7, maxDrop: 0.02, allowedFailures: 0, maxIncrease: 0 };

/** The project's own promotion rule (week1/src/champion.py), applied to the saved comparison. */
export function judge(rules: Rules) {
  const { validation, recent } = results.comparison;
  const drop = validation.champion.auc - validation.challenger.auc;
  const increase = recent.challenger.cost - recent.champion.cost;
  const failed = results.decision.failedTests;
  const checks = [
    { key: "minAuc", name: "Ranks applicants well enough", detail: `Ranking score ${validation.challenger.auc.toFixed(3)}, needs at least ${rules.minAuc.toFixed(2)}`, pass: validation.challenger.auc >= rules.minAuc },
    { key: "maxCost", name: "Costs little enough", detail: `Cost ${validation.challenger.cost.toFixed(3)}, allowed up to ${rules.maxCost.toFixed(2)}`, pass: validation.challenger.cost <= rules.maxCost },
    { key: "maxDrop", name: "No worse at ranking than the current model", detail: drop > 0 ? `Dropped ${drop.toFixed(3)}, allowed ${rules.maxDrop.toFixed(3)}` : `Improved by ${(-drop).toFixed(3)}`, pass: drop <= rules.maxDrop },
    { key: "allowedFailures", name: "Passes the behavior tests", detail: `${failed} failed, ${rules.allowedFailures} allowed`, pass: failed <= rules.allowedFailures },
    { key: "maxIncrease", name: "No more costly on recent applicants", detail: increase > 0 ? `Cost rose ${increase.toFixed(3)}, allowed ${rules.maxIncrease.toFixed(3)}` : `Cost fell by ${(-increase).toFixed(3)}`, pass: increase <= rules.maxIncrease },
  ];
  return { checks, promote: checks.every((c) => c.pass) };
}

const NAMES: Record<string, string> = {
  EXT_SOURCE_1: "Outside credit score 1", EXT_SOURCE_2: "Outside credit score 2", EXT_SOURCE_3: "Outside credit score 3",
  DAYS_EMPLOYED: "Time in current job", INST_LATE_SHARE: "Share of payments made late", PREV_REFUSED_RATE: "Past applications refused",
  OWN_CAR_AGE: "Age of car", NAME_EDUCATION_TYPE: "Education", POS_COMPLETED_SHARE: "Past loans completed",
  YEARS_BEGINEXPLUATATION_MEDI: "Age of building", BUREAU_DAYS_CREDIT_MAX: "Newest credit elsewhere", CC_DRAWINGS_MEAN: "Card withdrawals",
  DAYS_BIRTH: "Age", CODE_GENDER: "Gender", AMT_GOODS_PRICE: "Price of goods", CREDIT_INCOME_RATIO: "Loan size compared with income",
  ELEVATORS_AVG: "Elevators in building", FLAG_PHONE: "Gave a home phone", NAME_HOUSING_TYPE: "Housing type", PREV_AMT_CREDIT_MEAN: "Past loan size",
};
export const featureName = (key: string) => NAMES[key] ?? key;
export const percent = (x: number, digits = 1) => `${(x * 100).toFixed(digits)}%`;
