# Methodology

The same content is published in the app at `/methodology`. The code that implements it is in `src/lib/finance/`.

## Economic concepts

### The household balance sheet

A household is a small economic unit with assets, liabilities and flows. Income and wealth are different objects: one is measured per month, the other at a point in time. A high salary with no assets and a paid-off house with no income are opposite positions that a single ‘how rich’ question would blur.

### Liquidity constraints and the wealthy hand-to-mouth

Kaplan, Violante and Weidner (2014) describe households that own substantial illiquid wealth yet behave as if they were poor when income falls, because they hold almost no liquid assets. The tier system here exists to make that distinction visible.

### Precautionary saving

When income is uncertain, holding a buffer has value beyond its return. This is why emergency coverage carries the largest weight in the resilience indicator, and also why a low savings-account rate is not automatically a reason to hold no cash.

### Intertemporal choice

Borrowing moves consumption from the future to the present; saving does the reverse. Debt is therefore neither good nor bad in itself. Whether it is sustainable depends on future income relative to future repayments, which is what the repayment burden and the rate shocks examine.

### Liquidity risk, market risk and opportunity cost

Cash has little price risk and a high opportunity cost. Shares are quick to sell but may have fallen exactly when they are needed. Property may hold its value and still take months to sell. Haircuts are a simple way of pricing those differences.

### Diversification and concentration

Spreading wealth across assets whose values do not move together reduces the damage any one can do. The HHI reported here measures spread across categories only; it cannot see correlation, so it is a floor on concentration risk.

### Real and nominal variables

Balances, salaries and EMIs are nominal. Welfare depends on real quantities. A fixed EMI becomes lighter under inflation if income keeps pace, while a fixed savings balance becomes smaller in real terms.

### Behavioural economics

Mental accounting (Thaler) can make jewellery or a flat feel like an emergency fund when neither would be sold in practice. Present bias (Laibson) helps explain under-saving for emergencies. Loss aversion (Kahneman and Tversky) can delay selling an asset below its purchase price even when cash is needed. These are reasons perceived and actual security can differ. The app does not infer any of them about a user.

### Inequality and financial inclusion

Two households with the same income or net worth can face very different risks depending on whether income is formal, whether credit is available at 9% or 36%, and whether wealth is held in land or in a bank. Averages hide this, which is why the product compares structures and never ranks households.

## Metrics

### Total assets

- **Definition:** Everything the household owns, at its estimated current value.
- **Formula:** A = Σ aᵢ
- **Variables:** aᵢ: value of asset i
- **Units:** Rupees
- **Required inputs:** A value for every listed asset
- **Assumptions:** Values are the user’s own estimates; no haircut is applied.
- **Interpretation:** The gross size of the balance sheet.
- **Limitations:** Property and jewellery values are often optimistic.
- **Example:** Example household: ₹2L savings, ₹3L FD, ₹5L mutual funds, ₹40L flat; ₹20L home loan at 9% with 120 months left and a ₹25,000 EMI; ₹90,000 salary plus ₹30,000 freelance; ₹35,000 essentials and ₹20,000 discretionary spending. A = ₹50 lakh.

### Total liabilities

- **Definition:** Everything the household owes.
- **Formula:** L = Σ lⱼ
- **Variables:** lⱼ: outstanding balance of debt j
- **Units:** Rupees
- **Required inputs:** A balance for every listed debt, or confirmation of none
- **Assumptions:** Future interest is not included.
- **Interpretation:** Claims against the household’s assets.
- **Limitations:** Informal debts and guarantees are missed unless entered.
- **Example:** L = ₹20 lakh.

### Household net worth

- **Definition:** Assets remaining after all debts are subtracted.
- **Formula:** NW = A − L
- **Variables:** A: total assets; L: total liabilities
- **Units:** Rupees; can be negative
- **Required inputs:** All asset values and debt balances
- **Assumptions:** Selling costs and taxes are ignored.
- **Interpretation:** A measure of ownership. It is silent on liquidity.
- **Limitations:** Excludes human capital and future pension rights.
- **Example:** NW = ₹50L − ₹20L = ₹30 lakh.

### Financial and physical assets

- **Definition:** A split of assets into claims (accounts, deposits, securities) and tangible items (property, gold, other).
- **Formula:** Sum of aᵢ within each class
- **Variables:** Class of asset i
- **Units:** Rupees
- **Required inputs:** Asset categories and values
- **Assumptions:** “Other” is treated as physical.
- **Interpretation:** Physical assets tend to be slower and costlier to sell.
- **Limitations:** Gold ETFs entered under Gold are classed as physical.
- **Example:** Financial ₹10 lakh; physical ₹40 lakh.

### Immediately accessible assets

- **Definition:** Money usable today without selling anything.
- **Formula:** T1 = Σ aᵢ(1 − hᵢ), over Tier 1 assets
- **Variables:** hᵢ: haircut as a fraction
- **Units:** Rupees
- **Required inputs:** Asset values; tiers and haircuts have defaults
- **Assumptions:** Cash, savings and current accounts default to Tier 1 with no haircut.
- **Interpretation:** The first line of defence.
- **Limitations:** Ignores minimum balances and daily withdrawal limits.
- **Example:** T1 = ₹2 lakh.

### Short-term accessible assets

- **Definition:** Tier 1 plus assets that can usually be turned into cash within days, subject to conditions.
- **Formula:** S = T1 + T2 = Σ aᵢ(1 − hᵢ), over Tiers 1 and 2
- **Variables:** hᵢ: haircut
- **Units:** Rupees
- **Required inputs:** Asset values
- **Assumptions:** FDs and RDs default to Tier 2 with a 2% haircut for early-closure cost.
- **Interpretation:** The buffer used for emergency coverage.
- **Limitations:** Actual penalties depend on the bank and the deposit’s age.
- **Example:** S = ₹2L + ₹3L × 0.98 = ₹4.94 lakh.

### Monthly household income

- **Definition:** Recurring take-home income.
- **Formula:** Y = Σ yₖ
- **Variables:** yₖ: monthly after-tax amount from source k
- **Units:** Rupees per month
- **Required inputs:** An amount for every source
- **Assumptions:** Variable sources are entered as averages.
- **Interpretation:** The flow that services costs and debt.
- **Limitations:** An average hides bad months.
- **Example:** Y = ₹1,20,000.

### Monthly household expenditure

- **Definition:** Everything that goes out in a normal month, including loan repayments.
- **Formula:** E = C + P
- **Variables:** C: living costs; P: debt repayments
- **Units:** Rupees per month
- **Required inputs:** Expense lines and every debt’s monthly repayment
- **Assumptions:** Repayments come from the debts step, so they are not double-counted as expenses.
- **Interpretation:** The run-rate cost of the household.
- **Limitations:** Irregular large costs are missed unless averaged in.
- **Example:** E = ₹55,000 + ₹25,000 = ₹80,000.

### Monthly cash flow

- **Definition:** What is left after all regular outgoings.
- **Formula:** CF = Y − E
- **Variables:** Y: income; E: expenditure
- **Units:** Rupees per month; can be negative
- **Required inputs:** Income, expenses, repayments
- **Assumptions:** A representative month.
- **Interpretation:** Negative means the buffer is being drawn down.
- **Limitations:** EMIs include principal, which is also a form of saving.
- **Example:** CF = ₹40,000.

### Disposable income

- **Definition:** Income left after essential costs and contractual repayments, before discretionary spending.
- **Formula:** D = Y − (Cₑ + P)
- **Variables:** Cₑ: essential living costs
- **Units:** Rupees per month
- **Required inputs:** As above, with expenses marked essential or not
- **Assumptions:** The user decides what is essential.
- **Interpretation:** Room to adjust in a crisis.
- **Limitations:** This is a household-budget definition. National accounts define disposable income differently (after taxes and transfers only).
- **Example:** D = ₹1,20,000 − ₹60,000 = ₹60,000.

### Debt-to-income ratio

- **Definition:** Stock of debt relative to a year of income.
- **Formula:** DTI = L / (12Y)
- **Variables:** L: total liabilities; Y: monthly income
- **Units:** Multiple (×)
- **Required inputs:** Debt balances and income
- **Assumptions:** Current income persists for the year.
- **Interpretation:** How many years of take-home pay the debt represents.
- **Limitations:** Lenders often use “DTI” for the repayment ratio; that is reported separately here as repayment burden. Undefined with debt and zero income.
- **Example:** DTI = ₹20L / ₹14.4L = 1.39×.

### Debt repayment burden

- **Definition:** Share of income committed to servicing debt.
- **Formula:** DSR = P / Y
- **Variables:** P: monthly repayments; Y: monthly income
- **Units:** Percent
- **Required inputs:** Repayments and income
- **Assumptions:** Stated EMIs are correct.
- **Interpretation:** Higher values leave less room to absorb a fall in income or a rise in rates.
- **Limitations:** A card paid in full each month inflates P. Undefined with repayments and zero income.
- **Example:** DSR = ₹25,000 / ₹1,20,000 = 20.8%.

### Emergency liquidity coverage

- **Definition:** Months the household could meet essential costs and repayments from Tier 1 and 2 assets alone.
- **Formula:** M = S / (Cₑ + P)
- **Variables:** S: short-term accessible assets
- **Units:** Months
- **Required inputs:** Assets, essential expenses, repayments
- **Assumptions:** No income at all during the period; discretionary spending stops.
- **Interpretation:** The single most direct measure of short-run resilience.
- **Limitations:** Ignores insurance, severance and family support.
- **Example:** M = ₹4.94L / ₹60,000 = 8.2 months.

### Liquidity shortfall

- **Definition:** Additional liquid funds needed to reach the user’s chosen target.
- **Formula:** max(0, T × (Cₑ + P) − S)
- **Variables:** T: target in months
- **Units:** Rupees
- **Required inputs:** As for coverage, plus a target
- **Assumptions:** Default target is six months.
- **Interpretation:** Zero means the target is met.
- **Limitations:** The right target depends on job security and dependants.
- **Example:** With T = 12: ₹7.2L − ₹4.94L = ₹2.26 lakh.

### Dependence on illiquid wealth

- **Definition:** Share of gross assets held in Tier 4.
- **Formula:** I = A₄ / A
- **Variables:** A₄: Tier 4 assets before haircut
- **Units:** Percent
- **Required inputs:** Asset values
- **Assumptions:** Tier assignments as shown on the liquidity page.
- **Interpretation:** High values mean net worth overstates financial flexibility.
- **Limitations:** Borrowing against gold or property can create liquidity that this does not capture.
- **Example:** I = ₹40L / ₹50L = 80%.

### Asset concentration

- **Definition:** Share of assets in the largest single category, shown with the Herfindahl–Hirschman index.
- **Formula:** max(sᶜ); HHI = Σ sᶜ²
- **Variables:** sᶜ: category c’s share of total assets
- **Units:** Percent; HHI from 0 to 1
- **Required inputs:** Asset values by category
- **Assumptions:** Assets in the same category are pooled.
- **Interpretation:** Higher means one price or one market drives the balance sheet.
- **Limitations:** Ignores correlation between categories and diversification within one fund.
- **Example:** Residential property: 80%. HHI = 0.8² + 0.1² + 0.06² + 0.04² = 0.655.

### Liability concentration

- **Definition:** Share of debt in the largest single loan type.
- **Formula:** max(sᵈ); HHI = Σ sᵈ²
- **Variables:** sᵈ: debt type d’s share of total liabilities
- **Units:** Percent; HHI from 0 to 1
- **Required inputs:** Debt balances by type
- **Assumptions:** Loans of the same type are pooled.
- **Interpretation:** Shows which terms and rates matter most.
- **Limitations:** Concentration in a cheap secured loan is very different from concentration in card debt.
- **Example:** Home loan is the only debt: 100%, HHI = 1.

### Short-term liabilities

- **Definition:** Principal that falls due in the next 12 months.
- **Formula:** For a level-payment loan: B − B·((1+r)ⁿ − (1+r)¹²)/((1+r)ⁿ − 1)
- **Variables:** B: balance; r: monthly rate; n: months left
- **Units:** Rupees
- **Required inputs:** Balance and months left; rate if known
- **Assumptions:** Card balances count in full. Without a rate, repayment is straight-line. Loans with 12 or fewer months count in full.
- **Interpretation:** Debt competing for this year’s cash.
- **Limitations:** Ignores bullet structures and moratoria.
- **Example:** For the ₹20L loan at 9% over 120 months, roughly ₹1.3 lakh.

### Real value

- **Definition:** A future rupee amount expressed in today’s purchasing power.
- **Formula:** Real = Nominal / (1 + π)ᵗ
- **Variables:** π: assumed annual inflation; t: years
- **Units:** Today’s rupees
- **Required inputs:** Amount, rate, years
- **Assumptions:** A constant inflation rate.
- **Interpretation:** How much the amount would actually buy.
- **Limitations:** Inflation is not constant, and no return on the money is assumed.
- **Example:** ₹10 lakh after 10 years at 6% buys what ₹5.58 lakh buys today.

### Personal inflation estimate

- **Definition:** CPI category inflation re-weighted by the household’s own spending mix.
- **Formula:** π_h = Σ wᶜ πᶜ
- **Variables:** wᶜ: share of living costs in category c; πᶜ: matched CPI division’s year-on-year inflation
- **Units:** Percent a year
- **Required inputs:** Monthly expenses by category
- **Assumptions:** Each expense category is matched to one CPI division; the match is editable.
- **Interpretation:** Shows whether this basket is facing faster or slower price rises than the national one.
- **Limitations:** A Laspeyres-style approximation with broad divisions, one month of rates, and no city or quality adjustment.
- **Example:** Half on food (8.64%) and half on transport (5.98%) gives 7.31%.

### Scenario outcomes

- **Definition:** The same metrics, recalculated after explicit changes to income, costs, rates or asset values.
- **Formula:** Apply shocks to inputs, then recompute. EMI′ = EMI + [f(B, r+Δr, n) − f(B, r, n)], with f(B, r, n) = B·r/(1 − (1+r)⁻ⁿ). Months to exhaustion = ⌊S / −CF⌋ when CF < 0.
- **Variables:** Δr: rate change; S: accessible funds; CF: scenario cash flow
- **Units:** As per each metric
- **Required inputs:** A household plus shock settings
- **Assumptions:** Price shocks compound on the same line. One-off bills are paid from Tier 1, then Tier 2. Term is held constant when rates change. Unshocked items stay fixed.
- **Interpretation:** A what-if comparison.
- **Limitations:** Not a forecast. Households adjust behaviour, and shocks interact in ways not modelled. Some banks extend term instead of raising EMI.
- **Example:** A 2-point rise on the ₹20L loan (9% to 11%, 120 months) adds about ₹2,215 a month.

## Resilience indicator (experimental)

For each component with measured value x, zero-point z and full-point f:

    component_score = 100 × min(1, max(0, (x − z) / (f − z)))
    indicator       = Σ weight × component_score / 100

| Component | Weight | Measure | Scores 0 at | Scores 100 at |
|---|--:|---|--:|--:|
| Emergency coverage | 20 | Liquid assets ÷ (essentials + repayments) | 0 months | 12 months |
| Debt repayment burden | 15 | Repayments ÷ income | 50% | 10% |
| Expenditure commitments | 12 | (Essentials + repayments) ÷ income | 95% | 40% |
| Short-term obligations | 10 | Liquid assets ÷ principal due in 12 months | 0× | 2× |
| Cash-flow margin | 10 | Cash flow ÷ income | 0% | 30% |
| Income stability | 10 | Stable income ÷ income | 0% | 100% |
| Dependence on illiquid wealth | 10 | Tier 4 assets ÷ total assets | 95% | 40% |
| Single-source dependence | 8 | Largest source ÷ income | 100% | 50% |
| Inflation exposure | 5 | 10% of essential costs ÷ income | 9% | 3% |

No total is shown if any component is unavailable. If nothing falls due within 12 months, the short-term component scores 100.

**Limitations.** Weights and anchor points are design choices, not estimates. Components are correlated. Insurance, dependants, health, age and informal support are ignored. It has not been validated against any real outcome.
