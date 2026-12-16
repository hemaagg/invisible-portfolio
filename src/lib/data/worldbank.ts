/** Server-side World Bank Open Data client. No API key needed. Failures return ok: false. */
import { z } from "zod";

const SERIES = [
  { code: "FP.CPI.TOTL.ZG", name: "Consumer price inflation", unit: "Annual %", matters: "A run of years shows whether today’s inflation is unusual or ordinary for India." },
  { code: "NY.GDP.MKTP.KD.ZG", name: "Real GDP growth", unit: "Annual %", matters: "Growth shapes job security and income prospects, the other side of every household balance sheet." },
  { code: "NY.GNS.ICTR.ZS", name: "Gross savings", unit: "% of GDP", matters: "Savings by households, firms and government together. It is broader than household saving alone." },
];

const schema = z.tuple([
  z.object({ lastupdated: z.string().optional() }).passthrough(),
  z.array(z.object({ date: z.string(), value: z.number().nullable() }).passthrough()),
]);

type Base = (typeof SERIES)[number];
export type WBSeries =
  | (Base & { ok: true; updated: string | null; points: { year: string; value: number }[] })
  | (Base & { ok: false });

export function parse(json: unknown) {
  const [meta, rows] = schema.parse(json);
  const points = rows.filter((r) => r.value !== null).map((r) => ({ year: r.date, value: r.value! }))
    .sort((a, b) => b.year.localeCompare(a.year));
  if (!points.length) throw new Error("no observations");
  return { updated: meta.lastupdated ?? null, points };
}

export async function getWorldBank(): Promise<WBSeries[]> {
  return Promise.all(SERIES.map(async (s): Promise<WBSeries> => {
    try {
      const base = process.env.WORLD_BANK_API_BASE || "https://api.worldbank.org/v2";
      const res = await fetch(`${base}/country/IND/indicator/${s.code}?format=json&per_page=12&mrv=10`, {
        next: { revalidate: 86400 }, signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return { ...s, ok: true, ...parse(await res.json()) };
    } catch {
      return { ...s, ok: false };
    }
  }));
}
