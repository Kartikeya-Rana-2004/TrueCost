import { animate, useReducedMotion } from "motion/react";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { MenuIcon } from "@/components/kobra/menu-icon";
import { Swap } from "@/ui/swap";
import { file, PORTFOLIO, REPLAY, REPO } from "@/ui/kit";
import { posters } from "./posters";
import "./menu.css";

const LINKS = [
  { id: "top", name: "Dashboard" }, { id: "results", name: "Results" }, { id: "accuracy", name: "Accuracy" },
  { id: "savings", name: "Savings" }, { id: "method", name: "Method" }, { id: "numbers", name: "All numbers" },
];
const SMALL = [["Watch recorded runs", REPLAY], ["All my projects", PORTFOLIO], ["GitHub", "https://github.com/Kartikeya-Rana-2004"], ["LinkedIn", "https://linkedin.com/in/kartikeyarana2004"], ["Email", "mailto:kartikeyarana2004@gmail.com"]];

/** The page tips away and drops, and the menu that was behind it swings into place. */
export function Shell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false), [shown, setShown] = useState(0), [here, setHere] = useState("top"), [stuck, setStuck] = useState(false);
  const page = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null), menu = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null);
  const at = useRef(0), run = useRef<{ stop: () => void } | null>(null), still = useReducedMotion();

  const draw = useCallback((p: number) => {
    at.current = p;
    const el = page.current!, box = inner.current!, y = scrollY, vh = innerHeight;
    if (p === 0) { el.style.cssText = ""; return; }
    el.style.transformOrigin = `0 ${y}px`;
    el.style.clipPath = `inset(${y}px 0 ${Math.max(0, el.offsetHeight - y - vh)}px 0)`;
    el.style.transform = `translate3d(0, ${p * vh * 1.12}px, 0) rotate(${p * 4}deg)`;
    const q = 1 - p;
    box.style.transform = `translate3d(0, ${-q * vh * 0.62}px, 0) rotate(${-q * 5}deg) scale(${1 + q * 0.18})`;
    box.style.opacity = String(0.25 + 0.75 * p);
  }, []);

  const go = useCallback((next: boolean, to?: string) => {
    run.current?.stop();
    if (next) setShown(Math.max(0, LINKS.findIndex((l) => l.id === here)));
    if (to) {
      // The page is out of sight, so it can jump to the section before it swings back.
      const el = document.getElementById(to);
      scrollTo({ top: to === "top" || !el ? 0 : el.getBoundingClientRect().height && offset(el), behavior: "instant" });
      history.replaceState(null, "", to === "top" ? location.pathname : `#${to}`);
      draw(at.current);
    }
    document.documentElement.dataset.menu = next ? "open" : "closing";
    setOpen(next);
    const done = () => { if (!next) { draw(0); if (to) setHere(to); delete document.documentElement.dataset.menu; if (to) document.getElementById(to)?.querySelector<HTMLElement>("h1, h2")?.focus({ preventScroll: true }); else button.current?.focus({ preventScroll: true }); } };
    if (still) { draw(next ? 1 : 0); setTimeout(done, 50); return; }
    run.current = animate(at.current, next ? 1 : 0, { duration: next ? 0.95 : 0.85, ease: [0.7, 0, 0.16, 1], onUpdate: draw, onComplete: done });
  }, [draw, here, still]);

  useEffect(() => {
    if (!open) return;
    const wait = setTimeout(() => menu.current?.querySelector<HTMLElement>("a")?.focus({ preventScroll: true }), 40);
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") go(false); };
    const size = () => draw(1);
    addEventListener("keydown", key); addEventListener("resize", size);
    return () => { clearTimeout(wait); removeEventListener("keydown", key); removeEventListener("resize", size); };
  }, [open, go, draw]);

  useEffect(() => {
    const scroll = () => {
      if (at.current) return;
      setStuck(scrollY > 12);
      setHere([...LINKS].reverse().find((l) => l.id === "top" || (document.getElementById(l.id)?.getBoundingClientRect().top ?? 1e9) < innerHeight * 0.4)!.id);
    };
    scroll();
    addEventListener("scroll", scroll, { passive: true });
    return () => removeEventListener("scroll", scroll);
  }, []);

  return (
    <div className="dark">
      <a className="skip" href="#results">Skip to results</a>
      <header className="bar" data-stuck={stuck || undefined} data-open={open || undefined}>
        <div className="wrap flex h-[4.5rem] items-center justify-between gap-6">
          <a href="#top" className="brand" onClick={(e) => { if (open) { e.preventDefault(); go(false, "top"); } }}>
            <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden><path d="M3 17V8.5M8 17V3M13 17v-6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /><path d="M17.5 17V5.5" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" /></svg>TrueCost
          </a>
          <nav aria-label="Page sections" className="center">{LINKS.slice(1).map((l) => <a key={l.id} href={`#${l.id}`} aria-current={here === l.id ? "true" : undefined}>{l.name}</a>)}</nav>
          <div className="flex items-center gap-6">
            <a href={REPO} className="code">View code</a>
            <button ref={button} type="button" className="btn btn-main menu-btn" aria-expanded={open} aria-controls="menu" onClick={() => go(!open)}>
              <Swap>{open ? "Close" : "Menu"}</Swap><MenuIcon open={open} size={20} strokeWidth={1.8} />
            </button>
          </div>
        </div>
      </header>

      <div id="menu" ref={menu} className="menu" data-open={open || undefined} inert={!open} role="dialog" aria-label="Menu">
        <div ref={inner} className="menu-in">
          <div className="menu-pic" aria-hidden>{posters.map((P, i) => <div key={i} data-on={i === shown || undefined}><P /></div>)}</div>
          <div className="menu-words">
            <ul className="menu-big">{LINKS.map((l, i) => (
              <li key={l.id}><a href={`#${l.id}`} style={{ "--i": i } as React.CSSProperties} data-here={here === l.id || undefined} onPointerEnter={() => setShown(i)} onFocus={() => setShown(i)}
                onClick={(e) => { e.preventDefault(); go(false, l.id); }}><span>{l.name}</span></a></li>))}</ul>
            <ul className="menu-small">{SMALL.map(([name, href], i) => <li key={name}><a href={href} style={{ "--i": i + LINKS.length } as React.CSSProperties}><span>{name}</span></a></li>)}</ul>
          </div>
          <div className="menu-foot"><span>1,800 recorded test runs</span><a href={file("ml_work/FINAL_REPORT.md")}>Final report</a><a href={REPO} className="u">Source code</a></div>
        </div>
      </div>

      <div ref={page} className="page" inert={open} id="top">{children}</div>
    </div>
  );
}

/** Distance from the top of the page, ignoring any tilt the page has right now. */
function offset(el: HTMLElement) {
  let y = 0, n: HTMLElement | null = el;
  while (n) { y += n.offsetTop; n = n.offsetParent as HTMLElement | null; }
  return y;
}
