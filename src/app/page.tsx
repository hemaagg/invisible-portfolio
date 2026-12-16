import Link from "next/link";
import { HomeDemo } from "@/components/home-demo";
import { CPI } from "@/lib/data/cpi";
import { INDICATORS } from "@/lib/data/indicators";

export default function Home() {
  const preview = INDICATORS.filter((i) => ["cpi", "food", "repo", "deposits"].includes(i.id));
  return (
    <>
      <HomeDemo />
      <section className="wrap mt-20 grid gap-10 md:grid-cols-[5fr_7fr]">
        <h2>A portfolio tracker answers a smaller question</h2>
        <div className="max-w-[68ch] space-y-4 leading-relaxed">
          <p>It tells you what your investments are worth. It does not tell you whether you could pay a hospital bill on Friday, how many months you could go without a salary, or what a two-point rise in your home loan rate would do to an ordinary month.</p>
          <p>Those answers depend on the whole household: what you own and how quickly it turns into cash, what you owe and on what terms, where income comes from, and which costs cannot wait. The Invisible Portfolio puts those in one place and shows its working.</p>
          <p className="border-l-4 border-terracotta pl-4 font-serif text-xl text-forest">How financially resilient is a household when we account for its complete economic position, rather than just the investments it owns?</p>
        </div>
      </section>
      <section className="wrap mt-20">
        <h2>What you can find out</h2>
        <dl className="mt-6 divide-y divide-stone border-y border-stone">
          {[
            ["/balance-sheet", "What is our wealth actually made of?", "Assets, debts and net worth, layer by layer, with concentration measured."],
            ["/liquidity", "How much could we spend this month if we had to?", "Every asset sorted into four liquidity tiers, with assumptions you can change."],
            ["/shock-lab", "What happens if something goes wrong?", "Cut an income, raise a loan rate, add a medical bill. See the month it starts to hurt."],
            ["/inflation", "What is inflation doing to us specifically?", "Official category inflation, re-weighted by how your household really spends."],
            ["/resilience", "Where are we fragile?", "Nine published measures and an experimental score you can take apart."],
            ["/report", "Can I take this to someone?", "A PDF with your numbers, the method and the limitations, made on your device."],
          ].map(([href, q, a]) => (
            <div key={href} className="grid gap-1 py-4 md:grid-cols-[5fr_7fr] md:gap-10">
              <dt><Link className="link font-serif text-xl" href={href}>{q}</Link></dt>
              <dd className="leading-relaxed">{a}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="wrap mt-20 grid gap-10 md:grid-cols-2">
        <div>
          <h2>What you will need</h2>
          <p className="mt-4 leading-relaxed">Rough figures for your savings and investments, what your property might sell for, loan balances and EMIs, take-home income, and monthly spending. About ten minutes. You can skip anything; results that depend on it will say so instead of guessing.</p>
          <p className="mt-3 leading-relaxed">You will never be asked for a bank login, card number, OTP, PAN or Aadhaar.</p>
        </div>
        <div>
          <h2>Where your figures go</h2>
          <p className="mt-4 leading-relaxed">Nowhere, by default. All calculations, including the PDF, run in your browser. Your figures are erased when you close the tab unless you choose to keep them on your device or save them to an account. <Link className="link" href="/privacy">Read the details</Link>.</p>
        </div>
      </section>
      <section className="mt-20 bg-cream py-12">
        <div className="wrap">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2>From the Household Wealth Observatory</h2>
            <Link className="link" href="/observatory">All indicators and sources</Link>
          </div>
          <dl className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {preview.map((i) => (
              <div key={i.id} className="border-t border-taupe pt-3">
                <dt className="text-sm">{i.name}</dt>
                <dd><span className="num mt-1 block font-serif text-3xl text-forest">{i.value}</span><span className="text-xs text-olive-ink">{i.period}. {i.publisher}</span></dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-xs text-olive-ink">Last verified observations, checked against the source on 16 December 2026. CPI published {CPI.published}.</p>
        </div>
      </section>
    </>
  );
}
