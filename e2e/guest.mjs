/**
 * End-to-end guest journey against a running production build.
 *   npm run build && npm start   (in one terminal)
 *   npm i --no-save playwright && node e2e/guest.mjs   (in another)
 */
import { chromium } from "playwright";
import fs from "node:fs";
const BASE = process.env.BASE_URL || "http://localhost:3000";
const OUT = process.env.OUT_DIR || "e2e/.out";
fs.mkdirSync(OUT, { recursive: true });
let failures = 0, passes = 0;
const check = (ok, what, detail = "") => { console.log(`${ok ? "  PASS" : "  FAIL"}  ${what}${detail ? "  — " + detail : ""}`); ok ? passes++ : failures++; };
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [], external = [], writes = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(`${page.url()}  ${m.text()}`); });
page.on("pageerror", (e) => errors.push(`${page.url()}  ${e}`));
page.on("request", (r) => {
  const u = new URL(r.url());
  if (/^https?:/.test(u.protocol) && u.origin !== new URL(BASE).origin) external.push(r.url());
  if (r.method() !== "GET" && r.method() !== "HEAD") writes.push(`${r.method()} ${r.url()}`);
});
const main = () => page.locator("main").innerText();
const go = async (p) => { await page.goto(BASE + p, { waitUntil: "load", timeout: 90000 }); await page.waitForTimeout(700); };

console.log("1-2. Open the site and understand it");
await go("/");
check((await page.locator("h1").innerText()) === "Your wealth is more than what you invest.", "headline");
check((await main()).includes("Emergency coverage"), "live demo shows a calculated result");
await page.waitForTimeout(1500);
check(await page.locator("canvas").count() > 0, "3D scene renders with WebGL");
await page.getByRole("button", { name: "What a portfolio app sees" }).click();
check((await main()).includes("Nothing"), "portfolio-only view toggles");

console.log("Empty state");
await go("/balance-sheet");
check((await main()).includes("There is nothing to analyse yet"), "empty state before any data");

console.log("3-4. Create a household by typing into the forms");
await page.getByRole("link", { name: "Enter your figures" }).click();
await page.waitForURL(/profile/);
const add = async () => page.getByRole("button", { name: /Add (an entry|another)/ }).click();
const set = async (i, type, label, value) => {
  const f = page.locator("fieldset").nth(i);
  if (type) await f.locator("select").selectOption(type);
  for (const [l, v] of Object.entries(Array.isArray(label) ? Object.fromEntries(label) : { [label]: value })) await f.getByLabel(l, { exact: false }).fill(v);
};
for (const [i, t, v] of [[0, "savings", "200000"], [1, "fixed_deposit", "300000"], [2, "mutual_fund", "500000"], [3, "residential_property", "4000000"]]) { await add(); await set(i, t, "Current value", v); }
check(await page.locator("fieldset").count() === 4, "add four assets");
await add(); await page.locator("fieldset").nth(4).getByRole("button", { name: "Delete entry" }).click();
check(await page.locator("fieldset").count() === 4, "delete an entry");
check(await page.locator("fieldset").nth(3).getByLabel("Current value").inputValue() === "40,00,000", "Indian currency formatting");
await page.getByRole("button", { name: "Continue" }).click();
await add(); await set(0, "home", [["Outstanding", "2000000"], ["Monthly repayment", "25000"], ["Interest rate", "9"], ["Months left", "120"]]);
await page.getByRole("button", { name: "Continue" }).click();
await add(); await set(0, "salary", "Monthly, after tax", "90000");
await add(); await set(1, "freelance", "Monthly, after tax", "30000");
check(!(await page.locator("fieldset").nth(1).getByRole("checkbox").isChecked()), "freelance defaults to variable");
await page.getByRole("button", { name: "Continue" }).click();
await add(); await set(0, "food", "Per month", "35000");
await add(); await set(1, "discretionary", "Per month", "20000");
await page.getByRole("button", { name: "Continue" }).click();
check((await main()).includes("Assets: 4 entries"), "review step summarises entries");

console.log("5. Balance sheet");
await page.getByRole("link", { name: "See my balance sheet" }).click();
await page.waitForURL(/balance-sheet/); await page.waitForTimeout(800);
let t = await main();
for (const s of ["₹30 lakh", "₹50 lakh", "₹20 lakh", "80%", "1.39×"]) check(t.includes(s), `balance sheet shows ${s}`);
await page.getByRole("button", { name: /Residential property \(Tier 4\)/ }).click();
check((await main()).includes("80% of total assets"), "selecting a layer explains its contribution");

console.log("6. Liquidity");
await go("/liquidity");
t = await main();
check(t.includes("8.2 months"), "emergency coverage 8.2 months");
check(t.includes("₹4.94 lakh"), "short-term liquidity ₹4.94 lakh");
await page.getByLabel("Liquidity tier for Fixed deposit").selectOption("4");
check((await main()).includes("3.3 months"), "moving the FD to Tier 4 recalculates to 3.3 months");
check((await main()).includes("₹1.6 lakh"), "shortfall against 6 months appears");
await page.getByRole("button", { name: "Reset tiers and haircuts to defaults" }).click();
check((await main()).includes("8.2 months"), "reset restores defaults");

console.log("7. Shock lab");
await go("/shock-lab");
check((await main()).includes("Sustainable on these assumptions"), "baseline is sustainable");
await page.getByRole("button", { name: "Income falls 25%" }).click();
t = await main();
check(t.includes("₹85,500"), "preset: income becomes ₹85,500");
check(t.includes("₹5,500"), "preset: cash flow becomes ₹5,500");
const slider = page.getByRole("slider", { name: /Stable income falls by/ });
await slider.fill("100");
check((await page.getByTestId("scenario-status").innerText()).includes("run out after about 7 months"), "slider updates immediately: funds run out after 7 months");
await page.getByLabel("Scenario name").fill("Job loss");
await page.getByRole("button", { name: "Keep this scenario" }).click();
await page.getByRole("button", { name: "Rates up 2 points" }).click();
await page.getByLabel("Scenario name").fill("Rate rise");
await page.getByRole("button", { name: "Keep this scenario" }).click();

console.log("8. Compare scenarios");
t = await main();
check(t.includes("Job loss") && t.includes("Rate rise"), "two kept scenarios side by side");

console.log("Navigation keeps data");
await page.getByRole("link", { name: "Resilience", exact: true }).click();
await page.waitForURL(/resilience/);
check(await page.getByTestId("resilience-score").count() === 1, "resilience score calculated");
check((await main()).includes("Why the score changes in your current scenario"), "score change is explained");
await go("/inflation");
check((await page.getByTestId("personal-rate").innerText()) === "6.58%", "personal inflation 6.58%");
await go("/compare");
check(await page.getByLabel(/My household \(yours\)/).count() === 1, "own household offered in comparison");
await page.getByLabel(/My household \(yours\)/).check();
check((await page.locator("table thead th").count()) === 4, "comparison adds a column");
await page.reload({ waitUntil: "load", timeout: 90000 });
await go("/balance-sheet");
check((await main()).includes("₹30 lakh"), "data survives reload in the same tab");

console.log("9. PDF report");
await go("/report");
const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 60000 }), page.getByRole("button", { name: "Download PDF" }).click()]);
const pdfPath = `${OUT}/guest-report.pdf`;
await dl.saveAs(pdfPath);
check(fs.readFileSync(pdfPath).subarray(0, 4).toString() === "%PDF", "report downloads as a real PDF");

console.log("Privacy");
check(writes.length === 0, "no POST/PUT/PATCH/DELETE request during the whole guest journey", writes.join(", "));
check(external.length === 0, "no requests to any other origin", external.join(", "));
check(await page.evaluate(() => localStorage.length === 0), "nothing in localStorage without opt-in");
const p2 = await ctx.newPage();
await go("/privacy"); // park the first tab on a page without WebGL while the second one loads
await p2.bringToFront();
await p2.goto(BASE + "/balance-sheet", { waitUntil: "load", timeout: 90000 });
await p2.getByText(/nothing to analyse|What you own/).first().waitFor({ timeout: 60000 });
check((await p2.locator("main").innerText()).includes("nothing to analyse"), "a new tab does not see the guest's figures");
await p2.close();
await page.bringToFront();
await go("/profile");
await page.getByRole("button", { name: "Review" }).click();
await page.getByLabel(/Keep these figures on this device/).check();
await page.waitForTimeout(300);
check(await page.evaluate(() => localStorage.length === 1), "opt-in stores on device");
page.once("dialog", (d) => d.accept());
await page.getByRole("button", { name: "Delete these figures" }).click();
await page.waitForTimeout(500);
check(await page.evaluate(() => !(localStorage.getItem("invisible-portfolio:v1") || "").includes("4000000") && !(sessionStorage.getItem("invisible-portfolio:v1") || "").includes("4000000")), "delete removes the figures from both storages");

console.log("Sample households");
await go("/compare");
await page.getByRole("button", { name: "Open this household" }).first().click();
await page.waitForURL(/balance-sheet/);
check((await main()).includes("a fictional household with invented figures"), "sample is labelled fictional");

console.log("Every page, every internal link");
const links = new Set();
for (const p of ["/", "/profile", "/balance-sheet", "/liquidity", "/shock-lab", "/inflation", "/resilience", "/compare", "/report", "/observatory", "/methodology", "/privacy", "/account"]) {
  const r = await page.goto(BASE + p, { waitUntil: "load", timeout: 90000 });
  await page.waitForTimeout(700);
  check(r.status() === 200, `GET ${p}`);
  for (const h of await page.locator("a[href^='/']").evaluateAll((as) => as.map((a) => a.getAttribute("href")))) links.add(h.split("#")[0]);
}
for (const l of links) { const r = await page.request.get(BASE + l); check(r.ok(), `link ${l}`); }
check(errors.length === 0, "no console or page errors", errors.join("\n        "));

console.log("Mobile, 390px");
const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const mp = await mctx.newPage();
await mp.goto(BASE + "/compare", { waitUntil: "load", timeout: 90000 });
await mp.getByRole("button", { name: "Open this household" }).first().click();
await mp.waitForURL(/balance-sheet/);
for (const p of ["/", "/profile", "/balance-sheet", "/liquidity", "/shock-lab", "/inflation", "/resilience", "/compare", "/report", "/observatory", "/methodology", "/privacy"]) {
  await mp.goto(BASE + p, { waitUntil: "load", timeout: 90000 });
  await mp.waitForTimeout(700);
  const w = await mp.evaluate(() => document.documentElement.scrollWidth);
  check(w <= 391, `no horizontal scroll on ${p}`, `width ${w}`);
}
await mp.getByRole("button", { name: "Menu" }).click();
check(await mp.getByRole("link", { name: "Shock lab" }).isVisible(), "mobile menu opens");
await mctx.close();

console.log("Reduced motion and no-WebGL fallback");
const b2 = await chromium.launch({ args: ["--disable-webgl", "--disable-3d-apis"] });
const np = await (await b2.newContext({ reducedMotion: "reduce" })).newPage();
await np.goto(BASE + "/", { waitUntil: "load", timeout: 90000 });
await np.waitForTimeout(800);
check(await np.locator("canvas").count() === 0 && await np.locator("figure button[title='Flat']").count() > 0, "flat chart is shown when WebGL is unavailable");
await b2.close();

await browser.close();
console.log(`\n${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
