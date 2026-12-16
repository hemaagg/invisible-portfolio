/**
 * The household data model. Everything the app calculates is derived from a `Household`.
 * A `null` number means "the user has not told us". It is never silently treated as zero.
 */
export type Tier = 1 | 2 | 3 | 4;

export type AssetCategory =
  | "cash" | "savings" | "current" | "fixed_deposit" | "recurring_deposit"
  | "mutual_fund" | "equity" | "bonds" | "gsec" | "gold"
  | "residential_property" | "commercial_property" | "other";

export interface Asset {
  id: string;
  category: AssetCategory;
  name: string;
  value: number | null;
  /** User override of the default liquidity tier. */
  tier?: Tier | null;
  /** User override of the default haircut, in percent (0-100). */
  haircut?: number | null;
}

export type LiabilityCategory =
  | "home" | "education" | "personal" | "vehicle" | "credit_card" | "other";

export interface Liability {
  id: string;
  category: LiabilityCategory;
  name: string;
  balance: number | null;
  /** Annual interest rate in percent. */
  rate: number | null;
  /** Monthly repayment in rupees. */
  payment: number | null;
  /** Months left to repay. */
  months: number | null;
  floating: boolean;
}

export type IncomeCategory =
  | "salary" | "business" | "freelance" | "rental" | "interest" | "investment" | "other";

export interface Income {
  id: string;
  category: IncomeCategory;
  name: string;
  /** Monthly, after tax. */
  monthly: number | null;
  stable: boolean;
}

export type ExpenseCategory =
  | "housing" | "food" | "transport" | "education" | "healthcare" | "utilities"
  | "insurance" | "family" | "discretionary" | "other";

export interface Expense {
  id: string;
  category: ExpenseCategory;
  name: string;
  monthly: number | null;
  essential: boolean;
}

export type Section = "assets" | "liabilities" | "incomes" | "expenses";

export interface Household {
  name: string;
  assets: Asset[];
  liabilities: Liability[];
  incomes: Income[];
  expenses: Expense[];
  /** Sections the user has explicitly confirmed are empty ("we have no loans"). */
  none: Partial<Record<Section, boolean>>;
  /** Emergency-fund target used for the shortfall calculation, in months. */
  targetMonths: number;
}

export const emptyHousehold = (): Household => ({
  name: "My household",
  assets: [], liabilities: [], incomes: [], expenses: [],
  none: {}, targetMonths: 6,
});
