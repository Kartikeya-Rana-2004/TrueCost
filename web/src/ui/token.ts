/** A color from theme.css, for canvases, which can't read CSS variables. */
const seen = new Map<string, string>();
export const token = (name: string) => seen.get(name) ?? seen.set(name, getComputedStyle(document.documentElement).getPropertyValue(name).trim()).get(name)!;
