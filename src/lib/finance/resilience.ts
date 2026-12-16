/**
 * Experimental resilience indicator. Nine components, each mapped to 0–100 by straight-line
 * interpolation between two published anchor points, then combined with fixed weights.
 * The weights and anchors are design choices. They have NOT been empirically validated.
 */
import { combine, computeMetrics, na, type Result } from "./metrics";
import type { Household } from "./types";

export interface ComponentDef {
  key: string; label: string; weight: number; measure: string;
  /** Input value that scores 0 and input value that scores 100. */
  zeroAt: number; fullAt: number; unit: "months" | "percent" | "ratio";
  why: string;
}

export const COMPONENTS: ComponentDef[] = [
  { key: "coverage", label: "Emergency coverage", weight: 20, measure: "Tier 1 + 2 assets after haircuts ÷ monthly essential costs and repayments", zeroAt: 0, fullAt: 12, unit: "months", why: "A buffer buys time when income stops." },
  { key: "debtService", label: "Debt repayment burden", weight: 15, measure: "Monthly repayments ÷ monthly income", zeroAt: 0.5, fullAt: 0.1, unit: "percent", why: "Repayments are hard to pause, so they amplify any fall in income." },
  { key: "commitments", label: "Expenditure commitments", weight: 12, measure: "(Essential costs + repayments) ÷ monthly income", zeroAt: 0.95, fullAt: 0.4, unit: "percent", why: "The more of income that is pre-committed, the less room there is to adjust." },
  { key: "shortTerm", label: "Short-term obligations", weight: 10, measure: "Tier 1 + 2 assets after haircuts ÷ principal due within 12 months", zeroAt: 0, fullAt: 2, unit: "ratio", why: "Debt falling due soon competes for the same cash as an emergency." },
  { key: "cashFlow", label: "Cash-flow margin", weight: 10, measure: "Monthly cash flow ÷ monthly income", zeroAt: 0, fullAt: 0.3, unit: "percent", why: "A surplus lets a household rebuild its buffer after a setback." },
  { key: "stability", label: "Income stability", weight: 10, measure: "Stable income ÷ total income", zeroAt: 0, fullAt: 1, unit: "percent", why: "Variable income can fall exactly when it is needed." },
  { key: "illiquidity", label: "Dependence on illiquid wealth", weight: 10, measure: "Tier 4 assets ÷ total assets", zeroAt: 0.95, fullAt: 0.4, unit: "percent", why: "Net worth held in property or jewellery is difficult to spend in a crisis." },
  { key: "singleSource", label: "Single-source dependence", weight: 8, measure: "Largest income source ÷ total income", zeroAt: 1, fullAt: 0.5, unit: "percent", why: "If one source is everything, one event can remove everything." },
  { key: "inflation", label: "Inflation exposure", weight: 5, measure: "Extra cost of a 10% rise in essential prices ÷ monthly income", zeroAt: 0.09, fullAt: 0.03, unit: "percent", why: "Essential spending is the hardest to cut when prices rise." },
];

export interface ComponentScore extends ComponentDef {
  input: Result;
  score: Result;
}

export function interpolate(x: number, zeroAt: number, fullAt: number): number {
  const t = (x - zeroAt) / (fullAt - zeroAt);
  return Math.min(1, Math.max(0, t)) * 100;
}

export function computeResilience(h: Household) {
  const m = computeMetrics(h);
  const noIncome = na("Not defined: household income is zero.");
  const perIncome = (r: Result) => combine([r, m.income], (x, i) => (i <= 0 ? noIncome : x / i));

  const inputs: Record<string, Result> = {
    coverage: m.emergencyMonths,
    debtService: m.debtBurden,
    commitments: perIncome(m.commitments),
    shortTerm: combine([m.accessible, m.shortTermLiabilities], (l, s) => (s <= 0 ? 2 : l / s)),
    cashFlow: perIncome(m.cashFlow),
    stability: m.stableShare,
    illiquidity: m.illiquidShare,
    singleSource: m.topSourceShare,
    inflation: perIncome(combine([m.essentialCosts], (e) => e * 0.1)),
  };

  const components: ComponentScore[] = COMPONENTS.map((c) => {
    const input = inputs[c.key];
    return { ...c, input, score: combine([input], (x) => interpolate(x, c.zeroAt, c.fullAt)) };
  });

  const missing = components.filter((c) => !c.score.ok);
  // No partial scores: a number built from half the components would look more certain than it is.
  const total: Result = missing.length
    ? na(`${missing.length} of ${components.length} components cannot be calculated yet.`)
    : { ok: true, value: components.reduce((s, c) => s + (c.weight * (c.score as { value: number }).value) / 100, 0) };

  if (!total.ok) return { components, total, cap: null };
  const cap = capFor(m.emergencyMonths, m.cashFlow);
  if (cap && total.value > cap.max) return { components, total: { ok: true, value: cap.max } as Result, cap: { ...cap, uncapped: total.value } };
  return { components, total, cap: null };
}

/**
 * A weighted average lets strengths cancel out weaknesses, but low debt cannot pay a bill.
 * These ceilings stop a household with almost no buffer, or a monthly deficit, from being called resilient.
 */
export function capFor(coverage: Result, cashFlow: Result): { max: number; reason: string } | null {
  if (coverage.ok && coverage.value < 1) return { max: 34, reason: "Accessible savings cover less than one month of essential costs and repayments, so the score is capped at 34 however strong the other measures are." };
  if (coverage.ok && coverage.value < 3) return { max: 54, reason: "Accessible savings cover less than three months of essential costs and repayments, so the score is capped at 54 however strong the other measures are." };
  if (cashFlow.ok && cashFlow.value < 0) return { max: 54, reason: "The household spends more than it earns each month, so the score is capped at 54 however strong the other measures are." };
  return null;
}

export function band(score: number): string {
  if (score < 35) return "Fragile structure";
  if (score < 55) return "Exposed structure";
  if (score < 75) return "Moderately resilient structure";
  return "Resilient structure";
}
