import { useSyncExternalStore } from "react";
const q = matchMedia("(max-width: 640px)");
export const usePhone = () => useSyncExternalStore((f) => { q.addEventListener("change", f); return () => q.removeEventListener("change", f); }, () => q.matches);
