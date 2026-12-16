import { PageHead } from "@/components/ui";
import { COMPONENTS } from "@/lib/finance/resilience";
import { ASSETS, TIERS } from "@/lib/finance/categories";
import { METHODS, CONCEPTS } from "@/lib/data/methods";

export const metadata = { title: "Methodology" };

export default function Page() {
  return (
    <>
      <PageHead title="Methodology">Every number in this product comes from a formula on this page. Each entry is written twice over: plainly enough to use, and precisely enough to check.</PageHead>
      <div className="wrap">
        <h2>The economic ideas behind it</h2>
        <dl className="mt-5 divide-y divide-stone border-y border-stone">
          {CONCEPTS.map((c) => <div key={c.name} className="grid gap-2 py-4 md:grid-cols-[15rem_1fr] md:gap-8"><dt className="font-serif text-lg text-forest">{c.name}</dt><dd className="max-w-[75ch] text-sm leading-relaxed">{c.body}</dd></div>)}
        </dl>
        <h2 className="mt-16">The metrics</h2>
        <p className="mt-3 text-sm">Open any metric for its definition, formula, variables, units, inputs, assumptions, interpretation, limitations and a worked example.</p>
        <div className="mt-5 divide-y divide-stone border-y border-stone">
          {METHODS.map((x) => (
            <details key={x.name} className="group py-1">
              <summary className="flex min-h-11 cursor-pointer items-center font-serif text-lg text-forest">{x.name}</summary>
              <dl className="grid gap-x-6 gap-y-2 pb-5 pt-2 text-sm leading-relaxed md:grid-cols-[9rem_1fr]">
                {([["Definition", x.definition], ["Formula", x.formula], ["Variables", x.variables], ["Units", x.units], ["Required inputs", x.inputs], ["Assumptions", x.assumptions], ["Interpretation", x.interpretation], ["Limitations", x.limitations], ["Example", x.example]] as const).map(([k, v]) => (
                  <div key={k} className="contents"><dt className="text-olive-ink">{k}</dt><dd className="max-w-[75ch]">{v}</dd></div>
                ))}
              </dl>
            </details>
          ))}
        </div>
        <h2 className="mt-16">Default liquidity assumptions</h2>
        <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[34rem] text-sm">
          <thead><tr className="border-b border-taupe text-left text-olive-ink"><th className="py-2 font-medium">Asset</th><th className="py-2 font-medium">Default tier</th><th className="py-2 text-right font-medium">Default haircut</th></tr></thead>
          <tbody>{Object.values(ASSETS).map((a) => <tr key={a.label} className="border-b border-stone"><th scope="row" className="py-2 text-left font-normal">{a.label}</th><td className="py-2">{a.tier}. {TIERS[a.tier].name}</td><td className="num py-2 text-right">{a.haircut}%</td></tr>)}</tbody>
        </table></div>
        <h2 id="resilience" className="mt-16 scroll-mt-6">The resilience indicator</h2>
        <p className="mt-4 max-w-[72ch] border-l-4 border-terracotta pl-4 text-sm leading-relaxed">Ceilings apply after the weighted score is calculated: at most 34 if accessible savings cover less than one month of essential costs and repayments, at most 54 if they cover less than three months, and at most 54 if monthly cash flow is negative. Without them, strengths such as having no debt could label a household with no savings as resilient.</p>
        <p className="mt-3 max-w-[75ch] text-sm leading-relaxed">For each component, let x be the measured ratio, z the value that scores 0 and f the value that scores 100. The component score is 100 × min(1, max(0, (x − z) / (f − z))). The indicator is the sum of weight × component score / 100. If any component cannot be calculated, no total is shown. If nothing falls due within 12 months, the short-term obligations component receives full marks.</p>
        <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[48rem] text-sm">
          <thead><tr className="border-b border-taupe text-left text-olive-ink"><th className="py-2 font-medium">Component</th><th className="py-2 font-medium">Measure</th><th className="py-2 text-right font-medium">Weight</th><th className="py-2 text-right font-medium">Scores 0 at</th><th className="py-2 text-right font-medium">Scores 100 at</th></tr></thead>
          <tbody>{COMPONENTS.map((c) => {
            const f = (v: number) => (c.unit === "months" ? `${v} months` : c.unit === "percent" ? `${Math.round(v * 100)}%` : `${v}×`);
            return <tr key={c.key} className="border-b border-stone"><th scope="row" className="py-2 pr-3 text-left font-normal">{c.label}</th><td className="py-2 pr-3">{c.measure}</td><td className="num py-2 text-right">{c.weight}%</td><td className="num py-2 text-right">{f(c.zeroAt)}</td><td className="num py-2 text-right">{f(c.fullAt)}</td></tr>;
          })}</tbody>
        </table></div>
        <div className="mt-6 max-w-[75ch] space-y-3 text-sm leading-relaxed">
          <p>Interpretation bands: below 35, fragile structure; 35 to 54, exposed; 55 to 74, moderately resilient; 75 and above, resilient. The boundaries are labels for reading convenience.</p>
          <p><strong className="font-medium">Limitations.</strong> The weights and anchor points were chosen by reasoning, not estimated from data. Components are correlated (coverage and illiquidity both respond to the same FD, for example), so the sum partly double-counts. The indicator ignores insurance cover, number of dependants, health, age and informal support. It has not been tested against defaults or any other real outcome.</p>
          <p><strong className="font-medium">What validation would look like.</strong> Link the components to a household panel with later outcomes (for example missed EMIs or distress asset sales), estimate which ones predict those outcomes out of sample, and report calibration across income groups.</p>
        </div>
      </div>
    </>
  );
}
