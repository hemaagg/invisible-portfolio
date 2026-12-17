"use client";
import Link from "next/link";
import { useState } from "react";
import { NumberInput, PageHead } from "@/components/ui";
import { useHousehold, hasData } from "@/lib/store/household";
import { ASSETS, EXPENSES, INCOMES, LIABILITIES } from "@/lib/finance/categories";
import { estimateMonths } from "@/lib/finance/metrics";
import type { AssetCategory, ExpenseCategory, Household, IncomeCategory, LiabilityCategory, Section } from "@/lib/finance/types";

const uid = () => (typeof crypto.randomUUID === "function" ? crypto.randomUUID() : Math.random().toString(36).slice(2));

const STEPS: { key: Section; short: string; title: string; why: string; example: string; none: string }[] = [
  { key: "assets", short: "Assets", title: "What do you own?", why: "We sort these by how quickly each could become cash. Rough current values are enough. Add as many entries as you like, including several of the same kind.", example: "For example: two fixed deposits, a flat, and jewellery.", none: "We have no assets to record" },
  { key: "liabilities", short: "Debts", title: "What do you owe?", why: "The balance gives net worth. The monthly repayment gives cash flow. The rate is used for interest-rate shocks. If you leave months left blank, we work it out from the other figures.", example: "For a credit card, enter the outstanding balance and what you usually pay each month. Months can stay blank.", none: "We have no loans or card balances" },
  { key: "incomes", short: "Income", title: "What comes in each month?", why: "Use take-home amounts. Mark income as variable if it could be much lower in a bad month, because shocks treat the two differently.", example: "For business or freelance income, a 12-month average is a good figure.", none: "We currently have no income" },
  { key: "expenses", short: "Spending", title: "What goes out each month?", why: "Essential costs set how long your savings would last. Leave out loan repayments here: they are already counted from the debts step.", example: "Yearly bills, like school fees or insurance, can be divided by 12.", none: "We have no living expenses to record" },
];

function add(h: Household, s: Section): Household {
  const id = uid(), none = { ...h.none, [s]: false };
  switch (s) {
    case "assets": return { ...h, none, assets: [...h.assets, { id, category: "savings", name: "", value: null }] };
    case "liabilities": return { ...h, none, liabilities: [...h.liabilities, { id, category: "home", name: "", balance: null, rate: null, payment: null, months: null, floating: true }] };
    case "incomes": return { ...h, none, incomes: [...h.incomes, { id, category: "salary", name: "", monthly: null, stable: true }] };
    case "expenses": return { ...h, none, expenses: [...h.expenses, { id, category: "food", name: "", monthly: null, essential: true }] };
  }
}

function Select({ value, options, onChange }: { value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <label className="block"><span className="mb-1 block text-xs font-medium text-olive-ink">Type</span>
      <select className="field" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select></label>
  );
}

function Name({ value, placeholder, onChange }: { value: string; placeholder: string; onChange: (v: string) => void }) {
  return (
    <label className="block"><span className="mb-1 block text-xs font-medium text-olive-ink">Name (optional)</span>
      <input className="field" maxLength={120} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} /></label>
  );
}

const grid = "grid gap-x-4 gap-y-2 sm:grid-cols-2 md:grid-cols-3";

export default function ProfilePage() {
  const { household: h, update, ready, sample, clear, remember, setRemember } = useHousehold();
  const [step, setStep] = useState(0);
  if (!ready) return <div className="wrap py-16 text-sm" role="status">Loading your household…</div>;
  const review = step === STEPS.length;
  const s = STEPS[step];
  const patch = <K extends Section>(k: K, id: string, p: Partial<Household[K][number]>) =>
    update((x) => ({ ...x, [k]: x[k].map((it) => (it.id === id ? { ...it, ...p } : it)) }));
  const del = (k: Section, id: string) => (
    <button className="link min-h-11 text-sm" onClick={() => update((x) => ({ ...x, [k]: x[k].filter((it) => it.id !== id) }))}>Delete entry</button>
  );

  return (
    <>
      <PageHead title="Your household">
        What you type here stays in this browser. Nothing is sent to us unless you create an account and press save. <Link className="link" href="/privacy">How your data is handled</Link>
      </PageHead>
      <div className="wrap">
        {sample && <div className="mb-6 flex flex-wrap items-center gap-3 border-l-4 border-terracotta bg-cream px-4 py-3 text-sm">
          <span>These are the invented figures for <strong>{h.name}</strong>. Change anything to experiment.</span>
          <button className="btn-quiet" onClick={() => { clear(); setStep(0); }}>Start a blank household</button>
        </div>}
        <ol className="grid grid-cols-5 gap-1" aria-label="Progress">
          {[...STEPS.map((x) => x.short), "Review"].map((t, i) => (
            <li key={t}><button onClick={() => setStep(i)} aria-current={i === step ? "step" : undefined}
              className={`min-h-11 w-full border-t-4 pt-2 text-left text-xs sm:text-sm ${i === step ? "border-forest font-medium text-forest" : i < step ? "border-olive text-olive-ink" : "border-stone text-espresso/70"}`}>{t}</button></li>
          ))}
        </ol>

        {!review ? (
          <section className="mt-8" aria-labelledby="step-title">
            <h2 id="step-title">{s.title}</h2>
            <p className="mt-3 max-w-2xl leading-relaxed">{s.why}</p>
            <p className="mt-1 max-w-2xl text-sm text-olive-ink">{s.example}</p>
            <div className="mt-6 space-y-4">
              {s.key === "assets" && h.assets.map((a) => (
                <fieldset key={a.id} className="panel"><legend className="sr-only">Asset entry</legend>
                  <div className={grid}>
                    <Select value={a.category} options={Object.entries(ASSETS).map(([k, m]) => [k, m.label])} onChange={(v) => patch("assets", a.id, { category: v as AssetCategory, tier: null, haircut: null })} />
                    <Name placeholder="e.g. FD with the post office" value={a.name} onChange={(name) => patch("assets", a.id, { name })} />
                    <NumberInput label="Current value (₹)" money value={a.value} onChange={(v) => patch("assets", a.id, { value: v })} />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2"><p className="max-w-xl text-xs text-espresso/70">{ASSETS[a.category].hint}</p>{del("assets", a.id)}</div>
                </fieldset>
              ))}
              {s.key === "liabilities" && h.liabilities.map((l) => (
                <fieldset key={l.id} className="panel"><legend className="sr-only">Debt entry</legend>
                  <div className={grid}>
                    <Select value={l.category} options={Object.entries(LIABILITIES)} onChange={(v) => patch("liabilities", l.id, { category: v as LiabilityCategory, floating: v === "home" })} />
                    <Name placeholder="e.g. Loan on the flat" value={l.name} onChange={(name) => patch("liabilities", l.id, { name })} />
                    <NumberInput label="Outstanding amount (₹)" money value={l.balance} onChange={(v) => patch("liabilities", l.id, { balance: v })} />
                    <NumberInput label="Monthly repayment (₹)" money value={l.payment} onChange={(v) => patch("liabilities", l.id, { payment: v })} />
                    <NumberInput label="Interest rate, % a year (optional)" max={100} value={l.rate} onChange={(v) => patch("liabilities", l.id, { rate: v })} placeholder="e.g. 8.6" />
                    <NumberInput label="Months left to repay (optional)" integer max={720} value={l.months} onChange={(v) => patch("liabilities", l.id, { months: v })} hint={l.months ? `${(l.months / 12).toFixed(1)} years` : l.category === "credit_card" ? "Not needed for a credit card" : estimateMonths(l) ? `We’ll use about ${estimateMonths(l)} months (${(estimateMonths(l)! / 12).toFixed(1)} years), worked out from your repayment` : l.balance && l.payment ? "This repayment doesn’t cover the interest. Check the amount and rate, or enter the months." : "Leave blank and we’ll work it out from the amount and repayment"} placeholder={estimateMonths(l) ? `${estimateMonths(l)}` : undefined} />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-forest" checked={l.floating} onChange={(e) => patch("liabilities", l.id, { floating: e.target.checked })} />The rate can change (floating)</label>
                    {del("liabilities", l.id)}
                  </div>
                </fieldset>
              ))}
              {s.key === "incomes" && h.incomes.map((x) => (
                <fieldset key={x.id} className="panel"><legend className="sr-only">Income entry</legend>
                  <div className={grid}>
                    <Select value={x.category} options={Object.entries(INCOMES)} onChange={(v) => patch("incomes", x.id, { category: v as IncomeCategory, stable: !["business", "freelance", "rental", "investment"].includes(v) })} />
                    <Name placeholder="e.g. Amma’s pension" value={x.name} onChange={(name) => patch("incomes", x.id, { name })} />
                    <NumberInput label="Monthly, after tax (₹)" money value={x.monthly} onChange={(v) => patch("incomes", x.id, { monthly: v })} />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-forest" checked={x.stable} onChange={(e) => patch("incomes", x.id, { stable: e.target.checked })} />This income is stable month to month</label>
                    {del("incomes", x.id)}
                  </div>
                </fieldset>
              ))}
              {s.key === "expenses" && h.expenses.map((x) => (
                <fieldset key={x.id} className="panel"><legend className="sr-only">Expense entry</legend>
                  <div className={grid}>
                    <Select value={x.category} options={Object.entries(EXPENSES).map(([k, m]) => [k, m.label])} onChange={(v) => patch("expenses", x.id, { category: v as ExpenseCategory, essential: EXPENSES[v as ExpenseCategory].essential })} />
                    <Name placeholder="e.g. School fees" value={x.name} onChange={(name) => patch("expenses", x.id, { name })} />
                    <NumberInput label="Per month (₹)" money value={x.monthly} onChange={(v) => patch("expenses", x.id, { monthly: v })} />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-forest" checked={x.essential} onChange={(e) => patch("expenses", x.id, { essential: e.target.checked })} />We would still have to pay this in a crisis</label>
                    {del("expenses", x.id)}
                  </div>
                </fieldset>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <button className="btn-quiet" onClick={() => update((x) => add(x, s.key))}>{h[s.key].length ? "Add another" : "Add an entry"}</button>
              {h[s.key].length === 0 && <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" className="size-4 accent-forest" checked={!!h.none[s.key]} onChange={(e) => update((x) => ({ ...x, none: { ...x.none, [s.key]: e.target.checked } }))} />{s.none}
              </label>}
            </div>
            <div className="mt-10 flex justify-between border-t border-stone pt-5">
              <button className="btn-quiet" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
              <button className="btn" onClick={() => { setStep(step + 1); scrollTo({ top: 0 }); }}>Continue</button>
            </div>
          </section>
        ) : (
          <section className="mt-8 max-w-2xl">
            <h2>Review and explore</h2>
            <ul className="mt-5 divide-y divide-stone border-y border-stone">
              {STEPS.map((x, i) => (
                <li key={x.key} className="flex items-center justify-between py-3 text-sm">
                  <span>{x.short}: {h[x.key].length ? `${h[x.key].length} ${h[x.key].length === 1 ? "entry" : "entries"}` : h.none[x.key] ? "confirmed none" : "nothing entered. Results that need this will show as unavailable."}</span>
                  <button className="link min-h-11 pl-4" onClick={() => setStep(i)}>Edit</button>
                </li>
              ))}
            </ul>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="block"><span className="mb-1 block text-xs font-medium text-olive-ink">Household name</span>
                <input className="field" maxLength={120} value={h.name} onChange={(e) => update((x) => ({ ...x, name: e.target.value }))} /></label>
              <NumberInput label="Emergency fund target, in months" integer max={60} value={h.targetMonths} onChange={(v) => update((x) => ({ ...x, targetMonths: Math.max(1, v ?? 6) }))} hint="Six is a common reference point. You choose." />
            </div>
            <label className="mt-4 flex items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5 size-4 accent-forest" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              <span>Keep these figures on this device after I close the tab. Leave this off on a shared computer. Without it, they are erased when the tab closes.</span></label>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link className="btn" href="/balance-sheet">See my balance sheet</Link>
              <Link className="btn-quiet" href="/account">Save to an account</Link>
              {hasData(h) && <button className="btn-quiet" onClick={() => { if (confirm("Delete every figure entered for this household in this browser? This cannot be undone.")) { clear(); setStep(0); } }}>Delete these figures</button>}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
