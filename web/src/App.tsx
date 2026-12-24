import { useEffect, useMemo, useRef, useState } from "react";
import { SegmentedControl } from "@/components/affectui/segmented-control";
import { Select } from "@/components/affectui/select";
import { ToolCallCard } from "@/components/affectui/tool-call-card";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { Footer, Header, int, pct, repo, Section } from "@/ui/kit";
import data from "./data/confirmation.json";

const REPO = "TrueCost";
type Run = { id: number; group: number; family: number; model: number; seed: number; input: number; output: number; total: number; point: number; budget: number; band: number; source: number; held: boolean };
const RUNS: Run[] = data.runs.map(([group, family, model, seed, input, output, point, budget, band, source], id) => ({ id, group, family, model, seed, input, output, total: input + output, point, budget, band, source, held: input + output <= budget }));
const FAMILY: Record<string, string> = { classification: "Classification", coding: "Coding", extraction: "Extraction", grounded_qa: "Question answering", ideation: "Ideation", math: "Math", summarization: "Summarization", tabular: "Table reasoning" };
const families = data.families.map((f, i) => ({ value: String(i), label: FAMILY[f] }));
const modelName = (i: number) => (data.models[i].endsWith("14b") ? "Qwen2.5-Coder 14B" : "Qwen2.5-Coder 7B");
const metric = (stratum: string, label: string) => data.metrics.find((m) => m.stratum === stratum && m.label === label)!;
const all = metric("all", "all");

const LO = Math.log10(100), HI = Math.log10(60000);
const x = (v: number) => (Math.log10(Math.max(100, v)) - LO) / (HI - LO);
const TICKS = [100, 300, 1000, 3000, 10000, 30000];
const short = (n: number) => (n >= 1000 ? `${n / 1000}K` : String(n));

/** Every run in the selection, sorted by size. Click or use the arrow keys. */
function RunStrip({ runs, run, onPick }: { runs: Run[]; run: Run; onPick: (r: Run) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [w, setW] = useState(0);
  const H = 190;
  const dots = useMemo(() => {
    const r = w < 600 ? 3.6 : 6, cols = new Map<number, number>();
    return runs.map((t) => {
      const cx = 8 + x(t.total) * (w - 16), slot = Math.round(cx / (r * 2 + 1));
      const n = cols.get(slot) ?? 0;
      cols.set(slot, n + 1);
      const row = n % Math.floor((H - 34) / (r * 2 + 1));
      return { t, cx: slot * (r * 2 + 1), cy: H - 32 - row * (r * 2 + 1), r };
    });
  }, [runs, w]);

  useEffect(() => {
    const el = canvas.current!;
    const watch = new ResizeObserver(() => setW(el.clientWidth));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (!w) return;
    const el = canvas.current!, dpr = Math.min(devicePixelRatio || 1, 2), css = getComputedStyle(el);
    el.width = w * dpr; el.height = H * dpr;
    const g = el.getContext("2d")!;
    g.scale(dpr, dpr);
    g.font = `15px ${css.fontFamily}`; g.textAlign = "center";
    for (const v of TICKS) {
      const tx = 8 + x(v) * (w - 16);
      g.fillStyle = css.getPropertyValue("--line"); g.fillRect(tx, 0, 1, H - 26);
      g.fillStyle = css.getPropertyValue("--soft"); g.fillText(short(v), Math.min(w - 16, Math.max(16, tx)), H - 6);
    }
    for (const d of dots) {
      g.fillStyle = css.getPropertyValue(d.t.held ? "--accent" : "--over");
      g.beginPath(); g.arc(d.cx, d.cy, d.r, 0, 7); g.fill();
    }
    const me = dots.find((d) => d.t.id === run.id);
    if (me) { g.strokeStyle = css.getPropertyValue("--ink"); g.lineWidth = 2.5; g.beginPath(); g.arc(me.cx, me.cy, me.r + 4, 0, 7); g.stroke(); }
  }, [dots, w, run]);

  const step = (by: number) => onPick(runs[Math.min(runs.length - 1, Math.max(0, runs.findIndex((r) => r.id === run.id) + by))]);
  return (
    <canvas ref={canvas} tabIndex={0} role="slider" aria-label="Runs ordered by tokens used" aria-valuemin={1} aria-valuemax={runs.length} aria-valuenow={runs.findIndex((r) => r.id === run.id) + 1}
      aria-valuetext={`${int(run.total)} tokens used, budget ${int(run.budget)}`} className="block w-full cursor-pointer touch-manipulation" style={{ height: H }}
      onClick={(e) => {
        const b = e.currentTarget.getBoundingClientRect(), mx = e.clientX - b.left, my = e.clientY - b.top;
        onPick(dots.reduce((a, d) => ((d.cx - mx) ** 2 + (d.cy - my) ** 2 < (a.cx - mx) ** 2 + (a.cy - my) ** 2 ? d : a)).t);
      }}
      onKeyDown={(e) => {
        const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 20, PageDown: -20 }[e.key];
        if (by) { e.preventDefault(); step(by); }
      }} />
  );
}

export default function App() {
  const [family, setFamily] = useState("1");
  const [model, setModel] = useState("0");
  const runs = useMemo(() => RUNS.filter((r) => r.family === Number(family) && r.model === Number(model)).sort((a, b) => a.total - b.total), [family, model]);
  const [picked, setPicked] = useState<number | null>(null);
  const run = runs.find((r) => r.id === picked) ?? runs[Math.floor(runs.length / 2)];
  const held = runs.filter((r) => r.held).length;

  const scale = Math.max(run.total, run.budget, run.point) * 1.08;
  const rows = [
    { label: "Predicted before the run", v: run.point, c: "var(--line-strong)" },
    { label: "Budget set before the run", v: run.budget, c: "var(--accent)" },
    { label: "Tokens the run used", v: run.total, c: run.held ? "var(--ink)" : "var(--over)" },
  ];
  const next = (over: boolean) => {
    const pool = runs.filter((r) => (over ? !r.held : true) && r.id !== run.id);
    if (pool.length) setPicked(pool[Math.floor(Math.random() * pool.length)].id);
  };
  const byFamily = data.families.map((f) => ({ ...metric("family", f), name: FAMILY[f] })).sort((a, b) => b.joint_group_budget_coverage! - a.joint_group_budget_coverage!);

  return (
    <div id="top" className="dark">
      <Header title="TrueCost" source={repo(REPO)} />
      <main>
        <div className="wrap pt-6">
          <h1 className="m-0 max-w-[17ch] text-[clamp(2.4rem,6.2vw,4.75rem)] leading-[1] font-semibold tracking-[-0.04em]">Set an AI agent’s token budget before it runs</h1>
          <p className="mt-5 mb-0 max-w-[52ch] text-[1.1875rem] text-(--soft)">TrueCost predicts how many tokens a task will use, then sets a limit. In a final test on {int(all.n!)} new runs, {pct(all.row_budget_coverage!, 1)} stayed within it.</p>
        </div>

        <section aria-label="Run explorer" className="wrap mt-10">
          <div className="rounded-[10px] bg-(--panel) p-4 sm:p-7">
            <div className="flex flex-wrap items-center gap-4">
              <div className="w-full sm:w-60"><Select size="lg" options={families} value={family} onChange={(v) => { setFamily(v); setPicked(null); }} /></div>
              <SegmentedControl aria-label="Model" size="lg" variant="tray" options={[{ value: "0", label: "7B model" }, { value: "1", label: "14B model" }]} value={model} onChange={(v) => { setModel(v); setPicked(null); }} />
              <p className="num m-0 text-(--soft)">{held} of {runs.length} runs stayed within budget</p>
            </div>
            <div className="mt-6"><RunStrip runs={runs} run={run} onPick={(r) => setPicked(r.id)} /></div>
            <div className="mt-1 flex flex-wrap justify-between gap-x-8 gap-y-1 text-base text-(--soft)">
              <span>Tokens used, log scale. Pick a dot to see its run.</span>
              <span className="flex gap-5"><span className="flex items-center gap-2"><i className="size-3 rounded-full bg-(--accent)" />Within budget</span><span className="flex items-center gap-2"><i className="size-3 rounded-full bg-(--over)" />Over budget</span></span>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-10 border-t pt-7 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
              <div aria-live="polite">
                <h2 className="m-0 text-[1.6rem] leading-tight font-semibold tracking-[-0.02em]" style={{ color: run.held ? undefined : "var(--over)" }}>
                  {run.held ? `Stayed within budget, with ${int(run.budget - run.total)} tokens to spare` : `Went over budget by ${int(run.total - run.budget)} tokens`}
                </h2>
                <div className="mt-5 grid gap-4">
                  {rows.map((r) => (
                    <div key={r.label}>
                      <div className="flex justify-between"><span>{r.label}</span><strong><AnimatedNumber value={r.v} duration={0.4} startOnView={false} /></strong></div>
                      <div className="mt-1 h-4 rounded-sm bg-(--bg)"><div className="h-full rounded-sm" style={{ width: `${(r.v / scale) * 100}%`, background: r.c, transition: "width 400ms cubic-bezier(0.16,1,0.3,1)" }} /></div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button type="button" className="btn btn-main" onClick={() => next(false)}>Show another run</button>
                  <button type="button" className="btn" disabled={held === runs.length} onClick={() => next(true)}>Show one over budget</button>
                </div>
              </div>
              <div>
                <h3 className="m-0 mb-3 text-lg font-semibold">Recorded run</h3>
                <ToolCallCard key={run.id} name={`${data.families[run.family]}_task`} defaultOpen openOnError status={run.held ? "success" : "error"} summary={`${int(run.total)} tokens`}
                  args={{ model: data.models[run.model], seed: run.seed, source: data.sources[run.source], size_band: data.bands[run.band] }}
                  result={{ input_tokens: run.input, output_tokens: run.output, total_tokens: run.total }}
                  error={run.held ? undefined : `Used ${int(run.total)} tokens. The budget was ${int(run.budget)}.`} />
              </div>
            </div>
          </div>
        </section>

        <Section title="Five kinds of task met the 90% target" lead="Each task ran four times: two models, two seeds. It passes only if all four runs stayed within budget. The line marks the 90% goal, which was set for all tasks together.">
          <ul className="m-0 grid list-none gap-3 p-0">
            {byFamily.map((f) => {
              const v = f.joint_group_budget_coverage!, ok = v >= 0.9 - 1e-9;
              return (
                <li key={f.name} className="grid grid-cols-[1fr_auto] items-center gap-x-5 sm:grid-cols-[12rem_1fr_9rem]">
                  <span>{f.name}</span>
                  <span className="relative order-3 col-span-2 h-7 bg-(--panel) sm:order-none sm:col-span-1">
                    <span className="absolute inset-y-0 left-0" style={{ width: pct(v, 2), background: ok ? "var(--accent)" : "var(--over)" }} />
                    <span className="absolute -inset-y-1.5 w-0.5 bg-(--ink)" style={{ left: "90%" }} />
                  </span>
                  <span className="num text-right"><strong>{pct(v, 1)}</strong> <span className="text-(--soft)">of {f.groups}</span></span>
                </li>
              );
            })}
          </ul>
          <p className="mt-6 max-w-[62ch]">Across all {all.groups} tasks, {pct(all.joint_group_budget_coverage!, 1)} passed. Table reasoning, coding and ideation fell short on their own.</p>
        </Section>

        <Section title="The predictions work much better for the larger model" lead="Average error is the typical gap between predicted and actual tokens. R² runs up to 1, where 1 is a perfect prediction.">
          <div className="grid gap-px overflow-hidden rounded-[10px] bg-(--line) md:grid-cols-2">
            {[1, 0].map((i) => {
              const m = metric("model", data.models[i]);
              return (
                <dl key={i} className="num m-0 grid grid-cols-2 gap-x-6 gap-y-5 bg-(--panel) p-6 sm:p-8">
                  <h3 className="col-span-2 m-0 text-xl font-semibold">{modelName(i)}</h3>
                  <div><dt className="text-(--soft)">Average error</dt><dd className="m-0 text-3xl font-semibold tracking-tight">{int(m.mae!)}</dd></div>
                  <div><dt className="text-(--soft)">R²</dt><dd className="m-0 text-3xl font-semibold tracking-tight">{m.r2!.toFixed(2)}</dd></div>
                  <div><dt className="text-(--soft)">Runs within budget</dt><dd className="m-0 text-3xl font-semibold tracking-tight">{pct(m.row_budget_coverage!, 1)}</dd></div>
                  <div><dt className="text-(--soft)">Average budget</dt><dd className="m-0 text-3xl font-semibold tracking-tight">{int(m.mean_budget!)}</dd></div>
                </dl>
              );
            })}
          </div>
          <p className="mt-6 max-w-[62ch]">Expensive runs are the hard part. On the {all.tail_n} runs that used at least 5,241 tokens, the average error was {int(all.tail_mae!)}, against {int(all.mae!)} overall.</p>
        </Section>

        <Section title="How it was tested" lead="The runs were collected on Penn State’s Roar cluster. The model was frozen before anyone looked at the final test.">
          <ol className="m-0 grid list-none gap-x-12 gap-y-8 p-0 md:grid-cols-2">
            <li><h3 className="m-0 text-lg font-semibold">Run the tasks</h3><p className="mt-1 text-(--soft)">A local agent worked through eight kinds of task with at most six model requests each. Failed runs stayed in the data if their token counts were complete.</p></li>
            <li><h3 className="m-0 text-lg font-semibold">Learn from 2,100 tasks</h3><p className="mt-1 text-(--soft)">The predictor sees only what is known before a run: the task type, its text, its size and the model.</p></li>
            <li><h3 className="m-0 text-lg font-semibold">Set the safety margin</h3><p className="mt-1 text-(--soft)">Another 450 tasks showed how far predictions miss. That raised every budget by 13.7%.</p></li>
            <li><h3 className="m-0 text-lg font-semibold">Test once</h3><p className="mt-1 text-(--soft)">The last 450 tasks, 1,800 runs, were used a single time. Those are the runs on this page.</p></li>
          </ol>
        </Section>

        <Section title="Where the results stop">
          <ul className="m-0 grid max-w-[66ch] list-disc gap-4 pl-5">
            <li>They cover two local models and one agent design. Other models and agents are untested.</li>
            <li>The study measured tokens. It didn’t measure price or energy.</li>
            <li>The campaign planned 12,000 runs. That’s its size, and not every run finished.</li>
          </ul>
          <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2"><a className="link" href={repo(REPO, "ml_work/FINAL_REPORT.md")}>Read the final report</a><a className="link" href={repo(REPO, "ml_work/confirmation_evaluation/confirmation_metrics.csv")}>See the raw metrics</a></p>
        </Section>
      </main>
      <Footer>TrueCost, Penn State DS 440 capstone. Project lead: Kartikeya Rana.</Footer>
    </div>
  );
}
