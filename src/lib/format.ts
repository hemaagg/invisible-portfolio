import type { Result } from "@/lib/finance/metrics";

export function inr(v: number): string {
  const sign = v < -0.5 ? "−" : "";
  const a = Math.abs(v);
  const f = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  if (a >= 1e7) return `${sign}₹${f(a / 1e7)} crore`;
  if (a >= 1e5) return `${sign}₹${f(a / 1e5)} lakh`;
  return `${sign}₹${Math.round(a).toLocaleString("en-IN")}`;
}
export const pct = (v: number) => `${(v * 100).toLocaleString("en-IN", { maximumFractionDigits: 1 })}%`;
export const months = (v: number) => `${v.toLocaleString("en-IN", { maximumFractionDigits: 1 })} months`;
export const times = (v: number) => `${v.toLocaleString("en-IN", { maximumFractionDigits: 2 })}×`;
export const show = (r: Result, f: (v: number) => string) => (r.ok ? f(r.value) : "Unavailable");
