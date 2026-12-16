# Data sources

Last verified: **16 December 2026**.

## Transcribed official observations

MoSPI and RBI do not offer a simple, stable public JSON endpoint for these series, so values are transcribed from the official release into the code, each with its period and source link. The app labels them "last verified" and never calls them live.

| Indicator | Value | Unit | Reference period | Source | File |
|---|--:|---|---|---|---|
| CPI inflation | 6.17 | % YoY, All India Combined, provisional | November 2026 | MoSPI press release, 14 Dec 2026 | `src/lib/data/cpi.ts` |
| Food inflation (CFPI) | 9.04 | % YoY, provisional | November 2026 | same | `cpi.ts` |
| CPI by division (12 rates and weights) | various | % YoY | November 2026 | same, annexure | `cpi.ts` |
| Policy repo rate | 6.00 | % p.a. | Week ended 4 Dec 2026 | RBI Weekly Statistical Supplement, 11 Dec 2026 | `indicators.ts` |
| 91-day T-bill yield | 6.11 | % p.a. | Week ended 4 Dec 2026 | same | `indicators.ts` |
| 10-year G-sec par yield | 7.34 | % p.a. | Week ended 4 Dec 2026 | same | `indicators.ts` |
| Term deposit rate, >1 year | 6.00–6.80 | % p.a. | Week ended 4 Dec 2026 | same | `indicators.ts` |
| Savings deposit rate | 2.50 | % p.a. | Week ended 4 Dec 2026 | same | `indicators.ts` |
| Aggregate deposits, SCBs | 16.8 | % YoY | As on 30 Nov 2026 | same | `indicators.ts` |
| Bank credit, SCBs | 20.3 | % YoY | As on 30 Nov 2026 | same | `indicators.ts` |
| Household savings | 21.7 | % of GDP | FY 2024-25 | Rajya Sabha reply, **via a secondary report** (primary not retrieved; labelled as such in the app) | `indicators.ts` |
| Household debt | not shown | % of GDP | — | RBI Financial Stability Report, June 2026. **Not read from the primary document**, so no value is displayed | `indicators.ts` |

### How to update

- **CPI** (monthly, around the 12th–14th): open the new release on mospi.gov.in and update `period`, `published`, `url`, `headline`, `food` and the division rates in `src/lib/data/cpi.ts`. Run `npm test`; one test checks that the weights sum to 100 and roughly reproduce the headline, which catches most typos.
- **RBI** (weekly, Fridays): update values and dates from the new Weekly Statistical Supplement in `src/lib/data/indicators.ts`.
- Change the "checked on" dates on the home and Observatory pages, and this file.

## World Bank Open Data API

Fetched server-side from `api.worldbank.org/v2`, no key needed, cached for 24 hours, 8-second timeout. On failure the card says the indicator is unavailable; no substitute number is shown. Code: `src/lib/data/worldbank.ts`.

| Code | Indicator | Unit |
|---|---|---|
| `FP.CPI.TOTL.ZG` | Consumer price inflation | Annual % |
| `NY.GDP.MKTP.KD.ZG` | Real GDP growth | Annual % |
| `NY.GNS.ICTR.ZS` | Gross savings | % of GDP |
