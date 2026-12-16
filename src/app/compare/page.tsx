"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageHead } from "@/components/ui";
import { useHousehold, hasData } from "@/lib/store/household";
import { SAMPLES } from "@/lib/data/samples";
import { computeMetrics, type Metrics, type Result } from "@/lib/finance/metrics";
import { computeResilience } from "@/lib/finance/resilience";
import { inr, months, pct, show } from "@/lib/format";

const ROWS: [string, (m: Metrics) => Result, (v: number) => string][] = [
  ["Net worth", (m) => m.netWorth, inr], ["Liquid assets, Tiers 1 and 2", (m) => m.accessible, inr],
  ["Repayment burden", (m) => m.debtBurden, pct], ["Debt-to-income", (m) => m.debtToIncome, (v) => `${v.toFixed(2)}×`],
  ["Share of income that is stable", (m) => m.stableShare, pct], ["Monthly cash flow", (m) => m.cashFlow, inr],
  ["Largest asset category", (m) => m.assetConcentration, pct], ["Illiquid share of assets", (m) => m.illiquidShare, pct],
  ["Emergency coverage", (m) => m.emergencyMonths, months],
];

export default function Page() {
  const { household, sample, load, ready } = useHousehold();
  const router = useRouter();
  const mine = ready && hasData(household) && !sample;
  const options = [...(mine ? [{ slug: "mine", title: `${household.name} (yours)`, household }] : []), ...SAMPLES];
  const [picked, setPicked] = useState<string[]>(["house-rich", "diversified"]);
  const cols = options.filter((o) => picked.includes(o.slug));
  const toggle = (slug: string) => setPicked((p) => (p.includes(slug) ? p.filter((x) => x !== slug) : [...p, slug]));
  return (
    <>
      <PageHead title="Compare households">Two households with similar net worth can have completely different vulnerabilities. This is about financial structure, so nothing here is ranked.</PageHead>
      <div className="wrap">
        <fieldset>
          <legend className="text-sm font-medium text-olive-ink">Choose households to place side by side</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {options.map((o) => (
              <label key={o.slug} className={`flex min-h-11 cursor-pointer items-center gap-2 border px-3 text-sm ${picked.includes(o.slug) ? "border-forest bg-cream" : "border-stone"}`}>
                <input type="checkbox" className="size-4 accent-forest" checked={picked.includes(o.slug)} onChange={() => toggle(o.slug)} />{o.title}
              </label>
            ))}
          </div>
        </fieldset>
        {cols.length === 0 ? <p className="panel mt-6 text-sm">Select at least one household to see the comparison.</p> : (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-sm" style={{ minWidth: `${14 + cols.length * 10}rem` }}>
              <caption className="pb-3 text-left text-xs text-olive-ink">All named households except your own are fictional. They are not real people and not representative of Indian households.</caption>
              <thead><tr className="border-b border-taupe"><th className="w-56" /><>{cols.map((c) => <th key={c.slug} scope="col" className="px-3 py-2 text-right align-bottom font-serif text-base font-medium text-forest">{c.title}</th>)}</></tr></thead>
              <tbody>
                {ROWS.map(([name, get, f]) => (
                  <tr key={name} className="border-b border-stone">
                    <th scope="row" className="py-3 text-left font-normal">{name}</th>
                    {cols.map((c) => <td key={c.slug} className="num px-3 py-3 text-right">{show(get(computeMetrics(c.household)), f)}</td>)}
                  </tr>
                ))}
                <tr className="border-b border-stone">
                  <th scope="row" className="py-3 text-left font-normal">Resilience indicator (experimental)</th>
                  {cols.map((c) => <td key={c.slug} className="num px-3 py-3 text-right">{show(computeResilience(c.household).total, (v) => `${Math.round(v)} / 100`)}</td>)}
                </tr>
              </tbody>
            </table>
          </div>
        )}
        <section id="samples" className="mt-16 scroll-mt-6">
          <h2>Five fictional households</h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed">Every figure below is invented to illustrate a different financial structure. Open one to explore all the tools with it.</p>
          <ul className="mt-6 divide-y divide-stone border-y border-stone">
            {SAMPLES.map((s) => (
              <li key={s.slug} className="grid items-start gap-3 py-5 md:grid-cols-[14rem_1fr_auto] md:gap-6">
                <h3 className="text-lg">{s.title}</h3>
                <div className="text-sm leading-relaxed"><p>{s.summary}</p><p className="mt-1 text-olive-ink">Assumptions: {s.assumptions}</p></div>
                <button className="btn-quiet justify-self-start" onClick={() => {
                  if (mine && !confirm("Opening a fictional household will replace the figures you entered in this browser. Save them to an account first if you want to keep them. Continue?")) return;
                  load(s.household, { sample: s.slug }); router.push("/balance-sheet");
                }}>Open this household</button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
