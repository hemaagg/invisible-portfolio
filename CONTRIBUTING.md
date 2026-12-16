# Contributing

1. `npm install`, then `npm run dev`.
2. Economics changes go in `src/lib/finance/` and need a unit test with a hand-worked expected value. Update `src/lib/data/methods.ts` in the same change so the methodology page stays true.
3. Never add an economic figure without its source, unit and reference period.
4. Before opening a pull request: `npm run typecheck && npm test && npm run build`.
5. No product recommendations, and no copy that presents a scenario as a prediction.
