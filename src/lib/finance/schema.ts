/** Runtime validation for household data coming from storage, imports or the database. */
import { z } from "zod";
import { ASSETS, EXPENSES, INCOMES, LIABILITIES } from "./categories";

const keys = <T extends object>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
const money = z.number().finite().min(0).max(1e14).nullable();
const id = z.string().min(1).max(80);
const name = z.string().max(120);

export const householdSchema = z.object({
  name: z.string().max(120),
  targetMonths: z.number().int().min(1).max(60),
  none: z.object({ assets: z.boolean(), liabilities: z.boolean(), incomes: z.boolean(), expenses: z.boolean() }).partial(),
  assets: z.array(z.object({
    id, name, category: z.enum(keys(ASSETS)), value: money,
    tier: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).nullish(),
    haircut: z.number().min(0).max(100).nullish(),
  })).max(500),
  liabilities: z.array(z.object({
    id, name, category: z.enum(keys(LIABILITIES)), balance: money,
    rate: z.number().min(0).max(100).nullable(), payment: money,
    months: z.number().int().min(0).max(720).nullable(), floating: z.boolean(),
  })).max(500),
  incomes: z.array(z.object({ id, name, category: z.enum(keys(INCOMES)), monthly: money, stable: z.boolean() })).max(500),
  expenses: z.array(z.object({ id, name, category: z.enum(keys(EXPENSES)), monthly: money, essential: z.boolean() })).max(500),
});
