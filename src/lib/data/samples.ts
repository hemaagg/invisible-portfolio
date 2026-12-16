/** Fictional households for demonstration. Invented values; not real people or national averages. */
import type { Asset, AssetCategory, Expense, ExpenseCategory, Household, Income, IncomeCategory, Liability, LiabilityCategory } from "@/lib/finance/types";

const L = 100000;
let n = 0;
const a = (category: AssetCategory, name: string, value: number): Asset => ({ id: `s${++n}`, category, name, value });
const l = (category: LiabilityCategory, name: string, balance: number, rate: number, payment: number, months: number | null, floating = false): Liability => ({ id: `s${++n}`, category, name, balance, rate, payment, months, floating });
const i = (category: IncomeCategory, name: string, monthly: number, stable = true): Income => ({ id: `s${++n}`, category, name, monthly, stable });
const e = (category: ExpenseCategory, monthly: number, essential = !["discretionary", "other"].includes(category)): Expense => ({ id: `s${++n}`, category, name: "", monthly, essential });

export interface Sample { slug: string; title: string; summary: string; assumptions: string; household: Household }
const make = (slug: string, title: string, summary: string, assumptions: string, h: Omit<Household, "name" | "none" | "targetMonths">): Sample =>
  ({ slug, title, summary, assumptions, household: { name: title, none: {}, targetMonths: 6, ...h } });

export const SAMPLES: Sample[] = [
  make("house-rich", "House rich, cash light", "Salaried couple, one valuable flat, very little they could spend this week.",
    "Two earners in their forties in a large city. Most savings went into the down payment. Floating-rate home loan.",
    { assets: [a("residential_property", "3BHK flat", 165 * L), a("gold", "Family jewellery", 12 * L), a("savings", "Joint savings", 2.1 * L), a("mutual_fund", "Index fund", 4 * L)],
      liabilities: [l("home", "Home loan", 72 * L, 8.6, 67500, 204, true), l("vehicle", "Car loan", 4.2 * L, 9.4, 13500, 36)],
      incomes: [i("salary", "Salary 1", 145000), i("salary", "Salary 2", 70000)],
      expenses: [e("housing", 9000), e("food", 28000), e("transport", 12000), e("education", 22000), e("utilities", 8000), e("insurance", 6000), e("discretionary", 25000)] }),
  make("young-educated", "Young, employed, indebted", "Stable first job, a large education loan, negative or thin net worth.",
    "Single earner aged 27, renting, five years into repaying study abroad.",
    { assets: [a("savings", "Salary account", 1.8 * L), a("fixed_deposit", "FD", 2.5 * L), a("mutual_fund", "SIP", 1.6 * L)],
      liabilities: [l("education", "Education loan", 24 * L, 10.2, 34000, 96, true), l("credit_card", "Credit card", 45000, 42, 12000, null)],
      incomes: [i("salary", "Salary", 128000)],
      expenses: [e("housing", 27000), e("food", 14000), e("transport", 6000), e("utilities", 4500), e("insurance", 2000), e("family", 10000), e("discretionary", 14000)] }),
  make("irregular", "Trading family, irregular income", "A decent average income that arrives unevenly.",
    "Wholesale business owner plus one small salary. Monthly incomes are multi-year averages.",
    { assets: [a("current", "Personal current account", 3.5 * L), a("fixed_deposit", "FD 1", 6 * L), a("fixed_deposit", "FD 2", 4 * L), a("commercial_property", "Shop", 55 * L), a("gold", "Gold", 18 * L), a("cash", "Cash at home", 0.8 * L)],
      liabilities: [l("other", "Business-linked personal borrowing", 14 * L, 12.5, 31500, 60, true)],
      incomes: [i("business", "Wholesale profits", 160000, false), i("salary", "School teacher salary", 38000), i("rental", "Upper-floor rent", 16000, false)],
      expenses: [e("housing", 6000), e("food", 32000), e("transport", 14000), e("education", 18000), e("healthcare", 9000), e("utilities", 9000), e("family", 20000), e("discretionary", 22000)] }),
  make("diversified", "Diversified financial assets", "Wealth spread across deposits, funds, shares and bonds, with modest debt.",
    "Professional household renting by choice, with a long saving history.",
    { assets: [a("savings", "Savings", 6 * L), a("fixed_deposit", "FD ladder", 14 * L), a("mutual_fund", "Equity funds", 31 * L), a("mutual_fund", "Debt funds", 12 * L), a("equity", "Direct shares", 9 * L), a("gsec", "RBI Retail Direct", 8 * L), a("bonds", "PSU bonds", 5 * L), a("gold", "Gold", 7 * L)],
      liabilities: [l("vehicle", "Car loan", 3.6 * L, 9.1, 11500, 36)],
      incomes: [i("salary", "Salary 1", 155000), i("freelance", "Consulting", 55000, false), i("interest", "Interest", 14000)],
      expenses: [e("housing", 48000), e("food", 30000), e("transport", 11000), e("healthcare", 6000), e("utilities", 8000), e("insurance", 7500), e("discretionary", 35000)] }),
  make("stretched", "High debt, high spending", "A large income that is almost entirely committed before the month begins.",
    "Single high earner supporting children and parents, with several loans taken in quick succession.",
    { assets: [a("savings", "Savings", 1.4 * L), a("residential_property", "Apartment", 130 * L), a("equity", "ESOP shares, listed", 6 * L), a("other", "Car", 9 * L)],
      liabilities: [l("home", "Home loan", 98 * L, 8.9, 91000, 228, true), l("personal", "Personal loan", 9 * L, 14.5, 31000, 36), l("vehicle", "Car loan", 7.5 * L, 9.8, 19000, 48), l("credit_card", "Credit cards", 2.6 * L, 40, 26000, null)],
      incomes: [i("salary", "Salary", 310000)],
      expenses: [e("food", 40000), e("transport", 18000), e("education", 38000), e("healthcare", 14000), e("utilities", 12000), e("insurance", 9000), e("family", 30000), e("discretionary", 42000)] }),
];
