import { useMemo, useState } from "react";
import { Select } from "@/components/affectui/select";
import { Gauge } from "@/components/arc/gauge/gauge";
import { SlopeChart } from "@/components/arc/slope-chart/slope-chart";
import { type DataColumn, SortableDataTable } from "@/components/arc/sortable-data-table/sortable-data-table";
import { WaffleChart } from "@/components/arc/waffle-chart/waffle-chart";
import { MarginDial } from "@/components/bencho/MarginDial";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { RangeSlider } from "@/components/motion/range-slider";
import { all, asked, broken, devMiss, int, interval, kinds, kindStats, limits, MARGIN, models, pct, RUNS, share, short, tasks, tasksIn, totals, twins, typicalMiss, withCap, withMargin } from "./data";
import { Curve, Flow, Histogram, Reliability, Scatter, spreadOf, worst } from "./charts";
import { Dashboard } from "./Dashboard";
import { Shell } from "./Menu";
import { BLUE, file, GRAY, Key, ORANGE, Panel, PanelHead, PORTFOLIO, Read, REPLAY, REPO, Section } from "./ui/kit";
import "./page.css";

const example = RUNS.find((r) => asked[r.task].includes("best food to try in Singapore") && r.model === 1)!;
const near = broken.filter((r) => (r.used - r.budget) / r.budget <= 0.1).length;
const [taskLow, taskHigh] = interval(tasksIn, tasks.length);
const heavy = 5241;

export default function App() {
  return (
    <Shell>
      <main>
        <div className="wrap pt-32 sm:pt-40">
          <h1 tabIndex={-1} className="m-0 text-[clamp(2.1rem,4.4vw,3.25rem)] leading-[1.16] font-normal tracking-[-0.035em] outline-none">Meet TrueCost<br /><span className="text-[#929295]">Token budgets for AI agents</span></h1>
          <p className="mt-6 mb-0 max-w-[56ch] text-[1.125rem] text-(--soft)">AI agents read and write text in small chunks called tokens, and every token takes computing time. TrueCost predicts how many a job will need and sets a limit before it starts.</p>
          <p className="mt-9 mb-0 flex flex-wrap items-center gap-x-8 gap-y-3"><a className="btn btn-main" href="#results">See the results</a><a className="link inline-flex min-h-11 items-center" href={REPLAY}>Watch recorded runs</a><a className="link inline-flex min-h-11 items-center text-(--soft)" href="#words">What the words mean</a></p>
        </div>
        <div className="wrap mt-16 sm:mt-20"><Dashboard /></div>

        <OneRun />

        <Section id="results" title={`${tasksIn} of ${tasks.length} tasks stayed inside every budget`} lead={`TrueCost was tested once, on ${tasks.length} tasks it had never seen. Each ran four times: twice on each of two AI models. A task counts only if all four runs stayed inside their budgets, and the goal, set in advance, was 90%.`}>
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
            <Panel className="waffle"><PanelHead title="Each square is one task" />
              <WaffleChart label="Tasks in the final test" unit="tasks" rows={15} columns={30} decimals={1} data={[{ key: "in", label: "All four runs inside", value: tasksIn, color: BLUE }, { key: "out", label: "At least one run went over", value: tasks.length - tasksIn, color: ORANGE }]} />
            </Panel>
            <Panel className="grid content-center gap-8 sm:grid-cols-2 lg:grid-cols-1">
              <Gauge value={all.row_budget_coverage * 100} label="Runs inside budget" detail={`${int(RUNS.length - broken.length)} of ${int(RUNS.length)}, or ${pct(all.row_budget_coverage, 1)}`} />
              <Gauge value={all.joint_group_budget_coverage * 100} label="Tasks inside budget" detail={`${tasksIn} of ${tasks.length}, or ${pct(all.joint_group_budget_coverage, 1)}`} />
            </Panel>
          </div>
          <dl className="num mt-12 mb-0 grid gap-x-12 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [int(typicalMiss), "tokens is the middle miss. Half of all predictions landed closer than that."],
              [int(all.mae), "tokens is the average miss. A few very large misses pull it up."],
              [String(near), `of the ${broken.length} runs that went over did so by 10% or less.`],
              [`${pct(taskLow, 1)} to ${pct(taskHigh, 1)}`, `is the likely range for the task score, given that it rests on ${tasks.length} tasks. The goal sits inside it.`],
            ].map(([a, b]) => <div key={b}><dt className="text-[2rem] leading-tight tracking-[-0.03em]">{a}</dt><dd className="m-0 mt-1.5 text-(--soft)">{b}</dd></div>)}
          </dl>
        </Section>

        <Accuracy />

        <Section title="Some kinds of work are easier to budget than others" lead="The dot is the share of tasks that stayed inside. The gray bar is the range the true figure probably falls in, and it is wide where few tasks were tested. The thin line marks the 90% goal.">
          <Panel><Reliability /></Panel>
          <Read>Answering questions and summaries sit clearly above the line. Asking for ideas sits clearly below it. For the other five, the test is too small to say which side they belong on. The goal covered all tasks together, so no single kind was promised 90%.</Read>
        </Section>

        <TwoModels />
        <Savings />
        <Margin />

        <Section title="Running a task twice gave the same count" lead={`Every task ran twice on each model with a different random seed, the number that steers chance in an AI's answers. In ${twins.same === twins.pairs ? "all" : int(twins.same)} ${int(twins.pairs)} pairs, both runs read and wrote exactly the same number of tokens.`}>
          <Panel className="num grid items-center gap-8 md:grid-cols-2">
            <div aria-hidden className="grid gap-4">{[["First runs", 0], ["Second runs", 1]].map(([n]) => <div key={n} className="grid grid-cols-[6.5rem_1fr_3.5rem] items-center gap-3"><span className="text-(--soft)">{n}</span><span className="h-3 rounded-full bg-(--accent)" /><span className="text-right">{int(limits.tokens_used)}</span></div>)}<p className="m-0 text-(--soft)">Average tokens used per run</p></div>
            <p className="m-0 text-(--soft)">That makes the {int(RUNS.length)} runs {int(twins.pairs)} different results, each counted twice. The score by task is the fairer one to quote, because repeats can't inflate it. It also means this test says little about how much usage would swing from one run to the next.</p>
          </Panel>
        </Section>

        <Method />
        <Numbers />

        <Section title="Where the results stop">
          <ul className="m-0 grid max-w-[66ch] list-disc gap-4 pl-5 text-(--soft) marker:text-(--line-strong)">
            <li>The test covers two AI models running on local machines and one agent design, limited to six requests per run. Other models and agents are untested.</li>
            <li>The study measured tokens. It didn't measure price or energy, or whether the agent's answers were right.</li>
            <li>TrueCost still guesses low on average, by {int(-all.bias)} tokens, and the longest runs cause most of that.</li>
            <li>The project planned 12,000 runs in all, and not every run finished.</li>
          </ul>
          <p className="mt-8 mb-0 flex flex-wrap gap-x-7 gap-y-2"><a className="link" href={file("ml_work/FINAL_REPORT.md")}>Read the final report</a><a className="link" href={file("ml_work/confirmation_evaluation/confirmation_metrics.csv")}>Download the raw scores</a><a className="link" href={file("web/THIRD_PARTY.md")}>Design credits</a></p>
        </Section>
      </main>
      <footer className="wrap mt-32 flex flex-wrap items-baseline justify-between gap-x-10 gap-y-3 border-t py-9 text-(--soft)">
        <p className="m-0">Penn State DS 440 capstone. Project lead: Kartikeya Rana.</p>
        <p className="m-0 flex flex-wrap gap-x-6 gap-y-2"><a className="link" href={PORTFOLIO}>All my projects</a><a className="link" href={REPO}>Code</a><a className="link" href="https://linkedin.com/in/kartikeyarana2004">LinkedIn</a><a className="link" href="mailto:kartikeyarana2004@gmail.com">Email</a></p>
      </footer>
    </Shell>
  );
}

function OneRun() {
  const r = example, top = Math.max(r.budget, r.used) * 1.02;
  return (
    <Section title="How it works, on one real request">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-16">
        <div className="space-y-4 text-[1.0625rem] text-(--soft)">
          <p>Someone asks the agent: <span className="text-(--ink)">“{asked[r.task]}.”</span></p>
          <p>Before it starts, TrueCost looks at the kind of task, the wording and which AI model will run it. From those it predicts the most likely number of tokens.</p>
          <p>Then it makes a second, more careful estimate and adds a {pct(MARGIN - 1, 1)} safety margin. That becomes the budget. A team can use it to hold back enough capacity without holding back far too much.</p>
        </div>
        <Panel><div className="num grid gap-6">
          {([["Predicted before the run", r.guess, "#8b8e97"], ["Budget set before the run", r.budget, GRAY], ["Used by the run", r.used, BLUE]] as const).map(([name, v, c]) => (
            <div key={name}><p className="m-0 mb-2 flex justify-between"><span>{name}</span><span><AnimatedNumber value={v} duration={0.8} /></span></p><div className="h-3 rounded-full" style={{ width: pct(v / top, 2), background: c }} /></div>))}
        </div><Read>The prediction missed by <b>{int(Math.abs(r.guess - r.used))} tokens</b>, and the run finished with <b>{int(r.budget - r.used)}</b> left in its budget.</Read></Panel>
      </div>
    </Section>
  );
}

function Accuracy() {
  const [kind, setKind] = useState("-1");
  const big = useMemo(() => RUNS.filter((r) => r.used >= heavy), []);
  const off = share(RUNS, (r) => r.used / r.guess < 0.75 || r.used / r.guess > 1.25);
  const close = spreadOf.find((b) => b.name === "90% to 110%")!.runs;
  return (
    <Section id="accuracy" title="Most predictions land close, and a few miss badly" lead="A dot on the diagonal line was predicted exactly. Above it, the run used more than predicted. Below it, less.">
      <Panel>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4"><div className="w-full sm:w-64"><Select size="lg" aria-label="Kind of task to show" options={[{ value: "-1", label: "All kinds of task" }, ...kinds.map((k) => ({ value: String(k.i), label: k.name }))]} value={kind} onChange={(v) => setKind(v)} /></div><Key items={[["Stayed inside budget", BLUE], ["Went over", ORANGE]]} /></div>
        <Scatter kind={Number(kind)} />
      </Panel>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel><PanelHead title="Tokens used, compared with the prediction" note="100% would be a perfect prediction." /><Histogram />
          <Read><b>{pct(close / RUNS.length)}</b> of runs used within 10% of what was predicted. In {pct(off)} of runs the count was off by more than a quarter, in either direction.</Read></Panel>
        <Panel><PanelHead title="How few runs cause most of the error" note="Runs ranked from the worst miss to the best." />
          <Curve data={worst.curve} name="Share of all error" domain={[0, 100]} x={(v) => `${v}%`} y={(v) => `${Math.round(v)}%`} xLabel={(v) => `Worst ${v}% of runs`} mark={10} label="The worst tenth of runs causes about two thirds of all the error" />
          <Read>The worst 1% of runs cause <b>{pct(worst.at(0.01))}</b> of the total error, and the worst 10% cause <b>{pct(worst.at(0.1))}</b>.</Read></Panel>
      </div>
      <Read>Long runs are the hard part. On the {big.length} runs that used at least {int(heavy)} tokens, the average miss was {int(all.tail_mae)} tokens, against {int(all.mae)} overall. TrueCost can't yet tell in advance which tasks will run that long.</Read>
    </Section>
  );
}

function TwoModels() {
  const max = 1, min = 0.7;
  return (
    <Section title="The larger AI model is easier to predict" lead={`The tasks ran on two sizes of the same AI model, Qwen2.5-Coder. For the larger one the average miss was ${int(models[1].mae)} tokens. For the smaller one it was ${int(models[0].mae)}.`}>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Panel><PanelHead title="Average miss, in tokens" note="Lower is better. A line that falls means the larger model was easier to predict. Point at or tap one to name it." />
          <SlopeChart label="Average miss by kind of task" startLabel="Smaller" endLabel="Larger" highlightKey="coding" ranks={false} height={440} formatValue={int} data={kindStats.map((k) => ({ key: k.id, label: k.name, start: Math.round(k.byModel[0].miss), end: Math.round(k.byModel[1].miss) }))} /></Panel>
        <Panel><PanelHead title="Runs inside budget" note="A darker cell means more runs went over." />
          <table className="grid-table num"><thead><tr><th>Kind</th><th>Smaller</th><th>Larger</th></tr></thead><tbody>{kindStats.map((k) => <tr key={k.id}><th scope="row">{k.name}</th>{k.byModel.map((m, i) => { const t = Math.max(0, Math.min(1, (m.held - min) / (max - min))); return <td key={i} style={{ background: `color-mix(in oklab, #4a72ea ${Math.round(12 + t * 74)}%, #131314)` }}>{pct(m.held, 1)}</td>; })}</tr>)}</tbody></table></Panel>
      </div>
      <Read>The smaller model still stayed inside its budgets a little more often, {pct(models[0].row_budget_coverage, 1)} against {pct(models[1].row_budget_coverage, 1)}. It was given more room: {int(models[0].mean_budget)} tokens a run on average, against {int(models[1].mean_budget)}.</Read>
    </Section>
  );
}

function Savings() {
  const [cap, setCap] = useState(limits.truecost.tokens_reserved);
  const curve = useMemo(() => Array.from({ length: 81 }, (_, i) => ({ x: i * 200, y: Math.round(withCap(i * 200).runs * 1000) / 10 })), []);
  const now = withCap(cap), used = limits.tokens_used;
  const ways = [
    { name: "One limit for every run", v: limits.one_cap }, { name: "One limit for each kind of task", v: limits.by_kind }, { name: "TrueCost, a limit for each run", v: limits.truecost },
  ];
  const top = limits.one_cap.tokens_reserved;
  return (
    <Section id="savings" title={`TrueCost holds back ${pct(1 - limits.truecost.tokens_reserved / top)} fewer tokens than one fixed limit`} lead="The simple way to control an agent is to give every run the same limit. To keep nine tasks in ten inside, that limit has to be high enough for the long jobs, so the short ones hold back far more than they need.">
      <Panel><PanelHead title="Average tokens held back for each run" note="All three were set on the same 450 practice tasks, then scored on the test." />
        <div className="num grid gap-7">{ways.map((w, i) => (
          <div key={w.name}><p className="m-0 mb-2 flex flex-wrap justify-between gap-x-6"><span>{w.name}</span><span className="text-(--soft)"><span className="text-(--ink)">{int(w.v.tokens_reserved)}</span> held back, {pct(w.v.tasks_inside, 1)} of tasks inside</span></p>
            <div className="flex h-8 gap-0.5" style={{ width: pct(w.v.tokens_reserved / top, 2) }}><span className="rounded-l-[5px]" style={{ flex: w.v.tokens_reserved - w.v.tokens_reserved_and_unused, background: i === 2 ? BLUE : "#6c6f78" }} /><span className="rounded-r-[5px]" style={{ flex: w.v.tokens_reserved_and_unused, background: "#2b2c31" }} /></div></div>))}</div>
        <div className="mt-6"><Key items={[["Used", BLUE], ["Held back and not used", "#2b2c31"]]} /></div>
        <Read>A limit for each kind of task is the safest of the three, by {((limits.by_kind.tasks_inside - limits.truecost.tasks_inside) * 100).toFixed(1)} points, and holds back {pct(limits.by_kind.tokens_reserved / limits.truecost.tokens_reserved - 1)} more than TrueCost. This comparison was added after the final test, so read it as a description of these tasks.</Read>
      </Panel>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel><PanelHead title="Try one limit for everyone" note="Drag to choose a limit, and see how many runs would have fitted." />
          <div className="num mb-4 flex flex-wrap items-baseline justify-between gap-x-6"><span className="text-[2rem] tracking-[-0.03em]">{int(cap)} <span className="text-base tracking-normal text-(--soft)">tokens</span></span><span className="text-(--soft)"><span className="text-(--ink)">{pct(now.runs, 1)}</span> of runs fit</span></div>
          <RangeSlider value={cap} onValueChange={setCap} min={200} max={16000} step={1} showTicks={false} aria-label="One limit for every run" formatValueText={(v: number) => `${int(v)} tokens`} />
          <div className="mt-5"><Curve data={curve} name="Runs that fit" domain={[0, 16000]} x={short} y={(v) => `${Math.round(v)}%`} xLabel={(v) => `Limit of ${int(v)}`} mark={cap} label="Share of runs that fit under one shared limit" /></div>
          <Read>TrueCost held back {int(limits.truecost.tokens_reserved)} tokens a run on average and {pct(limits.truecost.runs_inside, 1)} of runs fitted. A single limit of that size fits {pct(withCap(limits.truecost.tokens_reserved).runs, 1)}.</Read></Panel>
        <Panel><PanelHead title="What a run is made of" note="Tokens an agent reads count as much here as tokens it writes." />
          <WaffleChart label="Tokens read and written" rows={10} columns={10} decimals={1} data={[{ key: "read", label: "Read by the agent", value: totals.read, color: BLUE }, { key: "write", label: "Written by the agent", value: totals.used - totals.read, color: "#8b8e97" }]} formatValue={(v) => int(v)} unit="tokens" />
          <Read>Across the test, agents read about six tokens for each one they wrote. An agent that makes several requests can read the same material again each time, which is why a long report costs so much more than a short question.</Read></Panel>
      </div>

      <Panel className="mt-5"><PanelHead title={`Where ${short(totals.budget)} reserved tokens went`} note="Each kind of task splits into tokens it used and tokens it left over." /><Flow />
        <Read>Summaries took the largest share because many of them start from a long government report. The {broken.length} runs that went over used another {int(totals.over)} tokens, which aren't drawn.</Read></Panel>
    </Section>
  );
}

function Margin() {
  const [extra, setExtra] = useState(Math.round((MARGIN - 1) * 1000));
  const curve = useMemo(() => Array.from({ length: 31 }, (_, i) => ({ x: i * 2, y: Math.round(withMargin(i * 0.02).tasks * 1000) / 10 })), []);
  const v = useMemo(() => withMargin(extra === Math.round((MARGIN - 1) * 1000) ? MARGIN - 1 : extra / 1000), [extra]), none = withMargin(0);
  return (
    <Section title="A bigger safety margin keeps more tasks inside and holds back more" lead={`TrueCost adds ${pct(MARGIN - 1, 1)} to every budget. That figure came from 450 practice tasks, before the final test. Turn the dial to see what another margin would have done on the test runs.`}>
      <Panel className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <div><MarginDial start={Math.round((MARGIN - 1) * 1000)} onChange={(m) => setExtra(Math.round(m))} />
          <dl className="num mt-7 mb-0 grid gap-2 border-t pt-5">{[["Tasks inside", `${pct(v.tasks, 1)} (${v.kept} of ${tasks.length})`], ["Runs inside", pct(v.runs, 1)], ["Held back per run", `${int(v.tokens)} tokens`]].map(([a, b]) => <div key={a} className="flex justify-between gap-4"><dt className="text-(--soft)">{a}</dt><dd className="m-0">{b}</dd></div>)}</dl></div>
        <Curve data={curve} name="Tasks inside" domain={[0, 60]} yDomain={[70, 100]} yTicks={[70, 80, 90, 100]} x={(n) => `${n}%`} y={(n) => `${Math.round(n)}%`} xLabel={(n) => `${n}% added`} mark={extra / 10} label="Share of tasks inside budget for each safety margin" />
      </Panel>
      <Read>With no margin, {pct(none.tasks, 1)} of tasks would have stayed inside. The margin costs {int(limits.truecost.tokens_reserved - none.tokens)} extra tokens a run and brings {tasksIn - none.kept} more tasks in.</Read>
    </Section>
  );
}

function Method() {
  const parts = [["Learning", 2100, "#8b8e97", "TrueCost studied these to learn how task and model affect token use."], ["Setting the margin", 450, "#55585f", "These showed how far its budgets fell short, which gave the 13.7%."], ["Final test", 450, "var(--accent)", "Used once, after everything was locked. Every chart on this page uses these."]] as const;
  return (
    <Section id="method" title="How it was tested" lead="A local agent worked through eight kinds of task on Penn State's Roar supercomputer. The 3,000 tasks were divided into three groups that never mixed.">
      <div className="flex h-16 gap-1" aria-hidden>{parts.map(([n, v, c]) => <span key={n} className="first:rounded-l-lg last:rounded-r-lg" style={{ flex: v, background: c }} />)}</div>
      <dl className="num mt-6 mb-0 grid gap-8 md:grid-cols-[2fr_1fr_1fr] md:gap-6">{parts.map(([n, v, c, t]) => <div key={n}><dt className="flex items-center gap-2.5 text-[1.125rem]"><i aria-hidden className="size-3 rounded-[3px]" style={{ background: c }} />{n}, {int(v)} tasks</dt><dd className="m-0 mt-1.5 max-w-[42ch] text-(--soft)">{t}</dd></div>)}</dl>
      <div className="mt-14 grid gap-5 lg:grid-cols-2">
        <Panel><PanelHead title="What it sees before a run" /><p className="m-0 text-(--soft)">The kind of task, where the task came from, its length, its wording and the AI model that will run it. It never sees anything that happens during the run. Failed runs stayed in the data as long as their token counts were complete.</p></Panel>
        <Panel><PanelHead title="Knowing the model matters" />
          <div className="num grid gap-4">{([["Told which model will run", devMiss.absolute_basic, BLUE], ["Not told", devMiss.absolute_no_model, "#6c6f78"]] as const).map(([n, v, c]) => <div key={n}><p className="m-0 mb-1.5 flex justify-between"><span>{n}</span><span>{int(v)}</span></p><div className="h-3 rounded-full" style={{ width: pct(v / devMiss.absolute_no_model, 1), background: c }} /></div>)}</div>
          <Read>Average miss in tokens during development, on the 2,100 learning tasks.</Read></Panel>
      </div>
    </Section>
  );
}

function Numbers() {
  type Row = { kind: string; tasks: number; used: number; budget: number; miss: number; runs: number; share: number; r2: number };
  const rows: Row[] = kindStats.map((k) => ({ kind: k.name, tasks: k.n, used: Math.round(k.used), budget: Math.round(k.budget), miss: Math.round(k.miss), runs: k.runShare, share: k.share, r2: k.r2 }));
  const p = (v: unknown) => pct(v as number, 1), n = (v: unknown) => int(v as number);
  const columns: DataColumn<Row>[] = [{ key: "kind", label: "Kind of task", sortable: true }, { key: "tasks", label: "Tasks", sortable: true, numeric: true }, { key: "used", label: "Average used", sortable: true, numeric: true, render: n }, { key: "budget", label: "Average budget", sortable: true, numeric: true, render: n }, { key: "miss", label: "Average miss", sortable: true, numeric: true, render: n }, { key: "runs", label: "Runs inside", sortable: true, numeric: true, render: p }, { key: "share", label: "Tasks inside", sortable: true, numeric: true, render: p }, { key: "r2", label: "R²", sortable: true, numeric: true, render: (v) => (v as number).toFixed(2) }];
  const words: [string, string][] = [
    ["Token", "A small chunk of text, often a short word or part of a longer one. AI models read and write in tokens, so counting them measures how much work a job takes."],
    ["Agent", "An AI model that can take several steps on its own to finish a job. The one tested here could make up to six requests to the model per task."],
    ["Budget", "The most tokens a run is expected to need. It is set above the prediction on purpose, because running out is worse than having some left."],
    ["Average miss", "The typical gap between the predicted and the real count, in tokens. Researchers call it mean absolute error."],
    ["R²", `A score for how well predictions track the real counts. A perfect set scores 1, always guessing the average scores 0, and anything below 0 is worse than that. TrueCost scores ${all.r2.toFixed(2)} overall, ${models[1].r2.toFixed(2)} on the larger model and ${models[0].r2.toFixed(2)} on the smaller.`],
    ["7B and 14B", "The size of an AI model, in billions of internal settings. The 14B model is twice the size of the 7B one."],
  ];
  const [open, setOpen] = useState<number | null>(0);
  return (
    <Section id="numbers" title="All the numbers" lead={<>Choose a column heading to sort. Averages are per run.<span className="md:hidden"> Swipe the table sideways for the rest.</span></>}>
      <div className="table-box"><SortableDataTable rows={rows} columns={columns} rowKey="kind" defaultSort={{ key: "share", direction: "desc" }} caption="Results for each kind of task" /></div>
      <div id="words" className="scroll-mt-24 pt-20"><h3 className="m-0 mb-6 text-[1.5rem] tracking-[-0.02em]">What the words mean</h3>
        {words.map(([w, t], i) => (
          <div key={w} className="more"><button type="button" aria-expanded={open === i} aria-controls={`word-${i}`} onClick={() => setOpen(open === i ? null : i)}>{w}<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 8l5 5 5-5" /></svg></button>
            <div id={`word-${i}`} className="fold" data-open={open === i || undefined}><div><p>{t}</p></div></div></div>))}</div>
    </Section>
  );
}
