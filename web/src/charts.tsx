import { usePhone } from "./ui/phone";
import { token } from "./ui/token";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { ReferenceLine } from "recharts";
import { EvilAreaChart } from "@/components/evilcharts/charts/recharts-area-chart";
import { EvilBarChart } from "@/components/evilcharts/charts/recharts-bar-chart";
import { EvilSankeyChart } from "@/components/evilcharts/charts/recharts-sankey-chart";
import { ChartTooltip, ChartTooltipContent } from "@/components/evilcharts/ui/recharts-tooltip";
import { asked, int, kinds, kindStats, miss, pct, type Run, RUNS, short } from "./data";

export const flat = (...c: string[]) => ({ light: c, dark: c });
const tip = (label: (row: any) => ReactNode, value: (v: number) => string, name: string) => (
  <ChartTooltip cursor={{ stroke: "var(--line-strong)" }} content={<ChartTooltipContent labelFormatter={(_, p) => label(p?.[0]?.payload)}
    formatter={(v) => <span className="num flex w-full justify-between gap-5"><span className="text-(--soft)">{name}</span><span>{value(Number(v))}</span></span>} />} />
);

/** A line that rises, with an optional marked spot. x and y are numbers. */
export function Curve({ data, name, x, y, xLabel, mark, domain, yDomain = [0, 100], yTicks, label }: {
  data: { x: number; y: number }[]; name: string; x: (v: number) => string; y: (v: number) => string; xLabel: (v: number) => string; mark?: number; domain: [number, number]; yDomain?: [number, number]; yTicks?: number[]; label: string;
}) {
  return (
    <div role="img" aria-label={label}>
      <EvilAreaChart data={data} config={{ y: { label: name, colors: flat("var(--accent)") } }} className="h-64 w-full" chartProps={{ margin: { left: 0, right: 14, top: 10 } }}>
        <EvilAreaChart.Grid strokeDasharray="0" />
        <EvilAreaChart.XAxis dataKey="x" type="number" domain={domain} tickFormatter={x} fontSize={14} minTickGap={36} />
        <EvilAreaChart.YAxis width={54} domain={yDomain} ticks={yTicks} tickFormatter={y} fontSize={14} />
        {tip((r) => r && xLabel(r.x), y, name)}
        <EvilAreaChart.Area dataKey="y" strokeVariant="solid" strokeWidth={2} areaProps={{ isAnimationActive: false } as never} />
        {mark != null && <ReferenceLine x={mark} stroke="var(--ink)" strokeWidth={1.5} />}
      </EvilAreaChart>
    </div>
  );
}

const BINS: [string, number, number][] = [["Under 50%", 0, 0.5], ["50% to 75%", 0.5, 0.75], ["75% to 90%", 0.75, 0.9], ["90% to 110%", 0.9, 1.1], ["110% to 125%", 1.1, 1.25], ["125% to 150%", 1.25, 1.5], ["150% to 200%", 1.5, 2], ["Over 200%", 2, 1e9]];
export const spreadOf = BINS.map(([name, a, b]) => ({ name, runs: RUNS.filter((r) => r.used / r.guess >= a && r.used / r.guess < b).length }));
export function Histogram() {
  return (
    <EvilBarChart layout="horizontal" data={spreadOf} config={{ runs: { label: "Runs", colors: flat("var(--accent)") } }} barRadius={4} className="h-80 w-full" chartProps={{ margin: { left: 0, right: 48, top: 0, bottom: 0 } }}>
      <EvilBarChart.XAxis hide />
      <EvilBarChart.YAxis dataKey="name" width={122} fontSize={15} interval={0} />
      <EvilBarChart.Tooltip />
      <EvilBarChart.Bar dataKey="runs" barProps={{ barSize: 14, label: { position: "right", fill: "var(--ink)", fontSize: 15 } } as never} />
    </EvilBarChart>
  );
}

const LO = Math.log10(100), HI = Math.log10(60000), TICKS = [100, 1000, 10000];
const at = (v: number) => (Math.log10(Math.max(100, v)) - LO) / (HI - LO);
/** Every run: what was predicted against what it used. */
export function Scatter({ kind }: { kind: number }) {
  const canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState([0, 0]), [on, setOn] = useState<Run | null>(null);
  const runs = useMemo(() => [...RUNS].filter((r, i) => i === RUNS.findIndex((o) => o.task === r.task && o.model === r.model)).sort((a, b) => Number(b.held) - Number(a.held)), []);
  const [w, h] = size, L = 46, B = 34, px = (v: number) => L + at(v) * (w - L - 12), py = (v: number) => h - B - at(v) * (h - B - 12);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setSize([e.contentRect.width, e.contentRect.height]));
    o.observe(box.current!); return () => o.disconnect();
  }, []);
  useEffect(() => {
    if (!w) return;
    const el = canvas.current!, d = Math.min(devicePixelRatio || 1, 2), g = el.getContext("2d")!;
    el.width = w * d; el.height = h * d; g.scale(d, d); g.font = `500 14px Geist, sans-serif`;
    const inside = token("--accent"), over = token("--over");
    for (const t of TICKS) {
      g.fillStyle = token("--line"); g.fillRect(px(t), 12, 1, h - B - 12); g.fillRect(L, py(t), w - L - 12, 1);
      g.fillStyle = token("--soft"); g.textAlign = "center"; g.fillText(short(t), Math.max(L + 10, px(t)), h - 10); g.textAlign = "right"; g.fillText(short(t), L - 8, py(t) + 5);
    }
    g.strokeStyle = token("--used-soft"); g.lineWidth = 1.5; g.beginPath(); g.moveTo(px(100), py(100)); g.lineTo(px(60000), py(60000)); g.stroke();
    for (const r of runs) {
      const lit = kind < 0 || r.kind === kind;
      g.globalAlpha = lit ? 0.8 : 0.08; g.fillStyle = r.held ? inside : over;
      g.beginPath(); g.arc(px(r.guess), py(r.used), lit && !r.held ? 4.5 : 3.4, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    if (on) { g.strokeStyle = token("--ink"); g.lineWidth = 2; g.beginPath(); g.arc(px(on.guess), py(on.used), 7.5, 0, 7); g.stroke(); }
  });
  const find = (e: React.PointerEvent) => {
    const b = canvas.current!.getBoundingClientRect(), mx = e.clientX - b.left, my = e.clientY - b.top;
    let best: Run | null = null, near = 26 ** 2;
    for (const r of runs) { if (kind >= 0 && r.kind !== kind) continue; const q = (px(r.guess) - mx) ** 2 + (py(r.used) - my) ** 2; if (q < near) { near = q; best = r; } }
    setOn(best);
  };
  return (
    <div>
      <div ref={box} className="relative h-80 sm:h-[26rem]">
        <canvas ref={canvas} role="img" aria-label="Predicted tokens against tokens used, one dot for each task and model. Most dots sit close to the diagonal line." className="absolute inset-0 size-full" onPointerMove={find} onPointerDown={find} onPointerLeave={() => setOn(null)} />
        {on && <div className="tip num" style={{ left: Math.min(w - 236, Math.max(0, px(on.guess) + (px(on.guess) > w / 2 ? -250 : 14))), top: Math.min(h - 150, Math.max(0, py(on.used) - 50)) }}>
          <p className="m-0 mb-2 line-clamp-2">{asked[on.task]}</p>
          {[["Predicted", on.guess], ["Used", on.used], ["Budget", on.budget]].map(([a, b]) => <p key={a} className="m-0 flex justify-between gap-4"><span className="text-(--soft)">{a}</span><span>{int(b as number)}</span></p>)}
        </div>}
      </div>
      <p className="m-0 mt-1 text-center text-[0.9375rem] text-(--soft)">Tokens predicted (across) against tokens used (up)</p>
    </div>
  );
}

/** Share of tasks that stayed inside, with how sure a sample this small lets us be. */
export function Reliability() {
  const rows = [...kindStats].sort((a, b) => b.share - a.share), x = (v: number) => `${((v - 0.5) / 0.5) * 100}%`;
  return (
    <div className="rely num">
      <ul className="m-0 list-none p-0">{rows.map((k) => {
        const low = k.range[1] < 0.9;
        return (
          <li key={k.id}>
            <span>{k.name}{low && <small className="low">Below the goal</small>}</span>
            <span className="track"><i className="goal" style={{ left: x(0.9) }} /><i className="span" style={{ left: x(k.range[0]), right: `calc(100% - ${x(k.range[1])})` }} /><i className="dot" style={{ left: x(k.share), background: low ? "var(--over)" : "var(--accent)" }} /></span>
            <span className="text-right">{pct(k.share, 1)} <small>{k.kept} of {k.n}</small></span>
          </li>);
      })}</ul>
      <div className="axis" aria-hidden><span /><span className="relative block h-6">{[0.5, 0.6, 0.7, 0.8, 0.9, 1].map((v) => <i key={v} style={{ left: x(v) }}>{pct(v)}</i>)}</span><span /></div>
    </div>
  );
}

/** Where the reserved tokens went. */
export function Flow() {
  const narrow = usePhone(860), most = Math.max(...kindStats.map((k) => k.runs.reduce((n, r) => n + r.budget, 0)));
  const { data, config } = useMemo(() => {
    const nodes = [{ name: "all" }, ...kindStats.map((k) => ({ name: k.id })), { name: "used" }, { name: "left" }], links: { source: number; target: number; value: number }[] = [];
    kindStats.forEach((k, i) => {
      const used = k.runs.reduce((s, r) => s + Math.min(r.used, r.budget), 0), left = k.runs.reduce((s, r) => s + Math.max(0, r.budget - r.used), 0);
      links.push({ source: 0, target: i + 1, value: used + left }, { source: i + 1, target: 9, value: used }, { source: i + 1, target: 10, value: left });
    });
    const config = Object.fromEntries([["all", { label: "Reserved", colors: flat("var(--guess)") }], ...kindStats.map((k) => [k.id, { label: k.name, colors: flat("var(--used-soft)") }]), ["used", { label: "Used", colors: flat("var(--accent)") }], ["left", { label: "Left over", colors: flat("var(--spare)") }]]);
    return { data: { nodes, links }, config };
  }, []);
  if (narrow) return (
    <ul className="flow-list num">{[...kindStats].sort((a, b) => b.budget * b.runs.length - a.budget * a.runs.length).map((k) => {
      const used = k.runs.reduce((n, r) => n + Math.min(r.used, r.budget), 0), all = k.runs.reduce((n, r) => n + r.budget, 0);
      return <li key={k.id}><p>{k.name}<span>{short(used)} used, {short(all - used)} left over</span></p><div className="flex h-3 gap-0.5" style={{ width: `${(all / most) * 100}%` }}><i className="rounded-l-[3px]" style={{ flex: used, background: "var(--accent)" }} /><i className="rounded-r-[3px]" style={{ flex: all - used, background: "var(--spare)" }} /></div></li>;
    })}</ul>
  );
  return (
    <div className="flow" role="img" aria-label="Where the reserved tokens went, by kind of task">
      <EvilSankeyChart data={data} config={config} className="h-[40rem] w-full" nodeWidth={10} nodePadding={38} sort={false} sankeyProps={{ margin: { left: 0, right: 110, top: 14, bottom: 14 } } as never}>
        <EvilSankeyChart.Link variant="target" />
        <EvilSankeyChart.Node radius={3}><EvilSankeyChart.NodeLabel position="outside" showValues valueFormatter={(v) => short(v)} /></EvilSankeyChart.Node>
        <EvilSankeyChart.Tooltip />
      </EvilSankeyChart>
    </div>
  );
}

/** How much of all the error comes from the worst runs. */
export const worst = (() => { const a = RUNS.map(miss).sort((x, y) => y - x), t = a.reduce((s, v) => s + v, 0); let s = 0; const cum = a.map((v) => (s += v) / t); return { at: (q: number) => cum[Math.max(0, Math.round(q * a.length) - 1)], curve: [{ x: 0, y: 0 }, ...Array.from({ length: 100 }, (_, i) => ({ x: i + 1, y: Math.round(cum[(i + 1) * 18 - 1] * 1000) / 10 }))] }; })();
export const kindName = (i: number) => kinds[i].name;
