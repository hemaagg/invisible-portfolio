/**
 * Deterministic shock engine. `applyShock` returns a new Household with the shock applied;
 * all scenario metrics are then produced by the same functions as the baseline.
 */
import { computeMetrics, label, monthsLeft, tierOf } from "./metrics";
import { computeResilience } from "./resilience";
import { ASSETS, LIABILITIES } from "./categories";
import type { Asset, ExpenseCategory, Household } from "./types";

export interface Shock {
  stableIncomeCut: number;   // %
  variableIncomeCut: number; // % (non-rental variable income)
  rentalCut: number;         // %
  lostIncomeId: string | null;
  interestIncomeChange: number; // %, may be negative or positive
  generalRise: number;       // % on every expense line
  healthcareRise: number;    // %
  educationRise: number;     // %
  housingRise: number;       // %
  inflation: number;         // % on essential lines
  rateChange: number;        // percentage points, floating-rate loans only
  marketFall: number;        // % fall in shares and mutual funds
  propertyFall: number;      // % fall in property values
  oneOff: number;            // rupees, paid from liquid assets
  horizon: number;           // months
}

export const noShock = (): Shock => ({
  stableIncomeCut: 0, variableIncomeCut: 0, rentalCut: 0, lostIncomeId: null,
  interestIncomeChange: 0, generalRise: 0, healthcareRise: 0, educationRise: 0,
  housingRise: 0, inflation: 0, rateChange: 0, marketFall: 0, propertyFall: 0,
  oneOff: 0, horizon: 12,
});

export function emi(principal: number, annualRatePct: number, months: number): number {
  if (months <= 0) return principal;
  const r = annualRatePct / 1200;
  if (r === 0) return principal / months;
  return (principal * r) / (1 - Math.pow(1 + r, -months));
}

const rises: Partial<Record<ExpenseCategory, keyof Shock>> = {
  healthcare: "healthcareRise", education: "educationRise", housing: "housingRise",
};

export function applyShock(h: Household, s: Shock) {
  const notes: string[] = [];

  const incomes = h.incomes.map((i) => {
    if (i.monthly === null) return i;
    if (i.id === s.lostIncomeId) return { ...i, monthly: 0 };
    let factor: number;
    if (i.category === "rental") factor = 1 - s.rentalCut / 100;
    else if (i.category === "interest") factor = 1 + s.interestIncomeChange / 100;
    else factor = 1 - (i.stable ? s.stableIncomeCut : s.variableIncomeCut) / 100;
    return { ...i, monthly: Math.max(0, i.monthly * factor) };
  });

  // Multiple price effects on the same line compound multiplicatively.
  const expenses = h.expenses.map((e) => {
    if (e.monthly === null) return e;
    let f = 1 + s.generalRise / 100;
    if (e.essential) f *= 1 + s.inflation / 100;
    const k = rises[e.category];
    if (k) f *= 1 + (s[k] as number) / 100;
    return { ...e, monthly: e.monthly * f };
  });

  const liabilities = h.liabilities.map((l) => {
    if (s.rateChange === 0 || !l.floating || l.category === "credit_card" || !l.balance) return l;
    const n = monthsLeft(l);
    if (l.rate === null || n === null || l.payment === null || n <= 0) {
      notes.push(`“${label(l, LIABILITIES[l.category])}” is floating-rate but lacks a rate, term or repayment, so the rate change was not applied to it.`);
      return l;
    }
    const newRate = Math.max(0, l.rate + s.rateChange);
    // Add the change in the textbook EMI to the user's stated EMI; term held constant.
    const delta = emi(l.balance, newRate, n) - emi(l.balance, l.rate, n);
    return { ...l, rate: newRate, payment: Math.max(0, l.payment + delta) };
  });

  let assets: Asset[] = h.assets.map((a) => {
    if (a.value === null) return a;
    if (a.category === "equity" || a.category === "mutual_fund") return { ...a, value: a.value * (1 - s.marketFall / 100) };
    if (a.category === "residential_property" || a.category === "commercial_property") return { ...a, value: a.value * (1 - s.propertyFall / 100) };
    return a;
  });

  // A one-off bill is paid from Tier 1 first, then Tier 2 (grossed up for the haircut).
  let due = s.oneOff;
  for (const t of [1, 2] as const) {
    assets = assets.map((a) => {
      if (due <= 0 || a.value === null || tierOf(a) !== t) return a;
      const keep = 1 - (a.haircut ?? ASSETS[a.category].haircut) / 100;
      if (keep <= 0) return a;
      const net = Math.min(due, a.value * keep);
      due -= net;
      return { ...a, value: a.value - net / keep };
    });
  }
  const unfunded = due > 0.005 ? due : 0;
  if (unfunded > 0) notes.push("The one-off cost is larger than Tier 1 and Tier 2 assets. The unpaid part is recorded as a new short-term liability.");

  const shocked: Household = {
    ...h, incomes, expenses, assets,
    liabilities: unfunded > 0
      ? [...liabilities, { id: "unfunded", category: "other", name: "Unfunded one-off cost", balance: unfunded, rate: null, payment: 0, months: 1, floating: false }]
      : liabilities,
    none: unfunded > 0 ? { ...h.none, liabilities: false } : h.none,
  };
  return { household: shocked, notes, unfunded };
}

export function runScenario(h: Household, s: Shock) {
  const { household, notes, unfunded } = applyShock(h, s);
  const base = computeMetrics(h);
  const m = computeMetrics(household);

  let path: { month: number; balance: number }[] | null = null;
  let status = "Add income, expenses, assets and liabilities to assess sustainability.";
  let exhaustedIn: number | null = null;
  let horizonShortfall: number | null = null;
  if (m.accessible.ok && m.cashFlow.ok) {
    const start = m.accessible.value - unfunded, flow = m.cashFlow.value;
    path = Array.from({ length: s.horizon + 1 }, (_, t) => ({ month: t, balance: start + flow * t }));
    horizonShortfall = Math.max(0, -(start + flow * s.horizon));
    if (start < 0) { exhaustedIn = 0; status = "Accessible funds do not cover the one-off cost."; }
    else if (flow >= 0) status = "Sustainable on these assumptions: income still covers spending.";
    else {
      exhaustedIn = Math.floor(start / -flow);
      status = exhaustedIn >= s.horizon
        ? `Running a deficit, but accessible funds last the full ${s.horizon} months.`
        : `Running a deficit. Accessible funds run out after about ${exhaustedIn} month${exhaustedIn === 1 ? "" : "s"}.`;
    }
  }

  return {
    household, notes, base, scenario: m, path, status, exhaustedIn, horizonShortfall,
    baseResilience: computeResilience(h), scenarioResilience: computeResilience(household),
  };
}

export const PRESETS: { name: string; describe: string; shock: Partial<Shock> }[] = [
  { name: "Income falls 25%", describe: "Stable income −25%, variable income −40%.", shock: { stableIncomeCut: 25, variableIncomeCut: 40 } },
  { name: "Medical emergency", describe: "₹5 lakh bill now, healthcare costs +50%.", shock: { oneOff: 500000, healthcareRise: 50 } },
  { name: "Rates up 2 points", describe: "Floating-rate loans reprice by +2 percentage points.", shock: { rateChange: 2 } },
  { name: "Inflation spike", describe: "Essential costs +12%, income unchanged.", shock: { inflation: 12 } },
  { name: "Bad year", describe: "Income −15%, essentials +8%, rates +1 point, markets −20%.", shock: { stableIncomeCut: 15, variableIncomeCut: 30, inflation: 8, rateChange: 1, marketFall: 20 } },
];
