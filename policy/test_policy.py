import json
from pathlib import Path
import unittest
from compare_budgets import compare, limit, load, score, worst_per_task

SAVED = json.loads((Path(__file__).parent / "results.json").read_text())


class PolicyTests(unittest.TestCase):
    def test_truecost_matches_the_frozen_evaluation(self):
        calibration, confirmation, multiplier = load()
        r = compare(calibration, confirmation, multiplier)
        self.assertEqual((r["truecost"]["runs_inside"], r["truecost"]["tasks_inside"], r["truecost"]["tokens_reserved"]), (0.9533, 0.9156, 2593))
        self.assertEqual({k: SAVED[k] for k in r}, r)

    def test_limits_come_from_other_tasks(self):
        calibration, confirmation, _ = load()
        self.assertFalse({r["group_id"] for r in calibration} & {r["group_id"] for r in confirmation})

    def test_rank_is_the_frozen_one(self):
        self.assertEqual(limit(list(range(1, 451))), 406)
        self.assertEqual(limit([1, 2, 3]), 3)

    def test_a_task_counts_only_if_every_run_fits(self):
        runs = [{"group_id": "a", "total_tokens": 10}, {"group_id": "a", "total_tokens": 30}, {"group_id": "b", "total_tokens": 5}]
        self.assertEqual(worst_per_task(runs), [5, 30])
        self.assertEqual(score(runs, [20, 20, 20]), {"runs_inside": 0.6667, "tasks_inside": 0.5, "tokens_reserved": 20, "tokens_reserved_and_unused": 8})


if __name__ == "__main__":
    unittest.main()
