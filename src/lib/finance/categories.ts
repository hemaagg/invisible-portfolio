import type { AssetCategory, ExpenseCategory, IncomeCategory, LiabilityCategory, Tier } from "./types";

interface AssetMeta {
  label: string; tier: Tier; haircut: number; physical: boolean; hint: string;
}

/** Default liquidity assumptions. Every tier and haircut can be overridden per asset. */
export const ASSETS: Record<AssetCategory, AssetMeta> = {
  cash: { label: "Cash", tier: 1, haircut: 0, physical: false, hint: "Notes and coins you hold." },
  savings: { label: "Savings account", tier: 1, haircut: 0, physical: false, hint: "Balance you could withdraw today." },
  current: { label: "Current account", tier: 1, haircut: 0, physical: false, hint: "Exclude money a business needs to keep running." },
  fixed_deposit: { label: "Fixed deposit", tier: 2, haircut: 2, physical: false, hint: "Breaking early usually costs interest. Tax-saver FDs are locked for 5 years: move those to Tier 4." },
  recurring_deposit: { label: "Recurring deposit", tier: 2, haircut: 2, physical: false, hint: "Balance built up so far. Early closure may carry a penalty." },
  mutual_fund: { label: "Mutual fund", tier: 3, haircut: 10, physical: false, hint: "Prices move, redemption takes days, exit loads may apply. ELSS units in lock-in belong in Tier 4." },
  equity: { label: "Listed shares", tier: 3, haircut: 20, physical: false, hint: "Sellable on market days, but possibly at a bad price. Unlisted shares belong in Tier 4." },
  bonds: { label: "Bonds", tier: 3, haircut: 8, physical: false, hint: "Some bonds trade rarely. Raise the haircut if yours does." },
  gsec: { label: "Government securities", tier: 3, haircut: 5, physical: false, hint: "Low credit risk, but the price still moves with interest rates." },
  gold: { label: "Gold", tier: 4, haircut: 15, physical: true, hint: "Jewellery is treated as illiquid by default. Move gold ETFs or coins you would really sell to Tier 3." },
  residential_property: { label: "Residential property", tier: 4, haircut: 20, physical: true, hint: "Your best estimate of what it would sell for today." },
  commercial_property: { label: "Commercial property", tier: 4, haircut: 25, physical: true, hint: "Estimated sale value today." },
  other: { label: "Other asset", tier: 4, haircut: 25, physical: true, hint: "Vehicles, land, EPF/PPF with withdrawal rules, anything else. Name it clearly." },
};

export const TIERS: Record<Tier, { name: string; short: string; time: string; body: string }> = {
  1: { name: "Immediately accessible", short: "Immediate", time: "Same day", body: "Cash and balances you can use today without selling anything." },
  2: { name: "Short-term accessible", short: "Short-term", time: "Days, with conditions", body: "Deposits that can usually be broken early, often at the cost of some interest." },
  3: { name: "Marketable assets", short: "Marketable", time: "Days, at market price", body: "Investments that can be sold, but whose price on the day you need them is unknown." },
  4: { name: "Illiquid assets", short: "Illiquid", time: "Months or longer", body: "Property and anything else that cannot readily become cash, or is locked in." },
};

export const LIABILITIES: Record<LiabilityCategory, string> = {
  home: "Home loan", education: "Education loan", personal: "Personal loan",
  vehicle: "Vehicle loan", credit_card: "Credit-card balance", other: "Other borrowing",
};

export const INCOMES: Record<IncomeCategory, string> = {
  salary: "Salary", business: "Business income", freelance: "Freelance income",
  rental: "Rental income", interest: "Interest income", investment: "Investment income", other: "Other income",
};

export const EXPENSES: Record<ExpenseCategory, { label: string; essential: boolean }> = {
  housing: { label: "Housing (rent, maintenance)", essential: true },
  food: { label: "Food", essential: true },
  transport: { label: "Transport", essential: true },
  education: { label: "Education", essential: true },
  healthcare: { label: "Healthcare", essential: true },
  utilities: { label: "Utilities", essential: true },
  insurance: { label: "Insurance premiums", essential: true },
  family: { label: "Family responsibilities", essential: true },
  discretionary: { label: "Discretionary", essential: false },
  other: { label: "Other expenses", essential: false },
};
