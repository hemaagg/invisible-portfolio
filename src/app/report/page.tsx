"use client";
import { useState } from "react";
import { NeedsHousehold, PageHead } from "@/components/ui";
import { useHousehold } from "@/lib/store/household";

export default function Page() {
  const { household, shock, sample } = useHousehold();
  const [state, setState] = useState<"idle" | "working" | "done" | "error">("idle");
  const download = async () => {
    setState("working");
    try {
      const { buildReport } = await import("@/components/report-pdf");
      const url = URL.createObjectURL(await buildReport(household, shock, !!sample));
      const a = document.createElement("a");
      a.href = url; a.download = "household-wealth-report.pdf"; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      setState("done");
    } catch (e) { console.error(e); setState("error"); }
  };
  return (
    <>
      <PageHead title="Household wealth report">A PDF of your analysis that you can keep, or take to a qualified financial professional. It is made on your device; your figures are not uploaded to create it.</PageHead>
      <NeedsHousehold>
        <div className="wrap grid gap-10 md:grid-cols-2">
          <div>
            <h2>What is in it</h2>
            <ol className="mt-4 list-decimal space-y-1 pl-6 text-sm leading-relaxed">
              {["Household financial overview", "Asset composition", "Liability composition", "Net worth", "Liquidity analysis", "Monthly cash-flow analysis", "Debt analysis", "Inflation exposure", "Financial shock results", "Resilience assessment", "Important observations", "Methodology", "Assumptions", "Limitations"].map((t) => <li key={t}>{t}</li>)}
            </ol>
          </div>
          <div className="panel self-start">
            <h3>{household.name}</h3>
            <p className="mt-2 text-sm leading-relaxed">The report uses the figures as they are now, including any tiers or haircuts you changed and the scenario currently set in the shock lab. Anything you have not entered is marked unavailable.</p>
            <button className="btn mt-5" disabled={state === "working"} onClick={download}>{state === "working" ? "Preparing your PDF…" : "Download PDF"}</button>
            <p className="mt-3 text-sm" role="status">
              {state === "done" && "Your report has been downloaded. Remember that it contains your financial figures."}
              {state === "error" && <span className="text-clay-ink">The PDF could not be created. Check your connection (the report fonts need to load once) and try again.</span>}
            </p>
          </div>
        </div>
      </NeedsHousehold>
    </>
  );
}
