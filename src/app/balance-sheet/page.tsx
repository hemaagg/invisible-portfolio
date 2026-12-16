"use client";
import { useMemo, useState } from "react";
import { NeedsHousehold, PageHead, Stat } from "@/components/ui";
import { DEBT_COLORS, LayerList, NET_COLOR, Strata, TIER_COLORS, type Column } from "@/components/strata";
import { useHousehold } from "@/lib/store/household";
import { computeMetrics, dueWithin12, hhi, slices, tierOf } from "@/lib/finance/metrics";
import { ASSETS, LIABILITIES, TIERS } from "@/lib/finance/categories";
import { inr, pct } from "@/lib/format";

export default function Page() {
  const { household: h } = useHousehold();
  const [selected, setSelected] = useState<string | null>(null);
  const m = useMemo(() => computeMetrics(h), [h]);
  const columns = useMemo<Column[]>(() => {
    const assets = slices(h.assets.filter((a) => (a.value ?? 0) > 0).map((a) => ({ key: `a:${a.category}:${tierOf(a)}`, label: `${ASSETS[a.category].label} (Tier ${tierOf(a)})`, value: a.value! })));
    const debts = slices(h.liabilities.filter((l) => (l.balance ?? 0) > 0).map((l) => ({ key: `l:${l.category}`, label: LIABILITIES[l.category], value: l.balance! })));
    const right = debts.map((s, i) => ({ ...s, color: DEBT_COLORS[i % 2] }));
    if (m.netWorth.ok && m.netWorth.value > 0) right.unshift({ key: "net", label: "Net worth", value: m.netWorth.value, share: 0, color: NET_COLOR });
    return [
      { title: "What you own", layers: assets.map((s) => ({ ...s, color: TIER_COLORS[Number(s.key.split(":")[2]) as 1] })).sort((a, b) => Number(a.key.split(":")[2]) - Number(b.key.split(":")[2])) },
      { title: "How it is funded", layers: right },
    ];
  }, [h, m]);

  const sel = columns.flatMap((c) => c.layers).find((l) => l.key === selected);
  const explain = () => {
    if (!sel) return "Select a layer, in the drawing or the list, to see what it contributes.";
    if (sel.key === "net") return `Net worth of ${inr(sel.value)} is the part of your assets not claimed by any lender. It is a measure of ownership. It says nothing about how quickly any of it could be spent.`;
    if (sel.key.startsWith("l:")) return `${sel.label}: ${inr(sel.value)}${m.totalLiabilities.ok ? `, ${pct(sel.value / m.totalLiabilities.value)} of everything the household owes` : ""}.`;
    const t = Number(sel.key.split(":")[2]) as 1;
    return `${sel.label}: ${inr(sel.value)}${m.totalAssets.ok ? `, ${pct(sel.value / m.totalAssets.value)} of total assets` : ""}. ${TIERS[t].name}. ${TIERS[t].body}`;
  };
  const toggle = (k: string) => setSelected((s) => (s === k ? null : k));

  return (
    <>
      <PageHead title="The invisible balance sheet">Net worth is one number. Underneath it are layers that behave very differently when money is needed. Darker layers are closer to cash.</PageHead>
      <NeedsHousehold>
        <div className="wrap grid gap-8 lg:grid-cols-[7fr_5fr]">
          <div>
            <Strata columns={columns} selected={selected} onSelect={toggle} description={`Balance sheet drawing. ${columns.map((c) => `${c.title}: ${c.layers.map((l) => `${l.label} ${inr(l.value)}`).join(", ") || "nothing entered"}`).join(". ")}`} />
            <p className="mt-2 min-h-16 border-l-4 border-terracotta bg-cream px-4 py-3 text-sm leading-relaxed" aria-live="polite">{explain()}</p>
          </div>
          <LayerList columns={columns} selected={selected} onSelect={toggle} />
        </div>
        <dl className="wrap mt-12 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          <Stat label="Net worth" result={m.netWorth} format={inr} formula="Total assets − total liabilities" />
          <Stat label="Total assets" result={m.totalAssets} format={inr} formula="Sum of all asset values, before haircuts" />
          <Stat label="Total liabilities" result={m.totalLiabilities} format={inr} formula="Sum of all outstanding balances" />
          <Stat label="Financial assets" result={m.financialAssets} format={inr} formula="Cash, accounts, deposits, funds, shares, bonds" />
          <Stat label="Physical assets" result={m.physicalAssets} format={inr} formula="Property, gold, other assets" />
          <Stat label="Liquid assets (Tiers 1 and 2)" result={m.accessible} format={inr} formula="After each asset’s haircut" />
          <Stat label="Illiquid assets (Tier 4)" result={m.tier[4]} format={inr} formula="Before haircuts" />
          <Stat label="Short-term liabilities" result={m.shortTermLiabilities} format={inr} formula="Principal due within 12 months; card balances in full" />
          <Stat label="Long-term liabilities" result={m.longTermLiabilities} format={inr} formula="Total liabilities − short-term liabilities" />
          <Stat label="Asset concentration" result={m.assetConcentration} format={pct} formula={`Largest category ÷ total assets${m.assetSlices[0] ? `. Largest: ${m.assetSlices[0].label}. HHI ${hhi(m.assetSlices).toFixed(2)}` : ""}`} />
          <Stat label="Debt concentration" result={m.liabilityConcentration} format={pct} formula={`Largest debt type ÷ total liabilities${m.liabilitySlices.length ? `. HHI ${hhi(m.liabilitySlices).toFixed(2)}` : ""}`} />
          <Stat label="Debt-to-income ratio" result={m.debtToIncome} format={(v) => `${v.toFixed(2)}×`} formula="Total liabilities ÷ annual take-home income" />
        </dl>
        {h.liabilities.some((l) => l.category !== "credit_card" && l.balance && l.months && l.months > 12 && dueWithin12(l) !== null && l.rate === null) &&
          <p className="wrap mt-6 text-xs text-clay-ink">Estimate: for loans with no interest rate entered, principal due this year assumes straight-line repayment.</p>}
      </NeedsHousehold>
    </>
  );
}
