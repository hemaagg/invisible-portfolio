"use client";
import Link from "next/link";
import { useId, useState } from "react";
import { useHousehold, hasData } from "@/lib/store/household";
import { inr } from "@/lib/format";
import type { Result } from "@/lib/finance/metrics";

export function PageHead({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="wrap pb-8 pt-10 md:pt-14">
      <h1>{title}</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-espresso/90">{children}</p>
    </div>
  );
}

/** Gate for analysis pages: waits for storage, and offers a way in when there is no data. */
export function NeedsHousehold({ children }: { children: React.ReactNode }) {
  const { household, ready, sample } = useHousehold();
  if (!ready) return <div className="wrap py-16 text-sm" role="status">Loading your household…</div>;
  if (!hasData(household)) return (
    <div className="wrap pb-10">
      <div className="panel max-w-2xl">
        <h2>There is nothing to analyse yet</h2>
        <p className="mt-3 leading-relaxed">Enter your own figures (about ten minutes, and rough numbers are fine), or open a fictional household to see how this page works.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link className="btn" href="/profile">Enter your figures</Link>
          <Link className="btn-quiet" href="/compare#samples">Browse fictional households</Link>
        </div>
      </div>
    </div>
  );
  return <>
    {sample && <div className="wrap pb-6"><p className="border-l-4 border-terracotta bg-cream px-4 py-3 text-sm">
      You are viewing <strong>{household.name}</strong>, a fictional household with invented figures. <Link className="link" href="/profile">Edit it or start your own</Link>
    </p></div>}
    {children}
  </>;
}

export function Stat({ label, result, format, formula }: { label: string; result: Result; format: (v: number) => string; formula: string }) {
  return (
    <div className="border-t border-taupe pt-3">
      <dt className="text-sm text-olive-ink">{label}</dt>
      <dd className="mt-1">
        {result.ok
          ? <span className="num font-serif text-2xl text-forest">{format(result.value)}</span>
          : <><span className="font-serif text-lg text-espresso/70">Unavailable</span><span className="mt-1 block text-xs text-clay-ink">{result.reason}</span></>}
        <span className="mt-1 block text-xs leading-relaxed text-espresso/70">{formula}</span>
      </dd>
    </div>
  );
}

export function NumberInput({ label, value, onChange, money, hint, max, integer, placeholder }: {
  label: string; value: number | null; onChange: (v: number | null) => void;
  money?: boolean; hint?: string; max?: number; integer?: boolean; placeholder?: string;
}) {
  const id = useId();
  const cap = max ?? 1e14;
  // Holds the raw text while a decimal point is being typed, so "1500.50" is not read as 150050.
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-olive-ink">{label}</label>
      <input id={id} className="field num" inputMode={integer ? "numeric" : "decimal"} placeholder={placeholder}
        type={money ? "text" : "number"} min={0} max={max} step={integer ? 1 : "any"}
        value={money && draft !== null ? draft : value === null ? "" : money ? value.toLocaleString("en-IN") : value}
        onBlur={() => setDraft(null)}
        onChange={(e) => {
          if (money) {
            const raw = e.target.value.replace(/[^\d.]/g, "");
            const [whole, ...rest] = raw.split(".");
            const paise = rest.join("").slice(0, 2);
            setDraft(rest.length ? `${whole}.${paise}` : null);
            onChange(raw.replace(/\./g, "") === "" ? null : Math.min(cap, Math.round(Number(`${whole || 0}.${paise || 0}`))));
          } else {
            if (e.target.value === "") return onChange(null);
            let n = Number(e.target.value);
            if (!Number.isFinite(n)) return;
            if (integer) n = Math.round(n);
            onChange(Math.min(cap, Math.max(0, n)));
          }
        }} />
      <p className="mt-1 min-h-4 text-xs text-espresso/70">{money && value !== null && value >= 100000 ? inr(value) : hint}</p>
    </div>
  );
}
