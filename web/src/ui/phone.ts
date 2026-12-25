import { useSyncExternalStore } from "react";
const queries = new Map<number, MediaQueryList>();
const query = (max: number) => queries.get(max) ?? queries.set(max, matchMedia(`(max-width: ${max}px)`)).get(max)!;
/** True while the window is at most this wide. */
export const usePhone = (max = 640) => useSyncExternalStore((f) => { const q = query(max); q.addEventListener("change", f); return () => q.removeEventListener("change", f); }, () => query(max).matches);
