"use client";
import Link from "next/link";
import { useState } from "react";
import { Strata, TIER_COLORS, DEBT_COLORS, type Column } from "./strata";
import { SAMPLES } from "@/lib/data/samples";
import { computeMetrics } from "@/lib/finance/metrics";
import { inr, months, show } from "@/lib/format";

const sample = SAMPLES[0];
const m = computeMetrics(sample.household);
const val = (c: string) => sample.household.assets.filter((a) => a.category === c).reduce((s, a) => s + (a.value ?? 0), 0);

const views: Record<"visible" | "whole", Column[]> = {
  visible: [{ title: "Investments", layers: [{ key: "mf", label: "Index fund", value: val("mutual_fund"), color: TIER_COLORS[3] }, { key: "pad", label: "", value: 0.01, color: TIER_COLORS[3] }] }],
  whole: [
    { title: "Owns", layers: [
      { key: "sav", label: "Savings", value: val("savings"), color: TIER_COLORS[1] },
      { key: "mf", label: "Index fund", value: val("mutual_fund"), color: TIER_COLORS[3] },
      { key: "gold", label: "Jewellery", value: val("gold"), color: "#8F7E66" },
      { key: "flat", label: "Flat", value: val("residential_property"), color: TIER_COLORS[4] },
    ]},
    { title: "Owes", layers: [
      { key: "car", label: "Car loan", value: 420000, color: DEBT_COLORS[1] },
      { key: "home", label: "Home loan", value: 7200000, color: DEBT_COLORS[0] },
    ]},
  ],
};

export function HomeDemo() {
  const [view, setView] = useState<"visible" | "whole">("whole");
  return (
    <section className="wrap grid items-center gap-8 pt-10 md:grid-cols-[6fr_6fr] md:pt-16">
      <div>
        <h1 className="!text-5xl md:!text-6xl">Your wealth is more than what you invest.</h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed">A household can own a ₹1.6 crore flat and still struggle to find ₹5 lakh in a week. See your complete position: what you own, what you owe, what you could actually spend, and what a bad year would do.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link className="btn" href="/profile">Start with your household</Link>
          <Link className="btn-quiet" href="/compare#samples">Explore a fictional one</Link>
        </div>
        <p className="mt-3 text-sm text-olive-ink">Free. No account needed. Your figures stay in your browser.</p>
      </div>
      <div>
        <div className="flex border-b border-stone" role="group" aria-label="Choose a view">
          {([["visible", "What a portfolio app sees"], ["whole", "What the household has"]] as const).map(([k, t]) => (
            <button key={k} aria-pressed={view === k} onClick={() => setView(k)}
              className={`min-h-11 flex-1 border-b-2 px-2 text-sm ${view === k ? "border-forest font-medium text-forest" : "border-transparent"}`}>{t}</button>
          ))}
        </div>
        <Strata columns={views[view]} description={view === "visible" ? "A single thin layer: one index fund worth 4 lakh rupees." : "Two columns. Assets: a flat worth 1.65 crore dominates, with thin layers of jewellery, funds and savings. Debts: a 72 lakh home loan and a small car loan."} />
        <dl className="grid grid-cols-2 gap-4 text-sm" aria-live="polite">
          {view === "visible" ? <>
            <div><dt className="text-olive-ink">Portfolio value</dt><dd className="num font-serif text-2xl text-forest">{inr(val("mutual_fund"))}</dd></div>
            <div><dt className="text-olive-ink">What it says about an emergency</dt><dd className="font-serif text-2xl text-forest">Nothing</dd></div>
          </> : <>
            <div><dt className="text-olive-ink">Net worth</dt><dd className="num font-serif text-2xl text-forest">{show(m.netWorth, inr)}</dd></div>
            <div><dt className="text-olive-ink">Emergency coverage</dt><dd className="num font-serif text-2xl text-clay-ink">{show(m.emergencyMonths, months)}</dd></div>
          </>}
        </dl>
        <p className="mt-3 text-xs text-espresso/70">A fictional household, calculated live by the same code that will analyse yours.</p>
      </div>
    </section>
  );
}
