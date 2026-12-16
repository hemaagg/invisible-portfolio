/** Rule-based, factual observations. Each sentence is triggered by a stated threshold. No advice. */
import { computeMetrics } from "./metrics";
import { inr, months, pct } from "@/lib/format";
import type { Household } from "./types";

export function observe(h: Household): { title: string; body: string }[] {
  const m = computeMetrics(h);
  const out: { title: string; body: string }[] = [];
  if (m.illiquidShare.ok && m.illiquidShare.value >= 0.6)
    out.push({ title: "Most of this wealth is hard to spend", body: `${pct(m.illiquidShare.value)} of total assets are in Tier 4. Net worth may look comfortable while the money available for a sudden expense is much smaller.` });
  if (m.emergencyMonths.ok && m.emergencyMonths.value < h.targetMonths && m.shortfall.ok)
    out.push({ title: "The buffer is below the chosen target", body: `Accessible funds cover ${months(m.emergencyMonths.value)} of essential costs and repayments. Reaching the ${h.targetMonths}-month target would take another ${inr(m.shortfall.value)}.` });
  if (m.emergencyMonths.ok && m.emergencyMonths.value >= h.targetMonths)
    out.push({ title: "The buffer meets the chosen target", body: `Accessible funds cover ${months(m.emergencyMonths.value)} of essential costs and repayments, against a target of ${h.targetMonths}.` });
  if (m.cashFlow.ok && m.cashFlow.value < 0)
    out.push({ title: "Spending currently exceeds income", body: `The household is short by ${inr(-m.cashFlow.value)} a month before any shock is applied.` });
  if (m.debtBurden.ok && m.debtBurden.value >= 0.35)
    out.push({ title: "Repayments take a large share of income", body: `${pct(m.debtBurden.value)} of monthly income goes to debt repayments (this note appears at 35% or more).` });
  if (m.topSourceShare.ok && m.topSourceShare.value >= 0.8)
    out.push({ title: "Income depends heavily on one source", body: `The largest source provides ${pct(m.topSourceShare.value)} of household income.` });
  if (m.stableShare.ok && m.stableShare.value < 0.5)
    out.push({ title: "Most income is variable", body: `Only ${pct(m.stableShare.value)} of income is marked stable, so an average month may overstate what is available in a bad one.` });
  if (m.assetConcentration.ok && m.assetConcentration.value >= 0.5 && m.assetSlices[0])
    out.push({ title: "Assets are concentrated", body: `${m.assetSlices[0].label} accounts for ${pct(m.assetSlices[0].share)} of total assets, so a price fall in that one category would move the whole balance sheet.` });
  if (m.netWorth.ok && m.netWorth.value < 0)
    out.push({ title: "Liabilities exceed assets", body: `Net worth is ${inr(m.netWorth.value)}. This is common early in life with education or home debt; what matters alongside it is whether cash flow can service the debt.` });
  return out;
}
