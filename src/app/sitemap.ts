import type { MetadataRoute } from "next";
const PAGES = ["", "/profile", "/balance-sheet", "/liquidity", "/shock-lab", "/inflation", "/resilience", "/compare", "/report", "/observatory", "/methodology", "/privacy"];
export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((p) => ({ url: `https://invisible-portfolio-six.vercel.app${p}` }));
}
