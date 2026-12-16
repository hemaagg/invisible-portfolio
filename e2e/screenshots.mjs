/** Regenerates the README screenshots from a running production build: node e2e/screenshots.mjs */
import { chromium } from "playwright";
const BASE = process.env.BASE_URL || "http://localhost:3000";
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage({ viewport: { width: 1280, height: 860 } });
const shot = async (path, name, wait = 2500) => {
  await p.goto(BASE + path, { waitUntil: "load" }); await p.waitForTimeout(wait);
  await p.screenshot({ path: `docs/screenshots/${name}.png`, timeout: 120000 });
};
await shot("/", "home", 6000);
await p.goto(BASE + "/compare"); await p.waitForTimeout(1500);
await p.getByRole("button", { name: "Open this household" }).first().click();
await p.waitForURL(/balance-sheet/); await p.waitForTimeout(6000);
await p.screenshot({ path: "docs/screenshots/balance-sheet.png", timeout: 120000 });
await shot("/liquidity", "liquidity");
await p.goto(BASE + "/shock-lab"); await p.waitForTimeout(1500);
await p.getByRole("button", { name: "Income falls 25%" }).click(); await p.waitForTimeout(1500);
await p.screenshot({ path: "docs/screenshots/shock-lab.png" });
await shot("/resilience", "resilience");
await shot("/inflation", "inflation");
await shot("/observatory", "observatory");
const m = await b.newPage({ viewport: { width: 390, height: 844 } });
await m.goto(BASE + "/"); await m.waitForTimeout(4000);
await m.screenshot({ path: "docs/screenshots/mobile.png", timeout: 120000 });
await b.close();
