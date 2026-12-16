# The Invisible Portfolio

**Your wealth is more than what you invest.**

**Live site: https://invisible-portfolio-six.vercel.app**

A household wealth intelligence platform for Indian households, built around one research question:

> How financially resilient is a household when we account for its complete economic position, rather than just the investments it owns?

![Home page](docs/screenshots/home.png)

## The problem

A portfolio tracker tells you what your investments are worth. It does not tell you whether you could pay a hospital bill this week. A household with a ₹1.65 crore flat and ₹2 lakh in savings has a high net worth and about a month of real buffer. Economists call a version of this the "wealthy hand-to-mouth" (Kaplan, Violante and Weidner, 2014).

This app makes that gap visible, using the household's own figures and formulas anyone can inspect.

## Features

| Module | What it does | Route |
|---|---|---|
| Household profile | Guided entry of assets, debts, income and spending | `/profile` |
| Invisible balance sheet | Interactive 3D layered balance sheet, concentration measures | `/balance-sheet` |
| Liquidity engine | Four liquidity tiers with editable tiers and haircuts | `/liquidity` |
| Shock lab | Income, cost, rate, price and one-off shocks; saved scenario comparison | `/shock-lab` |
| Inflation lab | Real value, goal costs, expenditure-weighted personal inflation | `/inflation` |
| Resilience | Nine published components and an experimental 0–100 indicator | `/resilience` |
| Comparison | Your household beside five fictional ones | `/compare` |
| Report | 14-section PDF generated in the browser | `/report` |
| Observatory | Dated official indicators (MoSPI, RBI) and World Bank series | `/observatory` |
| Methodology | Definition, formula, assumptions, limitations and example per metric | `/methodology` |
| Accounts (optional) | Save households, scenarios and dated reports; delete everything | `/account` |

| | |
|---|---|
| ![Balance sheet](docs/screenshots/balance-sheet.png) | ![Shock lab](docs/screenshots/shock-lab.png) |
| ![Resilience](docs/screenshots/resilience.png) | ![Observatory](docs/screenshots/observatory.png) |

## Stack

Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, React Three Fiber / Three.js, Recharts, @react-pdf/renderer, Supabase (Postgres + Auth), Zod, Vitest, Playwright. Deploys to Vercel.

## Architecture

```
src/
  lib/finance/    All economics. Pure TypeScript, no React, no network. Start reading here.
    types.ts        what a household is
    metrics.ts      net worth, liquidity, ratios
    shocks.ts       scenario engine
    resilience.ts   the nine-component indicator
    inflation.ts    real values, personal inflation
  lib/data/       CPI figures, Observatory indicators, sample households, World Bank client
  lib/store/      browser-side state (session storage by default)
  lib/supabase/   every database call, in one file
  components/     shared UI, the 3D balance sheet, the PDF document
  app/            one folder per page
  tests/          unit tests for lib/
supabase/         schema, Row Level Security, access-control test
e2e/              browser test of the full guest journey
```

The one idea to understand: **pages never do maths.** A page takes a `Household`, passes it to a function in `lib/finance`, and displays the result. A shock is just a function from one `Household` to another, which is why scenario numbers and baseline numbers are produced by identical code.

Three decisions worth being able to defend:

1. **Missing is not zero.** Every metric returns either a number or a reason it is unavailable. An app that silently treats a blank loan balance as ₹0 would tell someone they are safer than they are.
2. **Calculations run in the browser.** Guests never send their figures to a server, so the privacy promise is structural and not just a policy.
3. **No partial resilience score.** If one component cannot be calculated, no total is shown.

## Running it locally

Requires Node 20+.

```bash
npm install
npm run dev        # http://localhost:3000
```

That is enough for everything except accounts.

```bash
npm test           # unit tests
npm run typecheck
npm run build && npm start
```

## Environment variables

See `.env.example`. All are optional.

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Enables accounts |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable (or anon) key. Public by design |
| `WORLD_BANK_API_BASE` | Override for testing only |

## Deploying

1. **Supabase** (only for accounts): create a project and run `supabase/schema.sql` in the SQL Editor. Run `supabase/rls-test.sql` to confirm users cannot see each other's data.
2. **Vercel**: import this repository, add the two `NEXT_PUBLIC_` variables, deploy.
3. **Supabase → Authentication → URL Configuration**: set *Site URL* to your Vercel URL and add `https://<your-domain>/account` to the redirect URLs, or confirmation emails will link to localhost.
4. **Before inviting the public to register**: configure custom SMTP in Supabase. The built-in email sender is for development and is heavily restricted.

## Data sources

MoSPI (CPI), RBI Weekly Statistical Supplement (rates, deposits, credit), World Bank Open Data (annual series). Details, dates and update steps are in [DATA_SOURCES.md](DATA_SOURCES.md).

## Disclaimer

Educational and analytical. Not a registered investment adviser, financial planner or bank. No product recommendations. Scenarios are not predictions.

See also: [METHODOLOGY.md](METHODOLOGY.md), [PRIVACY.md](PRIVACY.md), [TESTING.md](TESTING.md), [CONTRIBUTING.md](CONTRIBUTING.md).
