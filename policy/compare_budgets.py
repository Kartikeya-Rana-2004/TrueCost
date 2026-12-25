"""Is a predicted budget worth it, or would one cap for everybody do?

Three ways to set a limit before a run starts. Each picks its limits from the 450 calibration
tasks with the same rule (nine tasks in ten should fit, counting a task only if all four of its
runs fit) and is then scored on the 450 confirmation tasks.

    one cap      the same limit for every run
    by kind      one limit for each of the eight kinds of task
    truecost     the frozen quantile model times its frozen correction

The frozen models and the original evaluation are not touched. This comparison was added after
that evaluation, so read it as a description of these tasks, not as a second final test.

    python policy/compare_budgets.py
"""
import csv
import json
import math
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / "ml_work"
TARGET = 0.9


def rows(path):
    with open(path, encoding="utf8", newline="") as f:
        return [{**r, "total_tokens": int(r["total_tokens"]), "base_q90_budget": float(r["base_q90_budget"])} for r in csv.DictReader(f)]


def worst_per_task(runs):
    worst = defaultdict(int)
    for r in runs:
        worst[r["group_id"]] = max(worst[r["group_id"]], r["total_tokens"])
    return sorted(worst.values())


def limit(values, target=TARGET):
    """The rank the frozen calibration uses: the ceil((n + 1) * target)-th smallest."""
    return values[min(len(values), math.ceil((len(values) + 1) * target)) - 1]


def score(runs, caps):
    fits, all_fit = 0, defaultdict(lambda: True)
    for r, cap in zip(runs, caps):
        ok = r["total_tokens"] <= cap
        fits += ok
        all_fit[r["group_id"]] &= ok
    n = len(runs)
    return {"runs_inside": round(fits / n, 4), "tasks_inside": round(sum(all_fit.values()) / len(all_fit), 4),
            "tokens_reserved": round(sum(caps) / n), "tokens_reserved_and_unused": round(sum(max(0, c - r["total_tokens"]) for r, c in zip(runs, caps)) / n)}


def compare(calibration, confirmation, multiplier):
    flat = limit(worst_per_task(calibration))
    kinds = sorted({r["family"] for r in calibration})
    by_kind = {k: limit(worst_per_task([r for r in calibration if r["family"] == k])) for k in kinds}
    return {"one_cap": {"cap": flat, **score(confirmation, [flat] * len(confirmation))},
            "by_kind": {"caps": by_kind, **score(confirmation, [by_kind[r["family"]] for r in confirmation])},
            "truecost": score(confirmation, [math.ceil(max(1, r["base_q90_budget"]) * multiplier) for r in confirmation])}


def load():
    multiplier = json.loads((WORK / "official_calibration/calibration_parameters.json").read_text())["budget_multiplier"]
    return rows(WORK / "official_calibration/calibration_predictions.csv"), rows(WORK / "confirmation_evaluation/confirmation_predictions.csv"), multiplier


if __name__ == "__main__":
    calibration, confirmation, multiplier = load()
    report = {"target_tasks_inside": TARGET, "tokens_used": round(sum(r["total_tokens"] for r in confirmation) / len(confirmation)), **compare(calibration, confirmation, multiplier)}
    (ROOT / "policy/results.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf8")
    print(json.dumps(report, indent=2))
