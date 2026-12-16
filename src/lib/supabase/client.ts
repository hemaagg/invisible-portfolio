/**
 * Browser-side Supabase client. The URL and anon (publishable) key are designed to be public;
 * access control is enforced by Row Level Security (see supabase/schema.sql).
 * Returns null when accounts are not configured, and the app runs in guest-only mode.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { householdSchema } from "@/lib/finance/schema";
import { noShock, type Shock } from "@/lib/finance/shocks";
import type { Household } from "@/lib/finance/types";
import type { SavedScenario } from "@/lib/store/household";

let client: SupabaseClient | null = null;
/** True when the page was opened from a password reset email. Read before the client consumes the URL hash. */
export let openedFromRecoveryLink = typeof window !== "undefined" && /[#&]type=recovery(&|$)/.test(window.location.hash);
export const clearRecoveryLink = () => { openedFromRecoveryLink = false; };
export function supabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return (client ??= createClient(url, key));
}

export interface SavedHousehold { id: string; updatedAt: string; household: Household; scenarios: SavedScenario[] }
export interface SavedReport { id: string; householdId: string; createdAt: string; household: Household; shock: Shock }

const strip = <T extends object>(rows: T[]) => rows.map(({ household_id: _h, user_id: _u, ...rest }: any) => rest);

export async function listHouseholds(db: SupabaseClient): Promise<SavedHousehold[]> {
  const { data, error } = await db.from("households")
    .select("*, assets(*), liabilities(*), incomes(*), expenses(*), scenarios(*)")
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return data.map((r: any) => ({
    id: r.id, updatedAt: r.updated_at,
    household: householdSchema.parse({
      name: r.name, targetMonths: r.target_months, none: r.none,
      assets: strip(r.assets), liabilities: strip(r.liabilities), incomes: strip(r.incomes), expenses: strip(r.expenses),
    }) as Household,
    scenarios: r.scenarios.map((s: any) => ({ id: s.id, name: s.name, shock: { ...noShock(), ...s.shock } })),
  }));
}

export async function saveHousehold(db: SupabaseClient, id: string | null, h: Household, scenarios: SavedScenario[]): Promise<string> {
  const { data, error } = await db.rpc("save_household", { p_id: id, p: householdSchema.parse(h), p_scenarios: scenarios });
  if (error) throw error;
  return data as string;
}

export async function listReports(db: SupabaseClient): Promise<SavedReport[]> {
  const { data, error } = await db.from("reports").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return data.map((r: any) => ({ id: r.id, householdId: r.household_id, createdAt: r.created_at, household: householdSchema.parse(r.household) as Household, shock: { ...noShock(), ...r.shock } }));
}
