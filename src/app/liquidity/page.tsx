"use client";
import { NeedsHousehold, NumberInput, PageHead, Stat } from "@/components/ui";
import { TIER_COLORS } from "@/components/strata";
import { useHousehold } from "@/lib/store/household";
import { computeMetrics, haircutOf, label, tierOf } from "@/lib/finance/metrics";
import { ASSETS, TIERS } from "@/lib/finance/categories";
import { inr, months, pct } from "@/lib/format";
import type { Asset, Tier } from "@/lib/finance/types";

export default function Page() {
  const { household: h, update } = useHousehold();
  const m = computeMetrics(h);
  const patch = (id: string, p: Partial<Asset>) => update((x) => ({ ...x, assets: x.assets.map((a) => (a.id === id ? { ...a, ...p } : a)) }));
  return (
    <>
      <PageHead title="Liquidity">Being wealthy and having money available are different things. Each asset is placed in one of four tiers by how quickly it could become cash, and discounted by a haircut for penalties, price risk or a forced sale.</PageHead>
      <NeedsHousehold>
        <div className="wrap">
          <dl className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            <Stat label="Immediately available" result={m.tierNet[1]} format={inr} formula="Tier 1 after haircuts" />
            <Stat label="Short-term liquidity" result={m.accessible} format={inr} formula="Tier 1 + Tier 2, after haircuts" />
            <Stat label="Liquid assets vs monthly spending" result={m.liquidToExpenditure} format={months} formula="Short-term liquidity ÷ all monthly expenditure, including repayments" />
            <Stat label="Emergency coverage" result={m.emergencyMonths} format={months} formula="Short-term liquidity ÷ (essential costs + repayments)" />
            <Stat label="Coverage from Tier 1 alone" result={m.immediateMonths} format={months} formula="Tier 1 ÷ (essential costs + repayments)" />
            <Stat label="Dependence on illiquid wealth" result={m.illiquidShare} format={pct} formula="Tier 4 ÷ total assets" />
            <Stat label={`Shortfall against a ${h.targetMonths}-month target`} result={m.shortfall} format={inr} formula={`max(0, ${h.targetMonths} × (essential costs + repayments) − short-term liquidity)`} />
          </dl>
          <div className="mt-6 max-w-xs"><NumberInput label="Emergency fund target, in months" integer max={60} value={h.targetMonths} onChange={(v) => update((x) => ({ ...x, targetMonths: Math.max(1, v ?? 6) }))} /></div>

          <h2 className="mt-14">Where each asset sits</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed">The defaults are starting assumptions. You know your assets better: move a tax-saver FD to Tier 4, or a gold ETF to Tier 3, and everything recalculates.</p>
          <div className="mt-6 space-y-8">
            {([1, 2, 3, 4] as Tier[]).map((t) => {
              const items = h.assets.filter((a) => tierOf(a) === t);
              return (
                <section key={t} className="border-l-8 pl-4 md:pl-6" style={{ borderColor: TIER_COLORS[t] }}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3>Tier {t}: {TIERS[t].name}</h3>
                    <span className="num text-sm text-olive-ink">{m.tier[t].ok ? `${inr((m.tier[t] as {value:number}).value)} gross, ${inr((m.tierNet[t] as {value:number}).value)} after haircuts` : "Total unavailable until every asset has a value"}</span>
                  </div>
                  <p className="mt-1 text-sm">{TIERS[t].time}. {TIERS[t].body}</p>
                  {items.length === 0 ? <p className="mt-3 text-sm text-espresso/60">No assets in this tier.</p> : (
                    <ul className="mt-3 divide-y divide-stone border-y border-stone">
                      {items.map((a) => {
                        const name = label(a, ASSETS[a.category].label);
                        return (
                          <li key={a.id} className="grid items-center gap-2 py-3 text-sm sm:grid-cols-[1fr_8rem_11rem_7.5rem]">
                            <span>{name}<span className="block text-xs text-espresso/70">{ASSETS[a.category].hint}</span></span>
                            <span className="num sm:text-right">{a.value === null ? "No value entered" : inr(a.value)}</span>
                            <select className="field" aria-label={`Liquidity tier for ${name}`} value={t} onChange={(e) => patch(a.id, { tier: Number(e.target.value) as Tier })}>
                              {([1, 2, 3, 4] as Tier[]).map((k) => <option key={k} value={k}>Tier {k}: {TIERS[k].short}</option>)}
                            </select>
                            <label className="flex items-center gap-2"><input className="field num !w-20" type="number" min={0} max={100} aria-label={`Haircut percent for ${name}`} value={haircutOf(a)}
                              onChange={(e) => patch(a.id, { haircut: e.target.value === "" ? null : Math.min(100, Math.max(0, Number(e.target.value))) })} /><span className="text-xs">% cut</span></label>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
          {h.assets.some((a) => a.tier != null || a.haircut != null) &&
            <button className="btn-quiet mt-6" onClick={() => update((x) => ({ ...x, assets: x.assets.map((a) => ({ ...a, tier: null, haircut: null })) }))}>Reset tiers and haircuts to defaults</button>}
        </div>
      </NeedsHousehold>
    </>
  );
}
