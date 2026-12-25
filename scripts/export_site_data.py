"""Export the frozen V1 confirmation results for the page.

The last number in each run is the budget model's guess before the safety margin, so the page can
show what other margins would have done. The export checks that guess times the frozen margin gives
the saved budget for every run.

Joins measured token counts to the predictions made before those runs, then
re-derives the headline metrics and refuses to write if they differ from
ml_work/confirmation_evaluation/confirmation_metrics.csv.
"""
import csv
import json
import math
import textwrap
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EVAL = ROOT / "ml_work" / "confirmation_evaluation"


def rows(path):
    with path.open(newline="", encoding="utf8") as f:
        return list(csv.DictReader(f))


def main():
    pred = rows(EVAL / "confirmation_predictions.csv")
    audited = {r["run_id"]: r for r in rows(ROOT / "ml_work" / "confirmation_input" / "confirmation_audited_runs.csv")}
    metrics = rows(EVAL / "confirmation_metrics.csv")
    families = sorted({r["family"] for r in pred})
    models = sorted({r["model"] for r in pred}, reverse=True)
    bands = sorted({r["size_band"] for r in audited.values()})
    sources = sorted({r["source_id"] for r in audited.values()})

    margin = json.loads((ROOT / "ml_work/official_calibration/calibration_parameters.json").read_text())["budget_multiplier"]
    runs, groups = [], defaultdict(list)
    gid = {}
    for r in pred:
        a = audited[r["run_id"]]
        assert a["total_tokens"] == r["total_tokens"]
        total, budget = int(r["total_tokens"]), int(float(r["upper_budget"]))
        before = round(float(r["base_q90_budget"]), 3)
        assert math.ceil(max(1, before) * margin) == budget
        g = gid.setdefault(r["group_id"], len(gid))
        groups[g].append(total <= budget)
        runs.append([g, families.index(r["family"]), models.index(r["model"]), int(r["seed"]), int(a["input_tokens"]),
                     int(a["output_tokens"]), round(float(r["point_prediction"])), budget,
                     bands.index(a["size_band"]), sources.index(a["source_id"]), before])

    overall = next(m for m in metrics if m["stratum"] == "all")
    held = sum(r[4] + r[5] <= r[7] for r in runs) / len(runs)
    joint = sum(all(v) for v in groups.values()) / len(groups)
    assert abs(held - float(overall["row_budget_coverage"])) < 1e-9
    assert abs(joint - float(overall["joint_group_budget_coverage"])) < 1e-9

    keep = ["n", "groups", "mae", "rmse", "r2", "bias", "p90_absolute_error", "tail_n", "tail_mae",
            "row_budget_coverage", "joint_group_budget_coverage", "mean_budget"]
    slim = [{"stratum": m["stratum"], "label": m["label"], **{k: float(m[k]) if m[k] else None for k in keep}} for m in metrics]
    ablation = [r for r in rows(ROOT / "ml_work/ablations/metrics.csv")]
    development = {kind: sum(float(r["mae"]) for r in ablation if r["model"] == kind) / 2 for kind in ("absolute_basic", "absolute_no_model")}
    asked = {t["group_id"]: textwrap.shorten(t["instruction"], 150, placeholder="...") for t in
             json.loads((ROOT / "ml_work/confirmation_input/confirmation_task_inputs.json").read_text(encoding="utf8"))}
    extra = {"tasks": [asked[g] for g in gid], "margin": margin, "limits": json.loads((ROOT / "policy/results.json").read_text()), "development_mae": development}
    out = ROOT / "web" / "src" / "data" / "confirmation.json"
    out.write_text(json.dumps({"families": families, "models": models, "bands": bands, "sources": sources, "runs": runs, "metrics": slim, **extra},
                              separators=(",", ":"), ensure_ascii=False), encoding="utf8")
    print(len(runs), "runs", len(groups), "groups", f"held {held:.4%} joint {joint:.4%}", families, models, bands, sources)


if __name__ == "__main__":
    main()
