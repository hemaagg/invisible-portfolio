"use client";
import { useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { NumberInput, PageHead } from "@/components/ui";
import { useHousehold } from "@/lib/store/household";
import { computeMetrics } from "@/lib/finance/metrics";
import { DIVISION_FOR, futureCost, personalInflation, realValue } from "@/lib/finance/inflation";
import { EXPENSES } from "@/lib/finance/categories";
import { CPI } from "@/lib/data/cpi";
import { inr } from "@/lib/format";
import type { ExpenseCategory } from "@/lib/finance/types";

export default function Page() {
  const { household: h, ready } = useHousehold();
  const m = computeMetrics(h);
  const [rate, setRate] = useState(CPI.headline);
  const [years, setYears] = useState(10);
  const [amount, setAmount] = useState<number | null>(null);
  const [goal, setGoal] = useState<number | null>(2500000);
  const [mapping, setMapping] = useState<Partial<Record<ExpenseCategory, string | null>>>({});
  if (!ready) return <div className="wrap py-16 text-sm" role="status">Loading…</div>;

  const fromProfile = m.netWorth.ok && m.netWorth.value > 0 ? Math.round(m.netWorth.value) : null;
  const nominal = amount ?? fromProfile;
  const personal = personalInflation(h.expenses, mapping);
  const spend = m.livingCosts.ok && m.livingCosts.value > 0 ? m.livingCosts.value : null;
  const series = nominal === null ? [] : Array.from({ length: years + 1 }, (_, y) => ({ year: y, Nominal: nominal, Real: realValue(nominal, rate, y) }));

  return (
    <>
      <PageHead title="Inflation and purchasing power">The number of rupees you hold and what those rupees can buy are different quantities. Real value is nominal value divided by the price index relative to today.</PageHead>
      <div className="wrap grid grid-cols-1 gap-12">
        <section className="grid gap-8 lg:grid-cols-[5fr_7fr]">
          <div>
            <h2>What today’s money will be worth</h2>
            <div className="mt-5 space-y-4">
              <NumberInput label="Amount today (₹)" money value={nominal} onChange={setAmount} hint={fromProfile && amount === null ? "Filled in from your net worth. Type to change it." : "Enter any amount."} />
              <label className="block text-sm"><span className="flex justify-between"><span>Your assumed inflation rate</span><output className="num font-medium">{rate}% a year</output></span>
                <input type="range" aria-label="Your assumed inflation rate" className="h-9 w-full accent-forest" min={0} max={20} step={0.01} value={rate} onChange={(e) => setRate(Number(e.target.value))} /></label>
              <label className="block text-sm"><span className="flex justify-between"><span>Years ahead</span><output className="num font-medium">{years}</output></span>
                <input type="range" aria-label="Years ahead" className="h-9 w-full accent-forest" min={1} max={40} value={years} onChange={(e) => setYears(Number(e.target.value))} /></label>
              <p className="text-xs leading-relaxed text-olive-ink">Official reference: headline CPI inflation was {CPI.headline}% in {CPI.period} (provisional, published {CPI.published}). One month’s reading is not a long-run forecast. <a className="link" href={CPI.url} target="_blank" rel="noreferrer">MoSPI release</a></p>
            </div>
          </div>
          {nominal !== null ? (
            <figure>
              <figcaption className="leading-relaxed">At {rate}% a year, {inr(nominal)} held unchanged for {years} years buys what <strong className="num font-medium" data-testid="real-value">{inr(realValue(nominal, rate, years))}</strong> buys today.</figcaption>
              <div className="mt-4 h-72" aria-hidden="true">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={series}>
                    <CartesianGrid stroke="#D7CDBE" vertical={false} />
                    <XAxis dataKey="year" tick={{ fontSize: 11 }} stroke="#4F5943" />
                    <YAxis tickFormatter={(v) => inr(v)} width={82} tick={{ fontSize: 11 }} stroke="#4F5943" />
                    <Tooltip formatter={(v: number) => inr(v)} labelFormatter={(l) => `Year ${l}`} />
                    <Legend />
                    <Line dataKey="Nominal" stroke="#B4A38C" strokeDasharray="5 4" dot={false} isAnimationActive={false} />
                    <Line dataKey="Real" stroke="#263D32" strokeWidth={2} dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </figure>
          ) : <p className="panel self-start text-sm">Enter an amount to see how its purchasing power changes.</p>}
        </section>

        <section>
          <h2>What the future will cost</h2>
          <div className="mt-5 grid gap-8 md:grid-cols-2">
            <div className="panel">
              <h3>A long-term goal</h3>
              <div className="mt-3"><NumberInput label="Cost at today’s prices (₹)" money value={goal} onChange={setGoal} hint="For example, a degree or a wedding." /></div>
              <p className="mt-2 text-sm leading-relaxed">{goal === null ? "Enter a cost to see the inflation-adjusted figure." : <>In {years} years, at {rate}% a year, it would cost about <strong className="num font-medium">{inr(futureCost(goal, rate, years))}</strong>.</>}</p>
            </div>
            <div className="panel">
              <h3>Your monthly living costs</h3>
              <p className="mt-3 text-sm leading-relaxed">{spend === null ? "Add your expenses under Your household to see this. Loan repayments are excluded, because fixed EMIs do not rise with prices." : <>You spend {inr(spend)} a month today, excluding loan repayments. The same life in {years} years, at {rate}% a year, would cost about <strong className="num font-medium">{inr(futureCost(spend, rate, years))}</strong> a month.</>}</p>
            </div>
          </div>
        </section>

        <section>
          <h2>Your personal inflation rate</h2>
          <p className="mt-3 max-w-2xl leading-relaxed">Headline CPI weights prices by how India as a whole spends. This re-weights the published category rates for {CPI.period} by how your household spends.</p>
          {!personal ? <p className="panel mt-5 max-w-2xl text-sm">Add at least one monthly expense under Your household to calculate this.</p> : (
            <div className="mt-6">
              <p className="font-serif text-2xl text-forest">About <span className="num" data-testid="personal-rate">{personal.rate.toFixed(2)}%</span>, against a headline rate of {CPI.headline}%</p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[40rem] text-sm">
                  <thead><tr className="border-b border-taupe text-left text-olive-ink"><th className="py-2 font-medium">Your spending</th><th className="py-2 text-right font-medium">Per month</th><th className="py-2 text-right font-medium">Weight</th><th className="py-2 pl-4 font-medium">Matched to CPI division</th><th className="py-2 text-right font-medium">Inflation</th></tr></thead>
                  <tbody>{personal.lines.map((l) => (
                    <tr key={l.category} className="border-b border-stone">
                      <th scope="row" className="py-2 pr-2 text-left font-normal">{EXPENSES[l.category].label}</th>
                      <td className="num py-2 text-right">{inr(l.monthly)}</td>
                      <td className="num py-2 text-right">{(l.weight * 100).toFixed(1)}%</td>
                      <td className="py-2 pl-4"><select className="field" aria-label={`CPI division for ${EXPENSES[l.category].label}`} value={l.code ?? ""} onChange={(e) => setMapping({ ...mapping, [l.category]: e.target.value || null })}>
                        <option value="">Headline CPI (all items)</option>
                        {CPI.divisions.map((d) => <option key={d.code} value={d.code}>{d.name}</option>)}
                      </select></td>
                      <td className="num py-2 text-right">{l.rate.toFixed(2)}%</td>
                    </tr>))}</tbody>
                </table>
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <button className="btn-quiet" onClick={() => setRate(Math.min(20, Math.max(0, Math.round(personal.rate * 100) / 100)))}>Use this rate in the calculations above</button>
                {Object.keys(mapping).length > 0 && <button className="btn-quiet" onClick={() => setMapping({})}>Reset to the default matching ({Object.keys(DIVISION_FOR).length} categories)</button>}
              </div>
              <p className="mt-4 max-w-2xl text-xs leading-relaxed text-olive-ink">Method: Σ (your category share × that division’s year-on-year inflation). Limits: divisions are broad, your brands and city will differ, family support has no price index and defaults to headline, and loan repayments are excluded. Source: <a className="link" href={CPI.url} target="_blank" rel="noreferrer">{CPI.source}</a>.</p>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
