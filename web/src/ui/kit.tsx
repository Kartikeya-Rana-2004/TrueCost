import type { ReactNode } from "react";

export const PORTFOLIO = "https://kartikeya-rana.kartikeya-rana-portfolio.workers.dev/";
export const REPO = "https://github.com/Kartikeya-Rana-2004/TrueCost";
export const REPLAY = "https://kartikeya-rana-2004.github.io/truecost-prototype/";
export const file = (path: string) => `${REPO}/blob/main/${path}`;

export function Section({ title, lead, children, id }: { title: string; lead?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="wrap scroll-mt-20 pt-28 sm:pt-36">
      <h2 tabIndex={-1} className="m-0 outline-none max-w-[30ch] text-[clamp(1.75rem,3.2vw,2.6rem)] leading-[1.12] tracking-[-0.03em]">{title}</h2>
      {lead && <p className="mt-4 mb-0 max-w-[64ch] text-[1.0625rem] text-(--soft)">{lead}</p>}
      <div className="mt-10">{children}</div>
    </section>
  );
}

/** A gray panel with the faint diagonal sheen. */
export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`panel ${className}`}>{children}</div>;
}

export function PanelHead({ title, note }: { title: string; note?: ReactNode }) {
  return (
    <div className="mb-5">
      <h3 className="m-0 text-[1.1875rem] tracking-[-0.01em]">{title}</h3>
      {note && <p className="mt-1.5 mb-0 max-w-[58ch] text-[0.9688rem] text-(--soft)">{note}</p>}
    </div>
  );
}

/** What the chart shows, in one or two sentences. */
export function Read({ children }: { children: ReactNode }) {
  return <p className="mt-5 mb-0 max-w-[62ch] text-(--soft) [&_b]:font-medium [&_b]:text-(--ink)">{children}</p>;
}

export function Key({ items }: { items: [string, string][] }) {
  return (
    <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-1 p-0 text-[0.9375rem] text-(--soft)">
      {items.map(([name, color]) => <li key={name} className="flex items-center gap-2"><i aria-hidden className="size-2.5 rounded-[3px]" style={{ background: color }} />{name}</li>)}
    </ul>
  );
}
export const BLUE = "var(--accent)", ORANGE = "var(--over)", GRAY = "var(--spare)";
