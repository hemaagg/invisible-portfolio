# Privacy and data handling

| Situation | Where household figures live | How long |
|---|---|---|
| Guest (default) | Browser `sessionStorage` only | Until the tab closes |
| Guest who ticks "keep on this device" | Browser `localStorage` | Until they untick it or delete |
| Signed in, after pressing save | Supabase Postgres, under Row Level Security | Until they delete the household or their account |

- Calculations and PDF generation run in the browser. The end-to-end test asserts that a full guest journey makes no POST/PUT/PATCH/DELETE request and no request to another origin.
- No analytics, ads or tracking scripts. Fonts are self-hosted. Figures are never put in URLs.
- Never collected: bank logins, card numbers, OTPs, PAN, Aadhaar.
- Every user-owned table has an owner-only RLS policy; child rows are tied to their household by a composite foreign key on `(household_id, user_id)`. See `supabase/schema.sql` and `supabase/rls-test.sql`.
- Data is encrypted in transit and at rest by the infrastructure. It is **not end-to-end encrypted**: an operator with database access could read saved records.
- No certification or legal compliance is claimed. An operator serving the public is responsible for their obligations, including under the Digital Personal Data Protection Act, 2023.
