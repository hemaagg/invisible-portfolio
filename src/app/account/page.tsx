"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { PageHead } from "@/components/ui";
import { useHousehold, hasData } from "@/lib/store/household";
import { clearRecoveryLink, openedFromRecoveryLink, listHouseholds, listReports, saveHousehold, supabase, type SavedHousehold, type SavedReport } from "@/lib/supabase/client";
import { computeMetrics } from "@/lib/finance/metrics";
import { inr, months, show } from "@/lib/format";

const message = (e: unknown) => (e && typeof e === "object" && "message" in e ? String((e as Error).message) : "Something went wrong. Try again.");

export default function Page() {
  const db = supabase();
  const store = useHousehold();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [mode, setMode] = useState<"in" | "up" | "forgot">("in");
  const [recovering, setRecovering] = useState(openedFromRecoveryLink);
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(""); const [info, setInfo] = useState("");
  const [saved, setSaved] = useState<SavedHousehold[] | null>(null);
  const [reports, setReports] = useState<SavedReport[]>([]);

  useEffect(() => {
    if (!db) return;
    db.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = db.auth.onAuthStateChange((e, s) => { if (e === "PASSWORD_RECOVERY") setRecovering(true); setSession(s); });
    return () => data.subscription.unsubscribe();
  }, [db]);

  const refresh = useCallback(async () => {
    if (!db) return;
    try { const [h, r] = await Promise.all([listHouseholds(db), listReports(db)]); setSaved(h); setReports(r); }
    catch (e) { setError(`Your saved households could not be loaded. ${message(e)}`); }
  }, [db]);
  const uid = session?.user.id;
  useEffect(() => { if (uid) refresh(); else { setSaved(null); setReports([]); } }, [uid, refresh]);

  if (!db) return (
    <>
      <PageHead title="Accounts are not switched on">This copy of the app is running in guest mode only, because no database has been connected. Every analysis tool and the PDF report work without an account.</PageHead>
      <div className="wrap"><div className="panel max-w-2xl text-sm leading-relaxed">
        <p>If you run this site: create a Supabase project, run <code>supabase/schema.sql</code>, and set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>. The README has the steps.</p>
        <Link className="btn mt-5" href="/profile">Continue as a guest</Link>
      </div></div>
    </>
  );
  if (session === undefined) return <div className="wrap py-16 text-sm" role="status">Checking whether you are signed in…</div>;

  const run = async (f: () => Promise<string | void>) => {
    setBusy(true); setError(""); setInfo("");
    try { const m = await f(); if (m) setInfo(m); } catch (e) { setError(message(e)); }
    setBusy(false);
  };
  const feedback = <div aria-live="polite" className="mt-4 text-sm">
    {error && <p className="text-clay-ink" role="alert">{error}</p>}{info && <p className="text-forest">{info}</p>}
  </div>;

  if (session && recovering) return (
    <>
      <PageHead title="Choose a new password">For {session.user.email}.</PageHead>
      <div className="wrap">
        <form className="panel max-w-md space-y-4" onSubmit={(e) => { e.preventDefault(); run(async () => {
          const { error } = await db.auth.updateUser({ password });
          if (error) throw error;
          clearRecoveryLink(); setRecovering(false); setPassword("");
          return "Your password has been changed.";
        }); }}>
          <label className="block text-sm">New password<input className="field mt-1" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
            <span className="mt-1 block text-xs text-espresso/70">At least 8 characters. Do not reuse your bank password.</span></label>
          <button className="btn" disabled={busy}>Save new password</button>
          {feedback}
        </form>
      </div>
    </>
  );

  if (!session) return (
    <>
      <PageHead title={mode === "in" ? "Sign in" : mode === "up" ? "Create an account" : "Reset your password"}>{mode === "forgot" ? "Enter your email and we will send you a link to choose a new password." : "An account is optional. It lets you save a household, keep scenarios and see how your position changes over time."}</PageHead>
      <div className="wrap">
        <form className="panel max-w-md space-y-4" onSubmit={(e) => { e.preventDefault(); run(async () => {
          if (mode === "forgot") {
            const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/account` });
            if (error) throw error;
            return "If that address has an account, a reset link is on its way. Check your spam folder too.";
          }
          if (mode === "in") { const { error } = await db.auth.signInWithPassword({ email, password }); if (error) throw error; return; }
          const { data, error } = await db.auth.signUp({ email, password, options: { emailRedirectTo: `${location.origin}/account` } });
          if (error) throw error;
          if (!data.session) return "Check your inbox for a confirmation link, then come back and sign in.";
        }); }}>
          <label className="block text-sm">Email<input className="field mt-1" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          {mode !== "forgot" && <label className="block text-sm">Password<input className="field mt-1" type="password" autoComplete={mode === "in" ? "current-password" : "new-password"} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
            {mode === "up" && <span className="mt-1 block text-xs text-espresso/70">At least 8 characters. Do not reuse your bank password.</span>}</label>}
          {mode === "in" && <button type="button" className="link block min-h-11 text-sm" onClick={() => { setMode("forgot"); setError(""); setInfo(""); }}>Forgot your password?</button>}
          <div className="flex flex-wrap items-center gap-4">
            <button className="btn" disabled={busy}>{mode === "in" ? "Sign in" : mode === "up" ? "Create account" : "Send reset link"}</button>
            <button type="button" className="link min-h-11 text-sm" onClick={() => { setMode(mode === "in" ? "up" : "in"); setError(""); setInfo(""); }}>{mode === "in" ? "I need an account" : mode === "up" ? "I already have an account" : "Back to sign in"}</button>
          </div>
          {feedback}
        </form>
      </div>
    </>
  );

  const current = store.ready && hasData(store.household);
  return (
    <>
      <PageHead title="Your account">Signed in as {session.user.email}. Nothing is saved until you press a save button.</PageHead>
      <div className="wrap">
        <section className="panel max-w-3xl">
          <h2 className="!text-2xl">The household open in this browser</h2>
          {current ? <>
            <p className="mt-2 text-sm">{store.household.name}{store.sample ? " (fictional)" : ""}, with {store.scenarios.length} kept scenario{store.scenarios.length === 1 ? "" : "s"}.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              {store.remoteId && <button className="btn" disabled={busy} onClick={() => run(async () => { await saveHousehold(db, store.remoteId, store.household, store.scenarios); await refresh(); return "Changes saved."; })}>Save changes</button>}
              <button className={store.remoteId ? "btn-quiet" : "btn"} disabled={busy} onClick={() => run(async () => { store.setRemoteId(await saveHousehold(db, null, store.household, store.scenarios)); await refresh(); return "Saved as a new household."; })}>Save as a new household</button>
              {store.remoteId && <button className="btn-quiet" disabled={busy} onClick={() => run(async () => {
                await saveHousehold(db, store.remoteId, store.household, store.scenarios);
                const { error } = await db.from("reports").insert({ household_id: store.remoteId, household: store.household, shock: store.shock });
                if (error) throw error; await refresh(); return "Dated report saved.";
              })}>Save a dated report</button>}
            </div>
          </> : <p className="mt-2 text-sm">No household is open. <Link className="link" href="/profile">Enter your figures</Link>, or open a saved one below.</p>}
          {feedback}
        </section>

        <h2 className="mt-12">Saved households</h2>
        {saved === null ? <p className="mt-4 text-sm" role="status">Loading…</p> : saved.length === 0 ? <p className="mt-4 text-sm">You have not saved a household yet.</p> : (
          <ul className="mt-5 divide-y divide-stone border-y border-stone">
            {saved.map((s) => (
              <li key={s.id} className="py-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><h3 className="text-lg">{s.household.name}</h3><p className="text-xs text-olive-ink">Updated {new Date(s.updatedAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}. {s.scenarios.length} saved scenario{s.scenarios.length === 1 ? "" : "s"}.</p></div>
                  <div className="flex gap-3">
                    <button className="btn-quiet" onClick={() => { store.load(s.household, { remoteId: s.id }); store.setScenarios(s.scenarios); setInfo(`Opened “${s.household.name}”. All tools now use it.`); }}>Open</button>
                    <button className="btn-quiet" disabled={busy} onClick={() => { if (!confirm(`Permanently delete “${s.household.name}”, its scenarios and its saved reports?`)) return; run(async () => {
                      const { error } = await db.from("households").delete().eq("id", s.id); if (error) throw error;
                      if (store.remoteId === s.id) store.setRemoteId(null);
                      await refresh(); return "Household deleted.";
                    }); }}>Delete</button>
                  </div>
                </div>
                {reports.some((r) => r.householdId === s.id) && (
                  <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[34rem] text-sm">
                    <caption className="pb-1 text-left text-xs text-olive-ink">Position over time, from your dated reports</caption>
                    <thead><tr className="border-b border-taupe text-left text-olive-ink"><th className="py-1 font-medium">Date</th><th className="py-1 text-right font-medium">Net worth</th><th className="py-1 text-right font-medium">Coverage</th><th className="py-1 text-right font-medium">Cash flow</th><th /></tr></thead>
                    <tbody>{reports.filter((r) => r.householdId === s.id).map((r) => { const m = computeMetrics(r.household); return (
                      <tr key={r.id} className="border-b border-stone">
                        <th scope="row" className="py-2 text-left font-normal">{new Date(r.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}</th>
                        <td className="num text-right">{show(m.netWorth, inr)}</td><td className="num text-right">{show(m.emergencyMonths, months)}</td><td className="num text-right">{show(m.cashFlow, inr)}</td>
                        <td className="space-x-3 text-right">
                          <button className="link" onClick={() => run(async () => {
                            const { buildReport } = await import("@/components/report-pdf");
                            const url = URL.createObjectURL(await buildReport(r.household, r.shock, false));
                            const a = document.createElement("a"); a.href = url; a.download = "household-wealth-report.pdf"; a.click();
                            setTimeout(() => URL.revokeObjectURL(url), 30000);
                          })}>PDF</button>
                          <button className="link" onClick={() => { if (!confirm("Delete this dated report?")) return; run(async () => { const { error } = await db.from("reports").delete().eq("id", r.id); if (error) throw error; await refresh(); return "Report deleted."; }); }}>Delete</button>
                        </td>
                      </tr>); })}</tbody>
                  </table></div>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-12 flex flex-wrap gap-3 border-t border-stone pt-6">
          <button className="btn-quiet" onClick={() => run(async () => { const { error } = await db.auth.signOut(); if (error) throw error; store.clear(); })}>Sign out</button>
          <button className="btn-quiet" disabled={busy} onClick={() => { if (!confirm("Permanently delete your account and everything saved in it? This cannot be undone.")) return; run(async () => {
            const { error } = await db.rpc("delete_my_account"); if (error) throw error;
            await db.auth.signOut({ scope: "local" }); store.clear();
          }); }}>Delete my account and all saved data</button>
        </div>
        <p className="mt-3 text-xs text-espresso/70">Signing out also clears the household open in this browser.</p>
      </div>
    </>
  );
}
