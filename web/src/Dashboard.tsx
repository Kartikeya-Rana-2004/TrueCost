import { useMemo, useState } from "react";
import { SegmentedControl } from "@/components/affectui/segmented-control";
import { Select } from "@/components/affectui/select";
import { DashTrack } from "@/components/boardui/dash-track";
import { EvilBarChart } from "@/components/evilcharts/charts/recharts-bar-chart";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { asked, int, kinds, kindStats, MODELS, pct, type Run, RUNS, share, short, sources, tasks } from "./data";
import { usePhone } from "./ui/phone";
import { Key, BLUE, GRAY, ORANGE } from "./ui/kit";

const { Bar, Grid, Tooltip, XAxis, YAxis } = EvilBarChart;
const flat = (c: string[]) => ({ light: c, dark: c });
const series = {
  within: { label: "Used, inside budget", colors: flat(["var(--accent)", "color-mix(in oklab, var(--accent) 65%, var(--bg))"]) },
  over: { label: "Used, over budget", colors: flat(["var(--over)", "color-mix(in oklab, var(--over) 65%, var(--bg))"]) },
  budget: { label: "Budget", colors: flat(["var(--spare)", "var(--held)"]) },
};
type Row = { name: string; within?: number; over?: number; budget: number; run?: number; kind?: number };

/** Runs spread evenly from the smallest to the largest. */
const spread = (runs: Run[], n: number) => Array.from({ length: n }, (_, i) => runs[Math.round((i / (n - 1)) * (runs.length - 1))]);

export function Dashboard() {
  const [kind, setKind] = useState(-1), [model, setModel] = useState("all"), [picked, setPicked] = useState<number | null>(null);
  const runs = useMemo(() => RUNS.filter((r) => (kind < 0 || r.kind === kind) && (model === "all" || r.model === Number(model))).sort((a, b) => a.used - b.used), [kind, model]);
  const run = runs.find((r) => r.id === picked) ?? runs[Math.floor(runs.length * 0.62)];
  const held = runs.filter((r) => r.held).length;
  const rows: Row[] = useMemo(() => {
    if (kind < 0) return kindStats.map((k) => {
      const a = runs.filter((r) => r.kind === k.i), avg = (f: (r: Run) => number) => Math.round(a.reduce((s, r) => s + f(r), 0) / a.length);
      return { name: k.tag, within: avg((r) => r.used), budget: avg((r) => r.budget), kind: k.i };
    });
    return spread(runs, 12).map((r, i) => ({ name: i === 0 ? "Smallest" : i === 11 ? "Largest" : `Run ${i + 1}`, ...(r.held ? { within: r.used } : { over: r.used }), budget: r.budget, run: r.id }));
  }, [runs, kind]);
  const longest = useMemo(() => [...runs].reverse().filter((r, i, a) => a.findIndex((o) => o.task === r.task && o.model === r.model) === i).slice(0, 5), [runs]);
  const siblings = tasks.find((t) => t[0].task === run.task)!.filter((r, i, a) => a.findIndex((o) => o.model === r.model) === i).sort((a, b) => a.model - b.model);
  const chooseKind = (k: number) => { setKind(k); setPicked(null); };
  const phone = usePhone();
  const click = (s: { activeTooltipIndex?: unknown } | undefined) => {
    const row = s?.activeTooltipIndex == null ? undefined : rows[Number(s.activeTooltipIndex)];
    if (row?.run != null) setPicked(row.run); else if (row?.kind != null) chooseKind(row.kind);
  };

  return (
    <section aria-label="Dashboard of the 1,800 test runs" className="desk">
      <div className="desk-side">
        <h2 className="m-0 px-4 pt-5 pb-3 text-[1.0625rem]">Kinds of task</h2>
        <ul className="m-0 list-none border-t p-2">
          {[{ i: -1, name: "All kinds", about: "450 tasks, 1,800 runs" }, ...kindStats.map((k) => ({ i: k.i, name: k.name, about: `${k.n} tasks, ${k.runs.length} runs` }))].map((k) => (
            <li key={k.i}><button type="button" aria-pressed={kind === k.i} onClick={() => chooseKind(k.i)}><span>{k.name}</span><small>{k.about}</small></button></li>
          ))}
        </ul>
      </div>

      <div className="desk-main">
        <div className="mb-6 lg:hidden"><Select size="lg" aria-label="Kind of task" options={[{ value: "-1", label: "All kinds of task" }, ...kinds.map((k) => ({ value: String(k.i), label: k.name }))]} value={String(kind)} onChange={(v) => chooseKind(Number(v))} /></div>
        <h2 className="m-0 text-[1.375rem] tracking-[-0.02em]">{kind < 0 ? "Agent runs" : kinds[kind].name}</h2>
        <p className="mt-1 mb-0 text-(--soft)">{kind < 0 ? "Average tokens for each kind of task" : `${kinds[kind].about}. Twelve runs, from smallest to largest.`}</p>
        <div className="mt-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div>
            <p className="m-0 text-[0.9375rem] text-(--soft)">Runs that stayed inside their budget</p>
            <p className="num m-0 text-[2.1rem] leading-tight tracking-[-0.03em]"><AnimatedNumber value={held} duration={0.5} startOnView={false} format={int} /> <span className="text-base tracking-normal text-(--soft)">of {int(runs.length)}</span></p>
            <p className="num m-0 text-[0.9375rem] text-(--soft)"><span className="text-(--ink)">{pct(held / runs.length, 1)}</span> stayed inside, {runs.length - held} went over</p>
          </div>
          <SegmentedControl aria-label="Model" size="lg" variant="tray" options={[{ value: "all", label: "Both" }, { value: "0", label: "7B" }, { value: "1", label: "14B" }]} value={model} onChange={(v) => { setModel(v); setPicked(null); }} />
        </div>
        <EvilBarChart data={rows} config={series} barRadius={2} barGap={5} className="mt-6 h-64 w-full cursor-pointer sm:h-72" chartProps={{ onClick: click as never, margin: { left: 0, right: 0, top: 6 } }}>
          <Grid strokeDasharray="0" />
          {phone ? <XAxis dataKey="name" fontSize={14} interval={kind < 0 ? 0 : "preserveStartEnd"} angle={kind < 0 ? -90 : 0} textAnchor={kind < 0 ? "end" : "middle"} dy={kind < 0 ? -4 : 0} dx={kind < 0 ? -5 : 0} height={kind < 0 ? 82 : 30} /> : <XAxis dataKey="name" fontSize={14} interval={kind < 0 ? 0 : "preserveStartEnd"} minTickGap={14} />}
          <YAxis width={48} fontSize={14} tickFormatter={short} />
          <Tooltip />
          <Bar dataKey="within" barProps={{ stackId: "used", barSize: 7 } as never} />
          <Bar dataKey="over" barProps={{ stackId: "used", barSize: 7 } as never} />
          <Bar dataKey="budget" barProps={{ stackId: "budget", barSize: 7 } as never} />
        </EvilBarChart>
        <div className="mt-4 flex flex-wrap justify-between gap-x-6 gap-y-2">
          <Key items={[["Tokens used", BLUE], ...(rows.some((r) => r.over) ? [["Went over", ORANGE] as [string, string]] : []), ["Budget", GRAY]]} />
          <span className="text-[0.9375rem] text-(--soft)">{kind < 0 ? "Pick a kind to see single runs" : "Pick a bar to see that run"}</span>
        </div>

        <h3 className="mt-9 mb-2 text-[1.0625rem]">Longest runs here</h3>
        <table className="runs num">
          <thead><tr><th>What the agent was asked</th><th className="hide">Model</th><th>Used</th><th className="hide">Budget</th><th>Left over</th></tr></thead>
          <tbody>{longest.map((r) => (
            <tr key={r.id} data-on={r.id === run.id || undefined}>
              <td><button type="button" onClick={() => setPicked(r.id)}>{asked[r.task]}</button></td>
              <td className="hide">{r.model ? "14B" : "7B"}</td><td>{int(r.used)}</td><td className="hide">{int(r.budget)}</td>
              <td className={r.held ? "" : "text-(--over)"}>{r.held ? int(r.budget - r.used) : `${int(r.used - r.budget)} over`}</td>
            </tr>))}</tbody>
        </table>
      </div>

      <div className="desk-info" aria-live="polite">
        <h2 className="m-0 text-[1.1875rem]">One run</h2>
        <p className="mt-2 mb-0 text-[0.9375rem] text-(--soft)"><span className="hang line-clamp-4">“{asked[run.task]}”</span></p>
        <dl className="num mt-5 mb-0">
          {[["Kind", kinds[run.kind].name], ["Model", run.model ? "Qwen 14B" : "Qwen 7B"], ["Task from", sources[run.source]], ["Read", `${int(run.input)} tokens`], ["Wrote", `${int(run.output)} tokens`]].map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}
        </dl>
        <div className="mt-5 border-t pt-5">
          <div role="meter" aria-label="Share of the budget used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round((run.used / run.budget) * 100))}>
            <p className="num m-0 mb-2.5 flex justify-between"><span>{run.held ? "Budget used" : "Over budget"}</span><span>{pct(run.used / run.budget)}</span></p>
            <DashTrack percentage={(run.used / run.budget) * 100} size="lg" className={run.held ? "text-(--accent)" : "text-(--over)"} />
          </div>
          <dl className="num mt-5 mb-0">{[["Predicted", run.guess], ["Budget", run.budget], ["Used", run.used]].map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{int(b as number)}</dd></div>)}</dl>
        </div>
        <div className="mt-5 border-t pt-5">
          <h3 className="small m-0 mb-1 text-[0.9375rem] text-(--soft)">Same task on each model</h3>
          <ul className="num m-0 list-none p-0">{siblings.map((r) => <li key={r.id} className="flex justify-between py-1"><span>{MODELS[r.model].split(" (")[0]}</span><span className={r.held ? "" : "text-(--over)"}>{int(r.used)}{!r.held && ", over"}</span></li>)}</ul>
        </div>
      </div>
    </section>
  );
}
export const heldShare = share(RUNS, (r) => r.held);
