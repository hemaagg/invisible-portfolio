import type { Metadata } from "next";
import "@fontsource-variable/newsreader";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "./globals.css";
import { HouseholdProvider } from "@/lib/store/household";
import { Header, Footer } from "@/components/chrome";

export const metadata: Metadata = {
  metadataBase: new URL("https://invisible-portfolio-six.vercel.app"),
  openGraph: { type: "website", siteName: "The Invisible Portfolio", locale: "en_IN" },
  title: { default: "The Invisible Portfolio — household wealth intelligence", template: "%s — The Invisible Portfolio" },
  description: "See your household's complete economic position: balance sheet, liquidity, financial shocks, inflation and resilience. Free, no account needed.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body className="flex min-h-screen flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 btn">Skip to content</a>
        <HouseholdProvider>
          <Header />
          <main id="main" className="flex-1">{children}</main>
          <Footer />
        </HouseholdProvider>
      </body>
    </html>
  );
}
