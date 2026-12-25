import { useEffect, useState } from "react";

/** Transitions.dev text swap: the old word leaves, the new one arrives. */
export function Swap({ children }: { children: string }) {
  const [shown, setShown] = useState(children);
  const [phase, setPhase] = useState("");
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
  return <span className={`t-text-swap ${phase}`}>{shown}</span>;
}
