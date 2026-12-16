import { PageHead } from "@/components/ui";
export const metadata = { title: "Privacy" };

const S: [string, React.ReactNode][] = [
  ["If you use it as a guest", <>Your figures are held in your browser’s session storage and are erased when you close the tab. All calculations, scenarios and the PDF run on your device. The server delivers the pages and never receives your household figures.</>],
  ["If you tick “keep these figures on this device”", <>The same data moves to your browser’s local storage, so it survives closing the tab. Anyone who can use this browser profile could see it. Untick the box or delete the figures to remove it.</>],
  ["If you create an account and press save", <>Your email address, and the household profile, scenarios and report snapshots you choose to save, are stored in a PostgreSQL database hosted by Supabase. Row Level Security rules restrict every row to the account that created it. The connection is encrypted in transit, and Supabase encrypts stored data at rest. The people who operate this deployment and its database could technically read saved records: this is not end-to-end encryption.</>],
  ["What we ask for, and why", <>Asset values, to build the balance sheet and liquidity tiers. Debt balances and terms, for net worth and rate shocks. Income and spending, for cash flow and coverage. An email and password only if you want an account.</>],
  ["What we never ask for", <>Bank logins, card numbers, CVVs, UPI PINs, OTPs, PAN, Aadhaar, or any connection to your bank. If something claiming to be this site asks for these, do not provide them.</>],
  ["Analytics and third parties", <>The app includes no analytics, advertising or tracking scripts, and loads its fonts from its own server. Account emails (sign-up confirmation and password reset) are delivered through a third-party email service, which processes your email address to do so. The hosting provider keeps standard request logs (such as IP address and page requested). Household figures are never placed in URLs.</>],
  ["Retention and deletion", <>Guest data: until the tab closes. Saved data: until you delete it. On the Account page you can delete a saved household (with its scenarios and reports) or delete your whole account, which removes your login and every row linked to it. Provider backups may persist for the provider’s retention window.</>],
  ["Compliance", <>This project has not been audited or certified against any security or data-protection standard, and does not claim to be. Anyone operating it publicly is responsible for their obligations, including under India’s Digital Personal Data Protection Act, 2023.</>],
];

export default function Page() {
  return (
    <>
      <PageHead title="Privacy">What is collected, why, and where it lives.</PageHead>
      <dl className="wrap divide-y divide-stone">
        {S.map(([k, v]) => <div key={k} className="grid gap-2 py-5 md:grid-cols-[17rem_1fr] md:gap-8"><dt className="font-serif text-lg text-forest">{k}</dt><dd className="max-w-[72ch] text-sm leading-relaxed">{v}</dd></div>)}
      </dl>
    </>
  );
}
