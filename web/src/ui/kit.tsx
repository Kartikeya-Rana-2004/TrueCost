import { type ReactNode, useEffect, useRef, useState } from "react";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { RangeSlider } from "@/components/motion/range-slider";

const PAGES = "https://kartikeya-rana-2004.github.io";
export const SITES = {
  portfolio: `${PAGES}/engineering-portfolio/`,
  sales: `${PAGES}/Adventure-works-dataset-project/`,
  housing: `${PAGES}/House-Price-prediction-model/`,
  truecost: `${PAGES}/TrueCost/`,
  forecast: `${PAGES}/market-trend-forecast/`,
};
export const repo = (name: string, path = "") => `https://github.com/Kartikeya-Rana-2004/${name}${path && `/blob/main/${path}`}`;

export function Header({ title, source }: { title: string; source: string }) {
  return (
    <header className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-1 py-5">
      <a href="#top" className="font-semibold no-underline">{title}</a>
      <nav aria-label="Site" className="flex gap-6 text-base">
        <a className="link inline-flex min-h-11 items-center" href={SITES.portfolio}>All projects</a>
        <a className="link inline-flex min-h-11 items-center" href={source}>Source code</a>
      </nav>
    </header>
  );
}

export function Footer({ children }: { children?: ReactNode }) {
  return (
    <footer className="wrap mt-24 flex flex-wrap items-baseline justify-between gap-x-10 gap-y-3 border-t py-8 text-base text-(--soft)">
      <p className="m-0">{children ?? "Built by Kartikeya Rana, Applied Data Science, Penn State."}</p>
      <p className="m-0 flex gap-6">
        <a className="link" href="https://github.com/Kartikeya-Rana-2004">GitHub</a>
        <a className="link" href="https://linkedin.com/in/kartikeyarana2004">LinkedIn</a>
        <a className="link" href="mailto:kartikeyarana2004@gmail.com">Email</a>
      </p>
    </footer>
  );
}

export function Section({ title, lead, children, id }: { title: string; lead?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="wrap mt-24 scroll-mt-8">
      <h2 className="m-0 max-w-[24ch] text-[clamp(1.6rem,3vw,2.25rem)] leading-[1.12] font-bold tracking-[-0.015em]">{title}</h2>
      {lead && <p className="mt-3 mb-0 max-w-[62ch] text-(--soft)">{lead}</p>}
      <div className="mt-8">{children}</div>
    </section>
  );
}

export function Stat({ label, value, format, note }: { label: string; value: number; format: (n: number) => string; note?: string }) {
  return (
    <div>
      <dt className="text-base text-(--soft)">{label}</dt>
      <dd className="m-0 text-[1.6rem] leading-tight font-semibold tracking-[-0.01em]">
        <AnimatedNumber value={value} format={format} duration={0.6} startOnView={false} />
      </dd>
      {note && <dd className="m-0 text-base text-(--soft)">{note}</dd>}
    </div>
  );
}

/** Transitions.dev text swap: the old words leave, the new ones arrive. */
export function Swap({ children }: { children: string }) {
  const [shown, setShown] = useState(children);
  const [phase, setPhase] = useState("");
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (children === shown) return;
    setPhase("is-exit");
    const t = setTimeout(() => {
      setShown(children);
      setPhase("is-enter-start");
      requestAnimationFrame(() => requestAnimationFrame(() => setPhase("")));
    }, 150);
    return () => clearTimeout(t);
  }, [children, shown]);
  return <span ref={ref} className={`t-text-swap ${phase}`}>{shown}</span>;
}

export function Slider({ label, value, onChange, min, max, step, format }: {
  label: string; value: number; onChange: (v: number) => void; min: number; max: number; step: number; format: (v: number) => string;
}) {
  return (
    <div>
      <div className="flex justify-between gap-4 text-base"><span>{label}</span><span className="num font-semibold">{format(value)}</span></div>
      <RangeSlider value={value} onValueChange={onChange} min={min} max={max} step={step} showTicks={false} aria-label={label} formatValueText={format} />
    </div>
  );
}

export const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
export const compactUsd = (n: number) => (Math.abs(n) >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : Math.abs(n) >= 1e3 ? `$${Math.round(n / 1e3)}K` : `$${Math.round(n)}`);
export const int = (n: number) => Math.round(n).toLocaleString("en-US");
export const pct = (n: number, d = 0) => `${(n * 100).toFixed(d)}%`;
