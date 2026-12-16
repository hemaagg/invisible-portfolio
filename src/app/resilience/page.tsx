"use client";
import Link from "next/link";
import { NeedsHousehold, PageHead } from "@/components/ui";
import { useHousehold } from "@/lib/store/household";
import { band, computeResilience, type ComponentDef } from "@/lib/finance/resilience";
import { noShock, runScenario } from "@/lib/finance/shocks";
import { observe } from "@/lib/finance/observations";
import { months, pct, times } from "@/lib/format";

const fmt = (u: ComponentDef["unit"], v: number) => (u === "months" ? months(v) : u === "percent" ? pct(v) : times(v));

export default function Page() {
  const { household: h, shock } = useHousehold();
  const { components, total, cap } = computeResilience(h);
  const obs = observe(h);
  const shocked = JSON.stringify(shock) !== JSON.stringify(noShock());
  const after = shocked ? runScenario(h, shock).scenarioResilience : null;
  return (
    <>
      <PageHead title="Household financial resilience">How well placed is this household to absorb a disruption? Nine measures, each shown with its input, so the summary number can always be taken apart.</PageHead>
      <NeedsHousehold>
        <div className="wrap">
          <div className="panel grid gap-4 md:grid-cols-[auto_1fr] md:items-center md:gap-8">
            {total.ok ? <>
              <p className="font-serif text-forest"><span className="num text-6xl" data-testid="resilience-score">{Math.round(total.value)}</span><span className="text-2xl"> / 100</span></p>
              <div><h2 className="!text-2xl">{band(total.value)}</h2>
                {cap && <p className="mt-2 max-w-2xl border-l-4 border-terracotta pl-3 text-sm leading-relaxed" data-testid="resilience-cap">{cap.reason} Without the cap, the nine measures below add up to {Math.round(cap.uncapped)}.</p>}
                <p className="mt-2 max-w-2xl text-sm leading-relaxed">This is an experimental analytical indicator. Its weights and thresholds are design choices, it has not been validated against real household outcomes, and it is not a credit score or a probability of anything.</p></div>
            </> : <>
              <p className="font-serif text-2xl text-espresso/70">No score yet</p>
              <p className="text-sm leading-relaxed">{total.reason} We do not show a partial score, because it would look more certain than it is. The rows below say what is missing. <Link className="link" href="/profile">Complete your household</Link></p>
            </>}
          </div>

          <h2 className="mt-12">What the score is made of</h2>
          <ul className="mt-5 divide-y divide-stone border-y border-stone">
            {components.map((c) => (
              <li key={c.key} className="grid gap-2 py-4 md:grid-cols-[14rem_1fr_9rem] md:gap-6">
                <div><h3 className="text-lg">{c.label}</h3><p className="text-xs text-olive-ink">Weight {c.weight}%</p></div>
                <div className="text-sm">
                  <p>{c.measure}</p>
                  {c.input.ok ? <>
                    <div className="mt-2 h-2 bg-cream" aria-hidden="true"><div className="h-full bg-forest" style={{ width: `${c.score.ok ? c.score.value : 0}%` }} /></div>
                    <p className="mt-2 text-xs text-espresso/75">{c.key === "shortTerm" && c.input.value === 2 ? "Scored in full if nothing falls due within a year. " : ""}{c.why} Scores 0 at {fmt(c.unit, c.zeroAt)} and 100 at {fmt(c.unit, c.fullAt)}.</p>
                  </> : <p className="mt-2 text-xs text-clay-ink">{c.input.reason}</p>}
                </div>
                <div className="num text-sm md:text-right">{c.input.ok && c.score.ok ? <><span className="block font-serif text-xl text-forest">{fmt(c.unit, c.input.value)}</span>{((c.weight * c.score.value) / 100).toFixed(1)} of {c.weight} points</> : "Unavailable"}</div>
              </li>
            ))}
          </ul>

          {after && (
            <section className="mt-12">
              <h2>Why the score changes in your current scenario</h2>
              {total.ok && after.total.ok ? <>
                <p className="mt-3">With the assumptions set in the <Link className="link" href="/shock-lab">shock lab</Link>, the indicator moves from <strong>{Math.round(total.value)}</strong> to <strong>{Math.round(after.total.value)}</strong>.</p>
                <ul className="mt-3 space-y-1 text-sm">
                  {after.components.map((c, i) => {
                    const b = components[i];
                    if (!c.score.ok || !b.score.ok || !c.input.ok || !b.input.ok) return null;
                    const d = (c.weight * (c.score.value - b.score.value)) / 100;
                    if (Math.abs(d) < 0.05) return null;
                    return <li key={c.key}>{c.label}: {fmt(c.unit, b.input.value)} → {fmt(c.unit, c.input.value)}, <span className="num font-medium">{d > 0 ? "+" : "−"}{Math.abs(d).toFixed(1)} points</span></li>;
                  })}
                </ul>
              </> : <p className="mt-3 text-sm">The scenario score cannot be calculated: {(!after.total.ok && after.total.reason) || (!total.ok && total.reason)}</p>}
            </section>
          )}

          {obs.length > 0 && (
            <section className="mt-12">
              <h2>Observations</h2>
              <div className="mt-5 grid gap-6 md:grid-cols-2">
                {obs.map((o) => <div key={o.title} className="border-t border-taupe pt-3"><h3 className="text-lg">{o.title}</h3><p className="mt-2 text-sm leading-relaxed">{o.body}</p></div>)}
              </div>
            </section>
          )}
          <p className="mt-10 text-sm"><Link className="link" href="/methodology#resilience">Read the full method and its limitations</Link></p>
        </div>
      </NeedsHousehold>
    </>
  );
}
