import raw from "./data/confirmation.json";

export type Run = { id: number; task: number; kind: number; model: number; input: number; output: number; used: number; guess: number; budget: number; before: number; band: number; source: number; held: boolean };

/** [plain name, what the agent is asked to do] in the order the data stores them. */
const TAGS = ["Sorting", "Coding", "Facts", "Q&A", "Ideas", "Math", "Summaries", "Tables"];
const KINDS: Record<string, [string, string]> = {
  classification: ["Sorting", "Put things into groups"],
  coding: ["Coding", "Write a short Python function"],
  extraction: ["Finding facts", "Pull details out of a passage"],
  grounded_qa: ["Answering questions", "Answer from a passage"],
  ideation: ["Ideas", "Suggest a list of ideas"],
  math: ["Math problems", "Solve a word problem"],
  summarization: ["Summaries", "Shorten a passage or a report"],
  tabular: ["Reading tables", "Check a claim against a table"],
};
export const kinds = raw.families.map((id, i) => ({ i, id, name: KINDS[id][0], about: KINDS[id][1], tag: TAGS[i] }));
export const MODELS = ["Smaller model (7B)", "Larger model (14B)"];
const SOURCE: Record<string, string> = { dolly: "Dolly", govreport: "GovReport", gsm8k: "GSM8K", humaneval: "HumanEval", mbpp: "MBPP", tabfact: "TabFact" };
export const sources = raw.sources.map((s) => SOURCE[s]);
export const asked = raw.tasks;
export const MARGIN = raw.margin;
export const limits = raw.limits;
export const devMiss = raw.development_mae;

export const RUNS: Run[] = raw.runs.map(([task, kind, model, , input, output, guess, budget, band, source, before], id) =>
  ({ id, task, kind, model, input, output, used: input + output, guess, budget, before, band, source, held: input + output <= budget }));

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const mean = (a: number[]) => sum(a) / a.length;
export const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const miss = (r: Run) => Math.abs(r.guess - r.used);
export const share = <T,>(a: T[], f: (x: T) => boolean) => a.filter(f).length / a.length;

type Metric = { mae: number; rmse: number; r2: number; bias: number; p90_absolute_error: number; tail_n: number; tail_mae: number; row_budget_coverage: number; joint_group_budget_coverage: number; mean_budget: number; n: number; groups: number };
export const metric = (stratum: string, label: string) => raw.metrics.find((m) => m.stratum === stratum && m.label === label) as unknown as Metric;
export const all = metric("all", "all");
export const models = [0, 1].map((m) => metric("model", raw.models[m]));

/** A task counts only if all four of its runs stayed inside. */
const byTask = new Map<number, Run[]>();
for (const r of RUNS) byTask.set(r.task, [...(byTask.get(r.task) ?? []), r]);
export const tasks = [...byTask.values()];
export const taskHeld = (t: Run[]) => t.every((r) => r.held);
export const tasksIn = tasks.filter(taskHeld).length;

/** 95% Wilson interval: how far a share could sit from the truth when it comes from n tasks. */
export function interval(k: number, n: number) {
  const z = 1.96, p = k / n, c = (p + (z * z) / 2 / n) / (1 + (z * z) / n), h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / 4 / n / n)) / (1 + (z * z) / n);
  return [c - h, c + h] as const;
}

export const kindStats = kinds.map((k) => {
  const runs = RUNS.filter((r) => r.kind === k.i), m = metric("family", k.id), n = m.groups, kept = Math.round(m.joint_group_budget_coverage * n);
  return { ...k, runs, n, kept, share: kept / n, range: interval(kept, n), miss: m.mae, r2: m.r2, used: mean(runs.map((r) => r.used)), typical: median(runs.map((r) => r.used)), budget: m.mean_budget, runShare: m.row_budget_coverage,
    byModel: [0, 1].map((i) => { const a = runs.filter((r) => r.model === i); return { miss: mean(a.map(miss)), held: share(a, (r) => r.held), used: mean(a.map((r) => r.used)) }; }) };
});

export const totals = {
  used: sum(RUNS.map((r) => r.used)), budget: sum(RUNS.map((r) => r.budget)),
  over: sum(RUNS.map((r) => Math.max(0, r.used - r.budget))), spare: sum(RUNS.map((r) => Math.max(0, r.budget - r.used))),
  read: sum(RUNS.map((r) => r.input)),
};
export const typicalMiss = median(RUNS.map(miss));
export const broken = RUNS.filter((r) => !r.held);

/** What a different safety margin would have done to these same runs. */
export function withMargin(extra: number) {
  let runs = 0, tokens = 0, held = 0;
  for (const t of tasks) {
    let ok = true;
    for (const r of t) { const b = Math.ceil(Math.max(1, r.before) * (1 + extra)); tokens += b; if (r.used <= b) runs++; else ok = false; }
    if (ok) held++;
  }
  return { runs: runs / RUNS.length, tasks: held / tasks.length, kept: held, tokens: tokens / RUNS.length };
}
/** What one limit for everybody would have done. */
export function withCap(cap: number) {
  return { runs: share(RUNS, (r) => r.used <= cap), tasks: share(tasks, (t) => t.every((r) => r.used <= cap)) };
}

/** Pairs that differ only in the random seed. */
export const twins = (() => {
  const seen = new Map<string, Run>(); let pairs = 0, same = 0;
  for (const r of RUNS) { const k = `${r.task}/${r.model}`, other = seen.get(k); if (other) { pairs++; if (other.input === r.input && other.output === r.output) same++; } else seen.set(k, r); }
  return { pairs, same };
})();

export const int = (n: number) => Math.round(n).toLocaleString("en-US");
export const pct = (n: number, d = 0) => `${(n * 100).toFixed(d)}%`;
export const short = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1000 ? `${+(n / 1000).toFixed(1)}K` : String(Math.round(n)));
