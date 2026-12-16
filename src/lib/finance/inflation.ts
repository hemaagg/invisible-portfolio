import { CPI } from "@/lib/data/cpi";
import type { Expense, ExpenseCategory } from "./types";

/** Real value = nominal value ÷ (price index relative to the base period). */
export const realValue = (nominal: number, ratePct: number, years: number) =>
  nominal / Math.pow(1 + ratePct / 100, years);
export const futureCost = (today: number, ratePct: number, years: number) =>
  today * Math.pow(1 + ratePct / 100, years);

/** Which published CPI division stands in for each expense category. null = headline CPI. */
export const DIVISION_FOR: Record<ExpenseCategory, string | null> = {
  housing: "04", food: "01", transport: "07", education: "10", healthcare: "06",
  utilities: "04", insurance: "13", family: null, discretionary: "09", other: null,
};

export function personalInflation(expenses: Expense[], mapping: Partial<Record<ExpenseCategory, string | null>> = {}) {
  const rows = new Map<ExpenseCategory, number>();
  for (const e of expenses) if (e.monthly && e.monthly > 0) rows.set(e.category, (rows.get(e.category) ?? 0) + e.monthly);
  const total = [...rows.values()].reduce((a, b) => a + b, 0);
  if (total <= 0) return null;
  const lines = [...rows].map(([category, monthly]) => {
    const code = category in mapping ? mapping[category]! : DIVISION_FOR[category];
    const div = CPI.divisions.find((d) => d.code === code);
    const rate = div ? div.inflation : CPI.headline;
    return { category, monthly, code: div?.code ?? null, division: div?.name ?? "Headline CPI (all items)", rate, weight: monthly / total };
  });
  return { rate: lines.reduce((s, l) => s + l.weight * l.rate, 0), lines };
}
