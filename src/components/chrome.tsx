"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const NAV = [
  ["/profile", "Your household"], ["/balance-sheet", "Balance sheet"], ["/liquidity", "Liquidity"],
  ["/shock-lab", "Shock lab"], ["/inflation", "Inflation"], ["/resilience", "Resilience"],
  ["/compare", "Compare"], ["/report", "Report"], ["/observatory", "Observatory"],
] as const;

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  return (
    <header className="border-b border-stone">
      <div className="wrap flex items-center justify-between py-3">
        <Link href="/" className="font-serif text-xl text-forest">The Invisible Portfolio</Link>
        <div className="flex items-center gap-2">
          <Link href="/account" className="link hidden text-sm sm:inline">Account</Link>
          <button className="btn-quiet lg:hidden" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}>
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>
      <nav id="site-nav" aria-label="Main" className={`wrap ${open ? "block pb-3" : "hidden"} lg:block`}>
        <ul className="flex flex-col lg:flex-row lg:justify-between">
          {[...NAV, ...(open ? [["/account", "Account"] as const] : [])].map(([href, text]) => (
            <li key={href}>
              <Link href={href} aria-current={path === href ? "page" : undefined}
                className={`block border-b-2 py-3 text-sm lg:py-2 ${path === href ? "border-forest font-medium text-forest" : "border-transparent text-espresso hover:border-taupe"}`}>
                {text}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-20 bg-forest text-ivory">
      <div className="wrap grid gap-6 py-10 text-sm md:grid-cols-[1fr_auto]">
        <p className="max-w-2xl leading-relaxed text-cream">
          An analytical and educational tool. It is not a registered investment adviser, financial planner or bank,
          and it does not recommend products. Results depend on the figures you enter and the assumptions shown,
          and scenarios are hypothetical, not predictions.
        </p>
        <ul className="flex gap-5 md:flex-col md:gap-2">
          <li><Link className="underline underline-offset-4" href="/methodology">Methodology</Link></li>
          <li><Link className="underline underline-offset-4" href="/privacy">Privacy</Link></li>
          <li><Link className="underline underline-offset-4" href="/observatory">Data sources</Link></li>
        </ul>
      </div>
    </footer>
  );
}
