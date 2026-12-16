"use client";
/**
 * Client-side state for the household being analysed.
 * Guests: kept in sessionStorage (gone when the tab closes), or localStorage only if they opt in.
 * Nothing here talks to a server. Saving to an account is a separate, explicit action.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { householdSchema } from "@/lib/finance/schema";
import { emptyHousehold, type Household } from "@/lib/finance/types";
import { noShock, type Shock } from "@/lib/finance/shocks";

const KEY = "invisible-portfolio:v1";

export interface SavedScenario { id: string; name: string; shock: Shock }
interface State {
  household: Household;
  /** Set when the household is a fictional sample. */
  sample: string | null;
  shock: Shock;
  scenarios: SavedScenario[];
  /** Database id, when this household was loaded from or saved to an account. */
  remoteId: string | null;
}
const fresh = (): State => ({ household: emptyHousehold(), sample: null, shock: noShock(), scenarios: [], remoteId: null });

interface Ctx extends State {
  ready: boolean;
  remember: boolean;
  setRemember: (v: boolean) => void;
  update: (f: (h: Household) => Household) => void;
  load: (h: Household, opts?: { sample?: string | null; remoteId?: string | null }) => void;
  setShock: (s: Shock) => void;
  setScenarios: (s: SavedScenario[]) => void;
  setRemoteId: (id: string | null) => void;
  clear: () => void;
}
const C = createContext<Ctx | null>(null);

function read(store: Storage): State | null {
  try {
    const raw = JSON.parse(store.getItem(KEY) ?? "null");
    if (!raw) return null;
    const household = householdSchema.parse(raw.household) as Household;
    return {
      ...fresh(), household,
      sample: z.string().nullable().catch(null).parse(raw.sample),
      remoteId: z.string().nullable().catch(null).parse(raw.remoteId),
      shock: { ...noShock(), ...(raw.shock ?? {}) },
      scenarios: Array.isArray(raw.scenarios) ? raw.scenarios : [],
    };
  } catch { return null; }
}

export function HouseholdProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(fresh);
  const [ready, setReady] = useState(false);
  const [remember, setRememberState] = useState(false);

  useEffect(() => {
    try {
      const local = read(localStorage);
      if (local) { setState(local); setRememberState(true); }
      else { const s = read(sessionStorage); if (s) setState(s); }
    } catch { /* storage blocked: the app still works in memory */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      // A half-typed invalid value should never overwrite the last good copy.
      if (!householdSchema.safeParse(state.household).success) return;
      (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(state));
      (remember ? sessionStorage : localStorage).removeItem(KEY);
    } catch { /* ignore */ }
  }, [state, ready, remember]);

  const update = useCallback((f: (h: Household) => Household) => setState((s) => ({ ...s, household: f(s.household) })), []);
  const value = useMemo<Ctx>(() => ({
    ...state, ready, remember, setRemember: setRememberState, update,
    load: (household, o) => setState({ ...fresh(), household: structuredClone(household), sample: o?.sample ?? null, remoteId: o?.remoteId ?? null }),
    setShock: (shock) => setState((s) => ({ ...s, shock })),
    setScenarios: (scenarios) => setState((s) => ({ ...s, scenarios })),
    setRemoteId: (remoteId) => setState((s) => ({ ...s, remoteId })),
    clear: () => {
      setState(fresh()); setRememberState(false);
      try { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); } catch { /* ignore */ }
    },
  }), [state, ready, remember, update]);

  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useHousehold() {
  const c = useContext(C);
  if (!c) throw new Error("useHousehold must be used inside HouseholdProvider");
  return c;
}
export const hasData = (h: Household) =>
  h.assets.length + h.liabilities.length + h.incomes.length + h.expenses.length > 0;
