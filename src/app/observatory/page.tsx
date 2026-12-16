import { PageHead } from "@/components/ui";
import { INDICATORS } from "@/lib/data/indicators";
import { getWorldBank } from "@/lib/data/worldbank";

export const metadata = { title: "Household Wealth Observatory" };
export const revalidate = 86400;

const STATUS = { official: "Officially reported", reported: "Official figure, quoted via a secondary source", unverified: "Unavailable" };

export default async function Page() {
  const wb = await getWorldBank();
  return (
    <>
      <PageHead title="The Household Wealth Observatory">The economic conditions Indian households are making decisions in, with the period, the source and a note on why each number matters.</PageHead>
      <div className="wrap">
        <dl className="grid gap-x-8 gap-y-2 border-y border-stone py-4 text-xs leading-relaxed sm:grid-cols-2 lg:grid-cols-4">
          <div><dt className="font-medium">Officially reported data</dt><dd>Published by MoSPI, RBI or the World Bank. Shown on this page.</dd></div>
          <div><dt className="font-medium">Calculated indicators</dt><dd>Worked out by this app from a household’s figures. Never shown on this page.</dd></div>
          <div><dt className="font-medium">User-entered assumptions</dt><dd>Numbers you choose, such as an inflation rate or a shock. Only in the tools.</dd></div>
          <div><dt className="font-medium">Synthetic demonstrations</dt><dd>Invented households. Only in the demo and comparison pages.</dd></div>
        </dl>
        <h2 className="mt-12">India now: last verified observations</h2>
        <p className="mt-2 text-sm text-olive-ink">These are not a live feed. Each was checked on 16 December 2026 and carries its own reference period.</p>
        <ul className="mt-6 divide-y divide-stone border-y border-stone">
          {INDICATORS.map((i) => (
            <li key={i.id} className="grid gap-3 py-6 md:grid-cols-[15rem_1fr] md:gap-8">
              <div>
                <p className={`num font-serif ${i.status === "unverified" ? "text-2xl text-espresso/60" : "text-4xl text-forest"}`}>{i.value}</p>
                <p className="mt-1 text-xs text-olive-ink">{STATUS[i.status]}</p>
              </div>
              <div className="text-sm leading-relaxed">
                <h3 className="text-xl">{i.name}</h3>
                <p className="mt-2"><strong className="font-medium">What it measures. </strong>{i.measures}</p>
                <p className="mt-1"><strong className="font-medium">Why it matters. </strong>{i.matters}</p>
                <dl className="mt-3 grid gap-x-4 gap-y-1 text-xs sm:grid-cols-[6rem_1fr]">
                  <dt className="text-olive-ink">Unit</dt><dd>{i.unit}</dd>
                  <dt className="text-olive-ink">Period</dt><dd>{i.period}</dd>
                  <dt className="text-olive-ink">Published</dt><dd>{i.published}</dd>
                  <dt className="text-olive-ink">Source</dt><dd><a className="link" href={i.url} target="_blank" rel="noreferrer">{i.source}</a></dd>
                </dl>
              </div>
            </li>
          ))}
        </ul>
        <h2 className="mt-16">The longer view, from the World Bank API</h2>
        <p className="mt-2 max-w-2xl text-sm text-olive-ink">Annual series for India, requested by the server from api.worldbank.org and cached for a day. Annual data usually lags by a year or more.</p>
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {wb.map((s) => (
            <section key={s.code} className="panel">
              <h3 className="text-lg">{s.name}</h3>
              {s.ok ? <>
                <p className="num mt-3 font-serif text-3xl text-forest">{s.points[0].value.toFixed(1)}%</p>
                <p className="text-xs text-olive-ink">{s.unit}, {s.points[0].year}{s.updated ? `. Dataset updated ${s.updated}` : ""}</p>
                <table className="mt-3 w-full text-xs"><caption className="sr-only">{s.name} by year</caption><tbody>
                  {s.points.slice(1, 6).map((p) => <tr key={p.year} className="border-t border-stone"><th scope="row" className="py-1 text-left font-normal">{p.year}</th><td className="num py-1 text-right">{p.value.toFixed(1)}%</td></tr>)}
                </tbody></table>
              </> : <p className="mt-3 text-sm text-clay-ink" data-testid="wb-unavailable">This indicator is unavailable right now because the World Bank API did not respond. No cached or substitute figure is being shown.</p>}
              <p className="mt-3 text-sm leading-relaxed">{s.matters}</p>
              <p className="mt-2 text-xs"><a className="link" href={`https://data.worldbank.org/indicator/${s.code}?locations=IN`} target="_blank" rel="noreferrer">World Bank Open Data, {s.code}</a></p>
            </section>
          ))}
        </div>
        <p className="mt-10 max-w-2xl text-sm leading-relaxed">A note on reading these together: two series moving at the same time does not show that one caused the other. A rise in deposits and a rise in rates, for instance, can share a third cause.</p>
      </div>
    </>
  );
}
