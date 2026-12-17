import { estimateMonths, monthsLeft } from "@/lib/finance/metrics";
import { describe, expect, it } from "vitest";
import { computeMetrics, dueWithin12, type Result } from "@/lib/finance/metrics";
import { computeResilience, COMPONENTS, interpolate } from "@/lib/finance/resilience";
import { applyShock, emi, noShock, runScenario } from "@/lib/finance/shocks";
import { futureCost, personalInflation, realValue } from "@/lib/finance/inflation";
import { emptyHousehold, type Household, type Liability } from "@/lib/finance/types";
import { householdSchema } from "@/lib/finance/schema";
import { SAMPLES } from "@/lib/data/samples";
import { CPI } from "@/lib/data/cpi";
import { inr } from "@/lib/format";

const v = (r: Result) => { if (!r.ok) throw new Error(r.reason); return r.value; };

// Hand-checkable household. Every expected number below was worked out on paper.
const H = (): Household => ({
  name: "Test", none: {}, targetMonths: 6,
  assets: [
    { id: "a1", category: "savings", name: "S", value: 200000 },
    { id: "a2", category: "fixed_deposit", name: "FD", value: 300000 },
    { id: "a3", category: "mutual_fund", name: "MF", value: 500000 },
    { id: "a4", category: "residential_property", name: "Flat", value: 4000000 },
  ],
  liabilities: [{ id: "l1", category: "home", name: "Home", balance: 2000000, rate: 9, payment: 25000, months: 120, floating: true }],
  incomes: [
    { id: "i1", category: "salary", name: "Pay", monthly: 90000, stable: true },
    { id: "i2", category: "freelance", name: "Side", monthly: 30000, stable: false },
  ],
  expenses: [
    { id: "e1", category: "food", name: "", monthly: 35000, essential: true },
    { id: "e2", category: "discretionary", name: "", monthly: 20000, essential: false },
  ],
});
const liab = (p: Partial<Liability>): Liability => ({ id: "x", category: "personal", name: "", balance: 120000, rate: 0, payment: 5000, months: 24, floating: false, ...p });

describe("balance sheet", () => {
  const m = computeMetrics(H());
  it("total assets", () => expect(v(m.totalAssets)).toBe(5000000));
  it("total liabilities", () => expect(v(m.totalLiabilities)).toBe(2000000));
  it("net worth", () => expect(v(m.netWorth)).toBe(3000000));
  it("financial vs physical", () => { expect(v(m.financialAssets)).toBe(1000000); expect(v(m.physicalAssets)).toBe(4000000); });
  it("asset concentration", () => expect(v(m.assetConcentration)).toBeCloseTo(0.8));
  it("liability concentration", () => expect(v(m.liabilityConcentration)).toBe(1));
  it("short + long = total", () => expect(v(m.shortTermLiabilities) + v(m.longTermLiabilities)).toBeCloseTo(2000000));
});

describe("cash flow and debt", () => {
  const m = computeMetrics(H());
  it("income", () => expect(v(m.income)).toBe(120000));
  it("expenditure includes repayments", () => expect(v(m.expenditure)).toBe(80000));
  it("cash flow", () => expect(v(m.cashFlow)).toBe(40000));
  it("disposable income", () => expect(v(m.disposableIncome)).toBe(60000));
  it("debt-to-income", () => expect(v(m.debtToIncome)).toBeCloseTo(2000000 / 1440000));
  it("repayment burden", () => expect(v(m.debtBurden)).toBeCloseTo(25000 / 120000));
  it("stable share", () => expect(v(m.stableShare)).toBe(0.75));
  it("top source share", () => expect(v(m.topSourceShare)).toBe(0.75));
});

describe("liquidity", () => {
  const m = computeMetrics(H());
  it("tiers, gross", () => expect([1, 2, 3, 4].map((t) => v(m.tier[t as 1]))).toEqual([200000, 300000, 500000, 4000000]));
  it("tiers, after default haircuts", () => expect([1, 2, 3, 4].map((t) => v(m.tierNet[t as 1]))).toEqual([200000, 294000, 450000, 3200000]));
  it("emergency coverage", () => expect(v(m.emergencyMonths)).toBeCloseTo(494000 / 60000));
  it("immediate coverage", () => expect(v(m.immediateMonths)).toBeCloseTo(200000 / 60000));
  it("liquid to expenditure", () => expect(v(m.liquidToExpenditure)).toBeCloseTo(494000 / 80000));
  it("no shortfall above target", () => expect(v(m.shortfall)).toBe(0));
  it("shortfall below target", () => expect(v(computeMetrics({ ...H(), targetMonths: 12 }).shortfall)).toBe(720000 - 494000));
  it("illiquid dependence", () => expect(v(m.illiquidShare)).toBeCloseTo(0.8));
  it("tier override", () => {
    const h = H(); h.assets[1].tier = 4;
    expect(v(computeMetrics(h).accessible)).toBe(200000);
  });
  it("haircut override of zero is respected", () => {
    const h = H(); h.assets[1].haircut = 0;
    expect(v(computeMetrics(h).accessible)).toBe(500000);
  });
});

describe("principal due within 12 months", () => {
  it("credit card is all short-term", () => expect(dueWithin12(liab({ category: "credit_card", months: null }))).toBe(120000));
  it("loan ending within a year", () => expect(dueWithin12(liab({ months: 10 }))).toBe(120000));
  it("zero-rate, 24 months", () => expect(dueWithin12(liab({}))).toBe(60000));
  it("unknown rate is straight-line", () => expect(dueWithin12(liab({ rate: null, months: 36 }))).toBe(40000));
  it("amortising loan matches a month-by-month schedule", () => {
    let b = 2000000; const p = emi(b, 9, 120);
    for (let k = 0; k < 12; k++) b -= p - b * 0.0075;
    expect(dueWithin12(liab({ balance: 2000000, rate: 9, months: 120 }))).toBeCloseTo(2000000 - b, 4);
  });
  it("unknown term is unknown", () => expect(dueWithin12(liab({ months: null, payment: null }))).toBeNull());
});

describe("edge cases", () => {
  it("a blank profile produces no numbers", () => {
    const m = computeMetrics(emptyHousehold());
    for (const r of [m.totalAssets, m.netWorth, m.cashFlow, m.emergencyMonths, m.debtBurden]) expect(r.ok).toBe(false);
  });
  it("confirmed-empty liabilities count as zero", () => {
    const m = computeMetrics({ ...H(), liabilities: [], none: { liabilities: true } });
    expect(v(m.totalLiabilities)).toBe(0); expect(v(m.debtBurden)).toBe(0);
    expect(m.liabilityConcentration.ok).toBe(false);
  });
  it("unconfirmed-empty liabilities are unknown", () => expect(computeMetrics({ ...H(), liabilities: [] }).netWorth.ok).toBe(false));
  it("a missing asset value is not treated as zero", () => {
    const h = H(); h.assets[0].value = null;
    const r = computeMetrics(h).totalAssets;
    expect(r.ok).toBe(false); if (!r.ok) expect(r.reason).toContain("S");
  });
  it("a missing repayment blocks cash flow but not net worth", () => {
    const h = H(); h.liabilities[0].payment = null;
    const m = computeMetrics(h); expect(m.cashFlow.ok).toBe(false); expect(m.netWorth.ok).toBe(true);
  });
  it("zero-valued assets", () => {
    const m = computeMetrics({ ...H(), assets: [{ id: "z", category: "cash", name: "", value: 0 }] });
    expect(v(m.totalAssets)).toBe(0); expect(m.illiquidShare.ok).toBe(false); expect(m.assetConcentration.ok).toBe(false);
  });
  it("zero income with debt", () => {
    const h = H(); h.incomes.forEach((i) => (i.monthly = 0));
    const m = computeMetrics(h); expect(m.debtBurden.ok).toBe(false); expect(v(m.cashFlow)).toBe(-80000);
  });
  it("negative cash flow", () => {
    const h = H(); h.expenses[0].monthly = 150000;
    expect(v(computeMetrics(h).cashFlow)).toBe(-75000);
  });
  it("high debt gives negative net worth", () => {
    const h = H(); h.liabilities[0].balance = 9000000;
    expect(v(computeMetrics(h).netWorth)).toBe(-4000000);
  });
  it("fully illiquid", () => {
    const h = H(); h.assets = [h.assets[3]];
    const m = computeMetrics(h); expect(v(m.illiquidShare)).toBe(1); expect(v(m.emergencyMonths)).toBe(0);
  });
  it("many income sources", () => {
    const h = H(); h.incomes = Array.from({ length: 10 }, (_, k) => ({ id: `${k}`, category: "other", name: "", monthly: 10000, stable: true }));
    const m = computeMetrics(h); expect(v(m.income)).toBe(100000); expect(v(m.topSourceShare)).toBeCloseTo(0.1);
  });
  it("several assets in one category are grouped", () => {
    const h = H(); h.assets.push({ id: "p2", category: "residential_property", name: "Flat 2", value: 1000000 });
    const s = computeMetrics(h).assetSlices; expect(s[0].value).toBe(5000000); expect(s).toHaveLength(4);
  });
});

describe("validation", () => {
  it("accepts a valid household", () => expect(householdSchema.safeParse(H()).success).toBe(true));
  it.each([-1, Infinity, NaN, 1e16])("rejects asset value %s", (bad) => {
    const h = H(); h.assets[0].value = bad;
    expect(householdSchema.safeParse(h).success).toBe(false);
  });
  it("rejects unknown categories", () => {
    const h = H() as any; h.assets[0].category = "crypto_moon";
    expect(householdSchema.safeParse(h).success).toBe(false);
  });
  it("rejects a haircut over 100", () => {
    const h = H(); h.assets[0].haircut = 140;
    expect(householdSchema.safeParse(h).success).toBe(false);
  });
});

describe("inflation", () => {
  it("real value after 10 years at 6%", () => expect(realValue(1000000, 6, 10)).toBeCloseTo(558394.78, 1));
  it("future cost after 10 years at 6%", () => expect(futureCost(1000000, 6, 10)).toBeCloseTo(1790847.7, 1));
  it("zero years changes nothing", () => expect(realValue(5, 9, 0)).toBe(5));
  it("deflation raises real value", () => expect(realValue(100, -2, 1)).toBeCloseTo(102.04, 2));
  it("personal rate is expenditure-weighted", () => {
    const r = personalInflation(H().expenses)!;
    expect(r.rate).toBeCloseTo((35000 * 8.64 + 20000 * 2.98) / 55000);
  });
  it("mapping override to headline", () => expect(personalInflation([H().expenses[0]], { food: null })!.rate).toBe(6.17));
  it("no expenses, no estimate", () => expect(personalInflation([])).toBeNull());
  it("transcribed CPI weights sum to 100", () => expect(CPI.divisions.reduce((s, d) => s + d.weight, 0)).toBeCloseTo(100, 1));
  it("transcribed division rates roughly reproduce headline", () =>
    expect(Math.abs(CPI.divisions.reduce((s, d) => s + d.weight * d.inflation, 0) / 100 - CPI.headline)).toBeLessThan(0.3));
});

describe("shocks", () => {
  const run = (p: object) => runScenario(H(), { ...noShock(), ...p });
  it("no shock reproduces the baseline", () => {
    const r = run({}); expect(v(r.scenario.cashFlow)).toBe(v(r.base.cashFlow)); expect(v(r.scenario.netWorth)).toBe(v(r.base.netWorth));
  });
  it("EMI textbook value", () => expect(emi(1000000, 12, 12)).toBeCloseTo(88848.79, 2));
  it("stable income cut leaves variable income alone", () => expect(v(run({ stableIncomeCut: 50 }).scenario.income)).toBe(75000));
  it("variable income cut", () => expect(v(run({ variableIncomeCut: 100 }).scenario.income)).toBe(90000));
  it("one source disappears", () => expect(v(run({ lostIncomeId: "i1" }).scenario.income)).toBe(30000));
  it("rental cut only hits rent", () => expect(v(run({ rentalCut: 100 }).scenario.income)).toBe(120000));
  it("interest income change", () => {
    const h = H(); h.incomes.push({ id: "i3", category: "interest", name: "", monthly: 10000, stable: true });
    expect(v(runScenario(h, { ...noShock(), interestIncomeChange: -30 }).scenario.income)).toBe(127000);
  });
  it("inflation hits essentials only", () => expect(v(run({ inflation: 10 }).scenario.livingCosts)).toBeCloseTo(58500));
  it("general rise hits everything", () => expect(v(run({ generalRise: 10 }).scenario.livingCosts)).toBeCloseTo(60500));
  it.each(["healthcare", "education", "housing"] as const)("%s rise hits its own category", (cat) => {
    const h = H(); h.expenses.push({ id: "c", category: cat, name: "", monthly: 10000, essential: true });
    expect(v(runScenario(h, { ...noShock(), [`${cat}Rise`]: 20 }).scenario.livingCosts)).toBeCloseTo(67000);
  });
  it("rate rise adds the change in EMI", () => {
    expect(v(run({ rateChange: 2 }).scenario.debtPayments)).toBeCloseTo(25000 + emi(2e6, 11, 120) - emi(2e6, 9, 120), 6);
  });
  it("fixed loans do not reprice", () => {
    const h = H(); h.liabilities[0].floating = false;
    expect(v(runScenario(h, { ...noShock(), rateChange: 2 }).scenario.debtPayments)).toBe(25000);
  });
  it("floating loan with missing term is flagged, not guessed", () => {
    const h = H(); h.liabilities[0].months = null; h.liabilities[0].payment = 1000;
    expect(runScenario(h, { ...noShock(), rateChange: 2 }).notes[0]).toContain("not applied");
  });
  it("market fall", () => expect(v(run({ marketFall: 20 }).scenario.netWorth)).toBe(2900000));
  it("property fall", () => expect(v(run({ propertyFall: 25 }).scenario.netWorth)).toBe(2000000));
  it("one-off cost drains tier 1 first", () => {
    const r = applyShock(H(), { ...noShock(), oneOff: 150000 });
    expect(r.household.assets[0].value).toBe(50000); expect(r.household.assets[1].value).toBe(300000);
  });
  it("one-off cost spills to tier 2 with the haircut grossed up", () => {
    const r = applyShock(H(), { ...noShock(), oneOff: 298000 });
    expect(r.household.assets[1].value).toBeCloseTo(200000); expect(v(run({ oneOff: 298000 }).scenario.accessible)).toBeCloseTo(196000);
  });
  it("one-off larger than liquid assets becomes a liability", () => {
    const r = run({ oneOff: 594000 });
    expect(v(r.scenario.totalLiabilities)).toBeCloseTo(2100000); expect(r.exhaustedIn).toBe(0);
  });
  it("months until funds run out", () => {
    const h = H(); h.expenses[0].monthly = 124400; // flow = -49,400
    const r = runScenario(h, noShock());
    expect(r.exhaustedIn).toBe(10); expect(r.horizonShortfall).toBeCloseTo(98800);
  });
  it("is deterministic", () => expect(run({ inflation: 7, rateChange: 1 })).toEqual(run({ inflation: 7, rateChange: 1 })));
  it("does not mutate the input", () => {
    const h = H(), copy = structuredClone(h);
    runScenario(h, { ...noShock(), oneOff: 9e6, marketFall: 90, rateChange: 5, stableIncomeCut: 100 });
    expect(h).toEqual(copy);
  });
  it("extreme but valid assumptions stay finite", () => {
    const r = run({ stableIncomeCut: 100, variableIncomeCut: 100, generalRise: 300, inflation: 300, rateChange: 20, marketFall: 100, propertyFall: 100, oneOff: 1e10, horizon: 120 });
    expect(r.path!.every((p) => Number.isFinite(p.balance))).toBe(true);
  });
});

describe("resilience", () => {
  it("weights sum to 100", () => expect(COMPONENTS.reduce((s, c) => s + c.weight, 0)).toBe(100));
  it("interpolation in both directions", () => {
    expect(interpolate(6, 0, 12)).toBe(50); expect(interpolate(0.3, 0.5, 0.1)).toBeCloseTo(50);
    expect(interpolate(99, 0, 12)).toBe(100); expect(interpolate(0.9, 0.5, 0.1)).toBe(0);
  });
  it("matches a hand calculation", () => {
    const h = H(), m = computeMetrics(h);
    const s = (x: number, z: number, f: number) => Math.min(1, Math.max(0, (x - z) / (f - z))) * 100;
    const expected =
      0.20 * s(494000 / 60000, 0, 12) + 0.15 * s(25000 / 120000, 0.5, 0.1) + 0.12 * s(0.5, 0.95, 0.4) +
      0.10 * s(494000 / v(m.shortTermLiabilities), 0, 2) + 0.10 * s(1 / 3, 0, 0.3) + 0.10 * 75 +
      0.10 * s(0.8, 0.95, 0.4) + 0.08 * s(0.75, 1, 0.5) + 0.05 * s(3500 / 120000, 0.09, 0.03);
    expect(v(computeResilience(h).total)).toBeCloseTo(expected, 8);
  });
  it("refuses a partial score", () => {
    const h = H(); h.liabilities[0].months = null; h.liabilities[0].payment = 1000;
    expect(computeResilience(h).total.ok).toBe(false);
  });
  it.each(SAMPLES.map((s) => [s.title, s.household] as const))("sample “%s” is valid and fully scorable", (_, h) => {
    expect(householdSchema.safeParse(h).success).toBe(true);
    const t = v(computeResilience(h).total); expect(t).toBeGreaterThanOrEqual(0); expect(t).toBeLessThanOrEqual(100);
  });
});

describe("currency formatting", () => {
  it.each([[0, "₹0"], [45000, "₹45,000"], [250000, "₹2.5 lakh"], [16500000, "₹1.65 crore"], [-300000, "−₹3 lakh"]])("%i → %s", (n, s) => expect(inr(n)).toBe(s));
});

import { parse as parseWB } from "@/lib/data/worldbank";
describe("World Bank response parsing", () => {
  it("drops null years and sorts newest first", () => {
    const r = parseWB([{ lastupdated: "2026-10-01" }, [{ date: "2024", value: 4.9 }, { date: "2026", value: null }, { date: "2025", value: 2.4 }]]);
    expect(r.points).toEqual([{ year: "2025", value: 2.4 }, { year: "2024", value: 4.9 }]);
  });
  it("rejects an error payload", () => expect(() => parseWB([{ message: [{ id: "120" }] }])).toThrow());
  it("rejects a series with no observations", () => expect(() => parseWB([{}, []])).toThrow());
});

describe("resilience ceilings", () => {
  const make = (savings: number, spend = 30000) => ({
    name: "t", targetMonths: 6, none: { liabilities: true },
    assets: [{ id: "a", name: "", category: "savings" as const, value: savings }], liabilities: [],
    incomes: ["i", "j"].map((id) => ({ id, name: "", category: "salary" as const, monthly: 50000, stable: true })),
    expenses: [{ id: "e", name: "", category: "food" as const, monthly: spend, essential: true }, { id: "d", name: "", category: "discretionary" as const, monthly: 0, essential: false }],
  });
  const score = (h: ReturnType<typeof make>) => (computeResilience(h).total as { value: number }).value;
  it("no savings cannot score above fragile", () => expect(score(make(1))).toBe(34));
  it("under three months is capped at exposed", () => expect(score(make(60000))).toBe(54));
  it("three months or more is not capped", () => expect(computeResilience(make(90000)).cap).toBeNull());
  it("a monthly deficit is capped", () => {
    const h = make(5000000); h.expenses[1].monthly = 90000;
    const r = computeResilience(h);
    expect(r.total.ok && r.total.value <= 54).toBe(true);
  });
});

describe("months left, worked out when blank", () => {
  const loan = (balance: number, payment: number | null, rate: number | null, months: number | null = null) =>
    ({ id: "l", name: "", category: "home" as const, balance, payment, rate, months, floating: true });
  it("uses the loan formula when a rate is given", () => expect(estimateMonths(loan(3200000, 30000, 8.5))).toBe(200));
  it("divides when there is no rate", () => expect(estimateMonths(loan(120000, 5000, null))).toBe(24));
  it("is unknown if the repayment does not cover interest", () => expect(estimateMonths(loan(3200000, 20000, 8.5))).toBeNull());
  it("is unknown without a repayment", () => expect(estimateMonths(loan(100000, null, 9))).toBeNull());
  it("an entered value wins", () => expect(monthsLeft(loan(3200000, 30000, 8.5, 120))).toBe(120));
  it("short-term principal no longer needs months", () => expect(dueWithin12(loan(120000, 5000, null))).toBe(60000));
});
