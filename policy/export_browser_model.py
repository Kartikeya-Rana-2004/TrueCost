"""Write the frozen models in a small format that a web page can run.

    python policy/export_browser_model.py --model truecost-model.bin [--runs runs.bin] [--cases cases.json]

Needs scikit-learn 1.8.0, the version the models were saved with. The two joblib files are read
and never changed; their hashes are checked first. Every number is stored exactly, so the page
gives the same prediction as Python.
"""
import argparse
import gzip
import hashlib
import json
from pathlib import Path
import struct
import sys

import joblib
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / "ml_work"
sys.path.insert(0, str(WORK))
from improve_predictions import CAT, task_features  # noqa: E402

LEAF = 255


def forest(model):
    """base, tree count, nodes per tree, then feature, left, right and value for every node."""
    trees = [t.nodes for (t,) in model._predictors]
    nodes = np.concatenate(trees)
    assert not nodes["is_categorical"].any() and max(map(len, trees)) < 256
    leaf = nodes["is_leaf"].astype(bool)
    feature = np.where(leaf, LEAF, nodes["feature_idx"]).astype("u1")
    value = np.where(leaf, nodes["value"], nodes["num_threshold"]).astype("<f8")
    return b"".join([struct.pack("<dI", float(model._baseline_prediction.ravel()[0]), len(trees)), bytes(len(t) for t in trees),
                     feature.tobytes(), nodes["left"].astype("u1").tobytes(), nodes["right"].astype("u1").tobytes(), value.tobytes()])


def frozen():
    params = json.loads((WORK / "official_calibration/calibration_parameters.json").read_text())
    models = {}
    for name, key in (("point", "point_sha256"), ("budget_uncalibrated", "budget_sha256")):
        path = WORK / f"selected_models/{name}.joblib"
        assert hashlib.sha256(path.read_bytes()).hexdigest() == params[key], f"{name} is not the frozen model"
        models[name] = joblib.load(path)
    return models["point"], models["budget_uncalibrated"], params["budget_multiplier"]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", type=Path, required=True)
    parser.add_argument("--runs", type=Path)
    parser.add_argument("--cases", type=Path, help="write the 450 confirmation tasks' features and predictions, without their texts")
    args = parser.parse_args()
    point, budget, multiplier = frozen()
    pre = point[0]
    head = {"columns": pre.get_feature_names_out().tolist(), "multiplier": multiplier}
    assert head["columns"] == budget[0].get_feature_names_out().tolist()
    text = json.dumps(head, separators=(",", ":")).encode()
    args.model.write_bytes(gzip.compress(struct.pack("<I", len(text)) + text + forest(point[-1]) + forest(budget[-1]), 9, mtime=0))

    tasks = json.loads((WORK / "confirmation_input/confirmation_task_inputs.json").read_text(encoding="utf8"))
    f = task_features(tasks).merge(pd.DataFrame([{k: t[k] for k in ("task_id", "family", "source_id", "size_band")} for t in tasks]), on="task_id", validate="one_to_one")
    if args.runs:
        d = pd.read_csv(WORK / "confirmation_evaluation/confirmation_predictions.csv")
        kinds, groups = sorted(d.family.unique()), {g: i for i, g in enumerate(d.group_id.unique())}
        parts = [d.family.map(kinds.index).astype("u1"), d.model.str.endswith("14b").astype("u1"), d.group_id.map(groups).astype("<u2"), d.total_tokens.astype("<u4"), d.base_q90_budget.astype("<f8")]
        args.runs.write_bytes(gzip.compress(b"".join(p.to_numpy().tobytes() for p in reversed(parts)), 9, mtime=0))
    if args.cases:
        nums = [c.removeprefix("num__") for c in head["columns"] if c.startswith("num__")]
        out = {"numbers": nums, "tasks": []}
        both = {m: f.assign(model=m) for m in ("qwen2.5-coder:7b", "qwen2.5-coder:14b")}
        answers = {m: (point.predict(x), budget.predict(x)) for m, x in both.items()}
        for i, r in enumerate(f.to_dict("records")):
            out["tasks"].append({**{k: r[k] for k in CAT[:3]}, "x": [float(r[n]) for n in nums], "y": [[float(a[i]), float(b[i])] for a, b in answers.values()]})
        args.cases.write_text(json.dumps(out, separators=(",", ":")), encoding="utf8")
    print(f"{args.model} {args.model.stat().st_size:,} bytes")


if __name__ == "__main__":
    main()
