/**
 * Core household metrics. Pure functions: same household in, same numbers out.
 * Each metric is a `Result`: either a number or a plain-language reason it is unavailable.
 */
import { ASSETS } from "./categories";
import type { Asset, Household, Liability, Section, Tier } from "./types";

export type Result =
  | { ok: true; value: number; note?: string }
  | { ok: false; reason: string };

export const ok = (value: number, note?: string): Result => ({ ok: true, value, note });
export const na = (reason: string): Result => ({ ok: false, reason });

/** Combine results: if any input is unavailable, so is the output. */
export function combine(inputs: Result[], f: (...v: number[]) => Result | number): Result {
  for (const r of inputs) if (!r.ok) return r;
  const out = f(...inputs.map((r) => (r as { value: number }).value));
  return typeof out === "number" ? ok(out) : out;
}

export const tierOf = (a: Asset): Tier => a.tier ?? ASSETS[a.category].tier;
export const haircutOf = (a: Asset): number => a.haircut ?? ASSETS[a.category].haircut;
export const label = (item: { name: string }, fallback: string) => item.name.trim() || fallback;

const sectionWord: Record<Section, string> = {
  assets: "assets", liabilities: "liabilities", incomes: "income", expenses: "expenses",
};

function sectionReady(h: Household, s: Section): string | null {
  if (h[s].length === 0 && !h.none[s]) return `Add your ${sectionWord[s]}, or confirm you have none.`;
  return null;
}

function sum<T extends { name: string }>(
  h: Household, s: Section, items: T[], get: (t: T) => number | null, what: string,
): Result {
  const gate = sectionReady(h, s);
  if (gate) return na(gate);
  let total = 0;
  for (const it of items) {
    const v = get(it);
    if (v === null) return na(`Enter the ${what} for “${label(it, "an unnamed entry")}”.`);
    total += v;
  }
  return ok(total);
}

/**
 * Months needed to clear a loan at the stated repayment. Uses the level-payment formula when a rate is known,
 * and balance ÷ repayment when it is not. null if the repayment is missing or does not cover the interest.
 */
export function estimateMonths(l: Liability): number | null {
  if (!l.balance || !l.payment) return null;
  const r = (l.rate ?? 0) / 1200;
  if (r === 0) return Math.ceil(l.balance / l.payment);
  const interest = l.balance * r;
  if (l.payment <= interest) return null;
  return Math.ceil(-Math.log(1 - interest / l.payment) / Math.log(1 + r) - 1e-9);
}

/** The months the user entered, or the estimate if they left it blank. */
export const monthsLeft = (l: Liability): number | null => l.months ?? estimateMonths(l);

/** Principal that falls due in the next 12 months. */
export function dueWithin12(l: Liability): number | null {
  if (l.balance === null) return null;
  if (l.balance === 0) return 0;
  if (l.category === "credit_card") return l.balance;
  const n = monthsLeft(l);
  if (n === null) return null;
  if (n <= 12) return l.balance;
  if (l.rate === null) return (l.balance * 12) / n; // straight-line when no rate is known
  const r = l.rate / 1200;
  if (r === 0) return (l.balance * 12) / n;
  // Outstanding balance of a level-payment loan after 12 of n months.
  const g = Math.pow(1 + r, n), g12 = Math.pow(1 + r, 12);
  return l.balance - (l.balance * (g - g12)) / (g - 1);
}

export interface Slice { key: string; label: string; value: number; share: number }

export function slices(items: { key: string; label: string; value: number }[]): Slice[] {
  const by = new Map<string, Slice>();
  let total = 0;
  for (const it of items) {
    total += it.value;
    const s = by.get(it.key) ?? { key: it.key, label: it.label, value: 0, share: 0 };
    s.value += it.value;
    by.set(it.key, s);
  }
  return [...by.values()]
    .map((s) => ({ ...s, share: total > 0 ? s.value / total : 0 }))
    .sort((a, b) => b.value - a.value);
}

/** Herfindahl–Hirschman index on a 0–1 scale. */
export const hhi = (s: Slice[]) => s.reduce((acc, x) => acc + x.share * x.share, 0);

export function computeMetrics(h: Household) {
  const assetSum = (pred: (a: Asset) => boolean, net = false) =>
    sum(h, "assets", h.assets,
      (a) => (a.value === null ? null : !pred(a) ? 0 : net ? a.value * (1 - haircutOf(a) / 100) : a.value),
      "value");

  const totalAssets = assetSum(() => true);
  const financialAssets = assetSum((a) => !ASSETS[a.category].physical);
  const physicalAssets = assetSum((a) => ASSETS[a.category].physical);
  const tier = {
    1: assetSum((a) => tierOf(a) === 1), 2: assetSum((a) => tierOf(a) === 2),
    3: assetSum((a) => tierOf(a) === 3), 4: assetSum((a) => tierOf(a) === 4),
  } as Record<Tier, Result>;
  const tierNet = {
    1: assetSum((a) => tierOf(a) === 1, true), 2: assetSum((a) => tierOf(a) === 2, true),
    3: assetSum((a) => tierOf(a) === 3, true), 4: assetSum((a) => tierOf(a) === 4, true),
  } as Record<Tier, Result>;

  const totalLiabilities = sum(h, "liabilities", h.liabilities, (l) => l.balance, "outstanding amount");
  const debtPayments = sum(h, "liabilities", h.liabilities, (l) => l.payment, "monthly repayment");
  const shortTermLiabilities = sum(h, "liabilities", h.liabilities, dueWithin12, "balance, plus a monthly repayment large enough to cover the interest (or the months left),");
  const longTermLiabilities = combine([totalLiabilities, shortTermLiabilities], (t, s) => t - s);

  const income = sum(h, "incomes", h.incomes, (i) => i.monthly, "monthly amount");
  const stableIncome = sum(h, "incomes", h.incomes, (i) => (i.monthly === null ? null : i.stable ? i.monthly : 0), "monthly amount");
  const livingCosts = sum(h, "expenses", h.expenses, (e) => e.monthly, "monthly amount");
  const essentialCosts = sum(h, "expenses", h.expenses, (e) => (e.monthly === null ? null : e.essential ? e.monthly : 0), "monthly amount");

  const expenditure = combine([livingCosts, debtPayments], (a, b) => a + b);
  const commitments = combine([essentialCosts, debtPayments], (a, b) => a + b);
  const cashFlow = combine([income, expenditure], (a, b) => a - b);
  const disposableIncome = combine([income, commitments], (a, b) => a - b);
  const netWorth = combine([totalAssets, totalLiabilities], (a, b) => a - b);

  const debtToIncome = combine([totalLiabilities, income], (d, i) =>
    d === 0 ? 0 : i <= 0 ? na("Not defined: there is debt but no income.") : d / (12 * i));
  const debtBurden = combine([debtPayments, income], (p, i) =>
    p === 0 ? 0 : i <= 0 ? na("Not defined: there are repayments but no income.") : p / i);

  const accessible = combine([tierNet[1], tierNet[2]], (a, b) => a + b);
  const emergencyMonths = combine([accessible, commitments], (l, c) =>
    c <= 0 ? na("Not defined: no essential costs or repayments have been entered.") : l / c);
  const immediateMonths = combine([tierNet[1], commitments], (l, c) =>
    c <= 0 ? na("Not defined: no essential costs or repayments have been entered.") : l / c);
  const liquidToExpenditure = combine([accessible, expenditure], (l, e) =>
    e <= 0 ? na("Not defined: monthly expenditure is zero.") : l / e);
  const shortfall = combine([accessible, commitments], (l, c) => Math.max(0, h.targetMonths * c - l));

  const illiquidShare = combine([tier[4], totalAssets], (i, t) =>
    t <= 0 ? na("Not defined: total assets are zero.") : i / t);

  const assetSlices = slices(h.assets.filter((a) => (a.value ?? 0) > 0)
    .map((a) => ({ key: a.category, label: ASSETS[a.category].label, value: a.value! })));
  const liabilitySlices = slices(h.liabilities.filter((l) => (l.balance ?? 0) > 0)
    .map((l) => ({ key: l.category, label: l.category.replace("_", " "), value: l.balance! })));
  const assetConcentration = combine([totalAssets], (t) =>
    t <= 0 ? na("Not defined: total assets are zero.") : assetSlices[0].share);
  const liabilityConcentration = combine([totalLiabilities], (t) =>
    t <= 0 ? na("Not defined: there is no outstanding debt.") : liabilitySlices[0].share);

  const stableShare = combine([stableIncome, income], (s, i) =>
    i <= 0 ? na("Not defined: household income is zero.") : s / i);
  const topSourceShare = combine([income], (i) =>
    i <= 0 ? na("Not defined: household income is zero.") : Math.max(...h.incomes.map((x) => x.monthly ?? 0)) / i);

  return {
    totalAssets, financialAssets, physicalAssets, tier, tierNet, accessible,
    totalLiabilities, debtPayments, shortTermLiabilities, longTermLiabilities,
    income, stableIncome, livingCosts, essentialCosts, expenditure, commitments,
    cashFlow, disposableIncome, netWorth, debtToIncome, debtBurden,
    emergencyMonths, immediateMonths, liquidToExpenditure, shortfall, illiquidShare,
    assetConcentration, liabilityConcentration, assetSlices, liabilitySlices,
    stableShare, topSourceShare,
  };
}

export type Metrics = ReturnType<typeof computeMetrics>;
