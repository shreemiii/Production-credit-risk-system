"""Collect the project's saved results into the one file the site reads.

Run from anywhere: python site/scripts/build_results.py
Only totals and averages are copied. No applicant records and no applicant ids.
"""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
REPORTS = ROOT / "week1" / "reports"
OUT = ROOT / "site" / "src" / "lib" / "results.json"


def load(name):
    return json.loads((REPORTS / name).read_text())


def rows(name):
    with (REPORTS / name).open() as handle:
        return list(csv.DictReader(handle))


def number(text):
    return float(text) if text else None


def batch(key, name, values):
    approved = round(values["approval_rate"] * values["n"])
    approved_bad = round(values["bad_rate_approved"] * approved)
    return {
        "key": key, "name": name, "n": values["n"], "defaults": values["n_default"],
        "approved": approved, "approvedDefaults": approved_bad,
        "predicted": values["mean_score"], "auc": values["auc"], "cost": values["cost"],
    }


def main():
    outcomes, comparison = load("retrain/outcomes.json"), load("retrain/comparison.json")
    decision, fairness, auc = load("retrain/decision.json"), load("fairness/fairness.json"), load("auc_comparison.json")
    drift = {}
    for key in ("1", "2"):
        drift[key] = [
            {"feature": r["feature"], "psi": number(r["psi"]), "missingBefore": number(r["missing_ref"]),
             "missingNow": number(r["missing_cur"]), "meanBefore": number(r["mean_ref"]), "meanNow": number(r["mean_cur"])}
            for r in rows(f"monitoring/drift_batch{key}.csv")
        ]
    result = {
        "threshold": outcomes["threshold"],
        "batches": [
            batch("validation", "Validation", outcomes["validation"]),
            batch("1", "Batch 1", outcomes["batches"]["1"]["real"]),
            batch("2", "Batch 2", outcomes["batches"]["2"]["real"]),
        ],
        "drift": drift,
        "importance": [{"feature": r["feature"], "value": float(r["mean_abs_shap"])} for r in rows("explain/shap_global.csv")],
        "comparison": {part: {who: {k: comparison[part][who][k] for k in ("n", "auc", "cost", "approval_rate")}
                              for who in ("champion", "challenger")} for part in ("validation", "recent")},
        "decision": {"verdict": decision["decision"], "failedTests": decision["model_tests"]["failed"]},
        "fairness": {name: [{"group": g["group"], "n": g["n"], "approval": g["approval_rate"], "low": g["approval_rate_lo"],
                             "high": g["approval_rate_hi"], "defaultRate": g["default_rate"], "wronglyDeclined": g["fpr"]} for g in groups]
                     for name, groups in fairness["groups"].items()},
        "proxyAuc": fairness["proxy"]["auc"],
        "tables": [{"name": r["feature_set"], "features": r["n_features"], "auc": r["roc_auc"], "low": r["roc_auc_ci"][0], "high": r["roc_auc_ci"][1]}
                   for r in auc["results"]],
    }
    OUT.write_text(json.dumps(result, indent=1) + "\n")
    print(f"Wrote {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
