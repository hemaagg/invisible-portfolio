"use client";
import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { NeedsHousehold, NumberInput, PageHead } from "@/components/ui";
import { useHousehold } from "@/lib/store/household";
import { noShock, PRESETS, runScenario, type Shock } from "@/lib/finance/shocks";
import { label, type Result } from "@/lib/finance/metrics";
import { INCOMES } from "@/lib/finance/categories";
import { inr, months, pct } from "@/lib/format";

type NumKey = { [K in keyof Shock]: Shock[K] extends number ? K : never }[keyof Shock];
const GROUPS: { title: string; sliders: { k: NumKey; label: string; min: number; max: number; step: number; unit: string }[] }[] = [
  { title: "Income", sliders: [
    { k: "stableIncomeCut", label: "Stable income falls by", min: 0, max: 100, step: 5, unit: "%" },
    { k: "variableIncomeCut", label: "Variable income falls by", min: 0, max: 100, step: 5, unit: "%" },
    { k: "rentalCut", label: "Rental income falls by", min: 0, max: 100, step: 5, unit: "%" },
    { k: "interestIncomeChange", label: "Interest income changes by", min: -100, max: 100, step: 5, unit: "%" },
  ]},
  { title: "Spending", sliders: [
    { k: "generalRise", label: "All living costs rise by", min: 0, max: 100, step: 1, unit: "%" },
    { k: "healthcareRise", label: "Healthcare costs rise by", min: 0, max: 300, step: 5, unit: "%" },
    { k: "educationRise", label: "Education costs rise by", min: 0, max: 100, step: 5, unit: "%" },
    { k: "housingRise", label: "Housing costs rise by", min: 0, max: 100, step: 5, unit: "%" },
  ]},
  { title: "Prices and rates", sliders: [
    { k: "inflation", label: "Inflation lifts essential costs by", min: 0, max: 50, step: 1, unit: "%" },
    { k: "rateChange", label: "Floating loan rates change by", min: -3, max: 6, step: 0.25, unit: " points" },
  ]},
  { title: "Asset values", sliders: [
    { k: "marketFall", label: "Shares and mutual funds fall by", min: 0, max: 80, step: 5, unit: "%" },
    { k: "propertyFall", label: "Property values fall by", min: 0, max: 60, step: 5, unit: "%" },
  ]},
];

export default function Page() {
  const { household: h, shock, setShock, scenarios, setScenarios } = useHousehold();
  const r = useMemo(() => runScenario(h, shock), [h, shock]);
  const [name, setName] = useState("");
  const rows: { label: string; a: Result; b: Result; f: (v: number) => string }[] = [
    { label: "Monthly income", a: r.base.income, b: r.scenario.income, f: inr },
    { label: "Monthly expenditure", a: r.base.expenditure, b: r.scenario.expenditure, f: inr },
    { label: "Monthly cash flow", a: r.base.cashFlow, b: r.scenario.cashFlow, f: inr },
    { label: "Disposable income", a: r.base.disposableIncome, b: r.scenario.disposableIncome, f: inr },
    { label: "Emergency coverage", a: r.base.emergencyMonths, b: r.scenario.emergencyMonths, f: months },
    { label: "Repayment burden", a: r.base.debtBurden, b: r.scenario.debtBurden, f: pct },
    { label: "Net worth", a: r.base.netWorth, b: r.scenario.netWorth, f: inr },
    { label: `Shortfall against ${h.targetMonths}-month target`, a: r.base.shortfall, b: r.scenario.shortfall, f: inr },
    { label: "Resilience indicator", a: r.baseResilience.total, b: r.scenarioResilience.total, f: (v) => `${Math.round(v)} / 100` },
  ];
  return (
    <>
      <PageHead title="Financial shock lab">Change an assumption and see what it does to this household. These are deterministic what-if calculations. They are not forecasts, and the same inputs always give the same answer.</PageHead>
      <NeedsHousehold>
        <div className="wrap">
          <h3>Start from an example</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {PRESETS.map((p) => <button key={p.name} className="btn-quiet" title={p.describe} onClick={() => setShock({ ...noShock(), ...p.shock })}>{p.name}</button>)}
            <button className="btn-quiet" onClick={() => setShock(noShock())}>Reset</button>
          </div>
          <div className="mt-8 grid gap-10 lg:grid-cols-[5fr_7fr]">
            <div className="space-y-8">
              {GROUPS.map((g) => (
                <fieldset key={g.title}>
                  <legend className="font-serif text-xl text-forest">{g.title}</legend>
                  <div className="mt-2 space-y-3">
                    {g.sliders.map((s) => (
                      <label key={s.k} className="block text-sm">
                        <span className="flex justify-between"><span>{s.label}</span><output className="num font-medium">{shock[s.k]}{s.unit}</output></span>
                        <input type="range" aria-label={s.label} className="h-9 w-full accent-forest" min={s.min} max={s.max} step={s.step} value={shock[s.k]} onChange={(e) => setShock({ ...shock, [s.k]: Number(e.target.value) })} />
                      </label>
                    ))}
                    {g.title === "Income" && h.incomes.length > 0 && (
                      <label className="block text-sm"><span className="mb-1 block">One income source disappears</span>
                        <select className="field" value={shock.lostIncomeId ?? ""} onChange={(e) => setShock({ ...shock, lostIncomeId: e.target.value || null })}>
                          <option value="">None</option>
                          {h.incomes.map((i) => <option key={i.id} value={i.id}>{label(i, INCOMES[i.category])}</option>)}
                        </select></label>
                    )}
                    {g.title === "Spending" && <NumberInput label="One-off bill, paid now from liquid assets (₹)" money value={shock.oneOff || null} onChange={(v) => setShock({ ...shock, oneOff: v ?? 0 })} />}
                  </div>
                </fieldset>
              ))}
            </div>
            <div className="lg:sticky lg:top-4 lg:self-start">
              <p className="border-l-4 border-terracotta bg-cream px-4 py-3 font-serif text-xl text-forest" aria-live="polite" data-testid="scenario-status">{r.status}</p>
              <div className="mt-5 overflow-x-auto">
                <table className="w-full text-sm">
                  <caption className="sr-only">Baseline compared with the current scenario</caption>
                  <thead><tr className="border-b border-taupe text-left text-olive-ink"><th className="py-2 pr-2 font-medium">Measure</th><th className="py-2 pr-2 text-right font-medium">Today</th><th className="py-2 text-right font-medium">Scenario</th></tr></thead>
                  <tbody>{rows.map((row) => {
                    const changed = row.a.ok && row.b.ok && Math.abs(row.a.value - row.b.value) > 1e-9;
                    return (
                      <tr key={row.label} className="border-b border-stone">
                        <th scope="row" className="py-2 pr-2 text-left font-normal">{row.label}</th>
                        <td className="num py-2 pr-2 text-right">{row.a.ok ? row.f(row.a.value) : <span title={row.a.reason}>Unavailable</span>}</td>
                        <td className={`num py-2 text-right ${changed ? "font-semibold text-clay-ink" : ""}`}>{row.b.ok ? row.f(row.b.value) : <span title={row.b.reason}>Unavailable</span>}</td>
                      </tr>);
                  })}</tbody>
                </table>
              </div>
              {r.notes.map((n) => <p key={n} className="mt-3 text-xs text-clay-ink">{n}</p>)}
              {r.path && (
                <figure className="mt-8">
                  <figcaption className="text-sm"><strong className="font-medium">Liquid funds over the next {shock.horizon} months</strong>, assuming the scenario’s monthly cash flow continues unchanged. Starts at {inr(r.path[0].balance)} and ends at {inr(r.path[r.path.length - 1].balance)}.</figcaption>
                  <div className="mt-3 h-56" aria-hidden="true">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={r.path} margin={{ left: 4, right: 8, top: 8 }}>
                        <CartesianGrid stroke="#D7CDBE" vertical={false} />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#4F5943" />
                        <YAxis tickFormatter={(v) => inr(v)} width={78} tick={{ fontSize: 11 }} stroke="#4F5943" />
                        <Tooltip formatter={(v: number) => [inr(v), "Liquid funds"]} labelFormatter={(l) => `Month ${l}`} />
                        <ReferenceLine y={0} stroke="#84482E" />
                        <Area dataKey="balance" stroke="#263D32" fill="#A5AD93" fillOpacity={0.5} isAnimationActive={false} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                  <label className="mt-2 block text-sm"><span className="flex justify-between"><span>Months to look ahead</span><output className="num">{shock.horizon}</output></span>
                    <input type="range" aria-label="Months to look ahead" className="h-9 w-full accent-forest" min={6} max={60} step={6} value={shock.horizon} onChange={(e) => setShock({ ...shock, horizon: Number(e.target.value) })} /></label>
                </figure>
              )}
            </div>
          </div>

          <section className="mt-14">
            <h2>Compare scenarios</h2>
            <form className="mt-4 flex max-w-xl flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); setScenarios([...scenarios, { id: String(Date.now()), name: name.trim() || `Scenario ${scenarios.length + 1}`, shock }]); setName(""); }}>
              <input className="field min-w-0 flex-1" aria-label="Scenario name" placeholder="Name this scenario" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
              <button className="btn">Keep this scenario</button>
            </form>
            {scenarios.length === 0 ? <p className="mt-4 text-sm text-espresso/70">Kept scenarios appear here side by side, so you can see which shock does the most damage.</p> : (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[36rem] text-sm">
                  <thead><tr className="border-b border-taupe text-left text-olive-ink">{["Scenario", "Cash flow", "Coverage", "Net worth", "Outcome", ""].map((t, i) => <th key={i} className="py-2 pr-3 font-medium">{t}</th>)}</tr></thead>
                  <tbody>{scenarios.map((s) => {
                    const x = runScenario(h, s.shock);
                    const c = (q: Result, f: (v: number) => string) => (q.ok ? f(q.value) : "Unavailable");
                    return (
                      <tr key={s.id} className="border-b border-stone align-top">
                        <th scope="row" className="py-3 pr-3 text-left font-medium">{s.name}</th>
                        <td className="num py-3 pr-3">{c(x.scenario.cashFlow, inr)}</td>
                        <td className="num py-3 pr-3">{c(x.scenario.emergencyMonths, months)}</td>
                        <td className="num py-3 pr-3">{c(x.scenario.netWorth, inr)}</td>
                        <td className="py-3 pr-3">{x.status}</td>
                        <td className="py-3"><button className="link mr-3" onClick={() => setShock(s.shock)}>Open</button><button className="link" onClick={() => setScenarios(scenarios.filter((y) => y.id !== s.id))}>Delete</button></td>
                      </tr>);
                  })}</tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </NeedsHousehold>
    </>
  );
}
