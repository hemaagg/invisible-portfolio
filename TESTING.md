# Testing

Results below are from runs on 16 December 2026. Nothing is listed as passing unless it was run.

## 1. Unit tests: 100/100 passing

`npm test`. Covers totals, net worth, cash flow, debt ratios, tiers and haircuts, emergency coverage, amortisation (checked against a month-by-month schedule), every shock type, inflation maths, the resilience indicator against a hand calculation, zero and missing values, negative cash flow, high debt, invalid input, extreme assumptions, and World Bank response parsing.

## 2. Guest journey in a real browser: 81/81 checks passing

`e2e/guest.mjs`, Playwright with Chromium against the production build. Types a household into the forms, then checks balance sheet figures, liquidity reclassification, shock presets and sliders, scenario comparison, resilience, personal inflation, PDF download, storage and deletion behaviour, every page and internal link, console errors, horizontal overflow on 12 pages at 390px, and the no-WebGL fallback.

To run it:

```bash
npm run build && npm start
# second terminal
npm i --no-save playwright && npx playwright install chromium
node e2e/guest.mjs
```

## 3. Database access control: 14/14 passing

`supabase/rls-test.sql`, run against the real Supabase project (Postgres 17) in a rolled-back transaction: owner access, cross-user read/update/delete blocked, overwrite through the save function blocked, forged `user_id` blocked, anonymous access blocked, account deletion cascades fully and leaves other users untouched.

## 4. Not covered by these runs

- The sign-up and sign-in screens end to end, including confirmation email delivery.
- A successful live response from the World Bank API (the development environment could not reach it; parsing and the failure path are tested).
- Safari, Firefox and physical devices.
- Screen-reader testing by a person, and load testing.
