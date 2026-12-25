import { useMemo } from "react";
import { broken, kindStats, limits, RUNS, taskHeld, tasks } from "./data";

/* Six pictures for the menu, each drawn from the saved runs. */
const W = 500, H = 700;
const Frame = ({ bg, children }: { bg: string; children: React.ReactNode }) => <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice"><rect width={W} height={H} fill={bg} />{children}</svg>;

function Bars() {
  const top = Math.max(...kindStats.map((k) => k.budget));
  return <Frame bg="#16181d">{kindStats.map((k, i) => <g key={k.id}>
    <rect x={44 + i * 54} y={620 - (k.used / top) * 520} width="17" height={(k.used / top) * 520} rx="3" fill="#4a72ea" />
    <rect x={65 + i * 54} y={620 - (k.budget / top) * 520} width="17" height={(k.budget / top) * 520} rx="3" fill="#4b4e56" /></g>)}</Frame>;
}
function Squares() {
  const all = useMemo(() => [...tasks].map(taskHeld), []);
  return <Frame bg="#e9eaec">{all.map((ok, i) => <rect key={i} x={36 + (i % 18) * 24} y={50 + Math.floor(i / 18) * 24} width="18" height="18" rx="4" fill={ok ? "#111214" : "#e8743b"} />)}</Frame>;
}
function Dots() {
  const p = (v: number) => (Math.log10(v) - 2) / 2.7;
  return <Frame bg="#2f52bd"><path d={`M40 ${H - 40}L${W - 40} 60`} stroke="#fff" strokeOpacity=".4" strokeWidth="2" />
    {RUNS.filter((_, i) => i % 3 === 0).map((r) => <circle key={r.id} cx={40 + p(Math.max(100, r.guess)) * (W - 80)} cy={H - 40 - p(r.used) * (H - 100)} r="5" fill="#fff" fillOpacity=".72" />)}</Frame>;
}
function Limits() {
  const a = [limits.one_cap.tokens_reserved, limits.by_kind.tokens_reserved, limits.truecost.tokens_reserved], m = a[0];
  return <Frame bg="#101113">{a.map((v, i) => <g key={i}><rect x={60 + i * 135} y={620 - (v / m) * 540} width="110" height={(v / m) * 540} rx="8" fill="#33363d" />
    <rect x={60 + i * 135} y={620 - (limits.tokens_used / m) * 540} width="110" height={(limits.tokens_used / m) * 540} rx="8" fill={i === 2 ? "#4a72ea" : "#74777f"} /></g>)}</Frame>;
}
function Split() {
  let y = 60;
  return <Frame bg="#d9dce3">{[2100, 450, 450].map((n, i) => { const h = (n / 3000) * 560, at = y; y += h + 10; return <rect key={i} x="60" y={at} width="380" height={h} rx="10" fill={["#17181b", "#6d717b", "#4a72ea"][i]} />; })}</Frame>;
}
function Digits() {
  return <Frame bg="#17181a">{broken.slice(0, 72).map((r, i) => <text key={r.id} x={52 + (i % 4) * 106} y={64 + Math.floor(i / 4) * 35} fontSize="25" fill={i % 7 === 3 ? "#e8743b" : "#8d9098"} fontFamily="Geist, sans-serif">{r.used.toLocaleString("en-US")}</text>)}</Frame>;
}
export const posters = [Bars, Squares, Dots, Limits, Split, Digits];
