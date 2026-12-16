/** The downloadable report. Rendered entirely in the browser with @react-pdf/renderer. */
import { Document, Font, Page, StyleSheet, Text, View, pdf } from "@react-pdf/renderer";
import { computeMetrics, label, tierOf, haircutOf, type Result, type Slice } from "@/lib/finance/metrics";
import { band, computeResilience, COMPONENTS } from "@/lib/finance/resilience";
import { noShock, PRESETS, runScenario, type Shock } from "@/lib/finance/shocks";
import { personalInflation, futureCost } from "@/lib/finance/inflation";
import { observe } from "@/lib/finance/observations";
import { ASSETS, LIABILITIES, TIERS } from "@/lib/finance/categories";
import { CPI } from "@/lib/data/cpi";
import { inr, months, pct, times } from "@/lib/format";
import type { Household, Tier } from "@/lib/finance/types";

const s = StyleSheet.create({
  page: { paddingTop: 48, paddingBottom: 56, paddingHorizontal: 48, fontFamily: "NotoSans", fontSize: 9, color: "#302A24" },
  title: { fontSize: 24, color: "#263D32", fontWeight: 600, lineHeight: 1.2 },
  h: { fontSize: 13, color: "#263D32", fontWeight: 600, marginTop: 16, marginBottom: 6, paddingBottom: 3, borderBottomWidth: 0.75, borderBottomColor: "#B4A38C" },
  p: { marginBottom: 4 },
  row: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#D7CDBE", paddingVertical: 3 },
  k: { flex: 1, paddingRight: 8 },
  v: { width: 150, textAlign: "right" },
  head: { fontWeight: 600, color: "#4F5943" },
  note: { fontSize: 8, color: "#4F5943", marginTop: 3 },
  foot: { position: "absolute", bottom: 26, left: 48, right: 48, fontSize: 7.5, color: "#4F5943", textAlign: "center", height: 12 },
  banner: { marginTop: 10, padding: 8, backgroundColor: "#EAE1D3", borderLeftWidth: 3, borderLeftColor: "#B8795B" },
});

const val = (r: Result, f: (v: number) => string) => (r.ok ? f(r.value) : `Unavailable. ${r.reason}`);
const KV = ({ k, v }: { k: string; v: string }) => <View style={s.row} wrap={false}><Text style={s.k}>{k}</Text><Text style={s.v}>{v}</Text></View>;
const H = ({ children }: { children: string }) => <Text style={s.h} minPresenceAhead={60}>{children}</Text>;
const Bars = ({ items, color }: { items: (Slice & { name: string })[]; color: string }) => (
  <View>{items.map((i) => (
    <View key={i.key} style={{ marginBottom: 5 }} wrap={false}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text>{i.name}</Text><Text>{inr(i.value)}   {pct(i.share)}</Text></View>
      <View style={{ height: 5, backgroundColor: "#EAE1D3", marginTop: 2 }}><View style={{ height: 5, width: `${Math.max(0.5, i.share * 100)}%`, backgroundColor: color }} /></View>
    </View>))}</View>
);

function Report({ h, shock, sample, date }: { h: Household; shock: Shock; sample: boolean; date: string }) {
  const m = computeMetrics(h);
  const res = computeResilience(h);
  const custom = JSON.stringify(shock) !== JSON.stringify(noShock());
  const scenarios = [...(custom ? [{ name: "Your scenario from the shock lab", shock }] : []), ...PRESETS.map((p) => ({ name: `${p.name} (${p.describe})`, shock: { ...noShock(), ...p.shock } }))];
  const personal = personalInflation(h.expenses);
  const obs = observe(h);
  return (
    <Document title={`Household wealth report: ${h.name}`} author="The Invisible Portfolio">
      <Page size="A4" style={s.page}>
        <Text style={s.foot} fixed render={({ pageNumber, totalPages }) => `The Invisible Portfolio. Educational analysis, not financial advice.   Page ${pageNumber} of ${totalPages}`} />
        <Text style={s.title}>Household wealth report</Text>
        <Text style={{ marginTop: 6 }}>{h.name}. Prepared {date} with The Invisible Portfolio.</Text>
        {sample && <View style={s.banner}><Text>This report describes a fictional household. All household figures in it are invented.</Text></View>}
        <View style={s.banner}><Text>Educational analysis of self-reported figures. Not investment, tax or legal advice. The accuracy of every number depends on the information entered and the assumptions listed at the end.</Text></View>

        <H>1. Household financial overview</H>
        <KV k="Total assets" v={val(m.totalAssets, inr)} />
        <KV k="Total liabilities" v={val(m.totalLiabilities, inr)} />
        <KV k="Monthly take-home income" v={val(m.income, inr)} />
        <KV k="Monthly expenditure, including repayments" v={val(m.expenditure, inr)} />

        <H>2. Asset composition</H>
        {m.assetSlices.length ? <Bars color="#69765A" items={m.assetSlices.map((x) => ({ ...x, name: x.label }))} /> : <Text>No asset values were entered.</Text>}
        <KV k="Financial assets" v={val(m.financialAssets, inr)} />
        <KV k="Physical assets" v={val(m.physicalAssets, inr)} />

        <H>3. Liability composition</H>
        {m.liabilitySlices.length ? <Bars color="#B8795B" items={m.liabilitySlices.map((x) => ({ ...x, name: LIABILITIES[x.key as keyof typeof LIABILITIES] }))} /> : <Text>{h.none.liabilities ? "The household reports no debts." : "No outstanding balances were entered."}</Text>}
        {h.liabilities.map((l) => <KV key={l.id} k={label(l, LIABILITIES[l.category])} v={[l.balance === null ? "balance not given" : inr(l.balance), l.rate === null ? null : `${l.rate}%`, l.payment === null ? null : `${inr(l.payment)}/mo`, l.months === null ? null : `${l.months} mo left`].filter(Boolean).join(", ")} />)}

        <H>4. Net worth</H>
        <KV k="Total assets − total liabilities" v={val(m.netWorth, inr)} />
        <KV k="Largest asset category as a share of assets" v={val(m.assetConcentration, pct)} />

        <H>5. Liquidity analysis</H>
        <View style={[s.row, s.head]}><Text style={s.k}>Tier</Text><Text style={{ width: 110, textAlign: "right" }}>Gross</Text><Text style={s.v}>After haircuts</Text></View>
        {([1, 2, 3, 4] as Tier[]).map((t) => <View key={t} style={s.row}><Text style={s.k}>{t}. {TIERS[t].name}</Text><Text style={{ width: 110, textAlign: "right" }}>{m.tier[t].ok ? inr((m.tier[t] as { value: number }).value) : "Unavailable"}</Text><Text style={s.v}>{m.tierNet[t].ok ? inr((m.tierNet[t] as { value: number }).value) : "Unavailable"}</Text></View>)}
        <KV k="Emergency coverage (Tiers 1+2 ÷ essential costs and repayments)" v={val(m.emergencyMonths, months)} />
        <KV k="Coverage from Tier 1 alone" v={val(m.immediateMonths, months)} />
        <KV k={`Shortfall against a ${h.targetMonths}-month target`} v={val(m.shortfall, inr)} />
        <KV k="Share of assets that is illiquid" v={val(m.illiquidShare, pct)} />

        <H>6. Monthly cash-flow analysis</H>
        <KV k="Income" v={val(m.income, inr)} />
        <KV k="of which stable" v={val(m.stableIncome, inr)} />
        <KV k="Living costs" v={val(m.livingCosts, inr)} />
        <KV k="of which essential" v={val(m.essentialCosts, inr)} />
        <KV k="Debt repayments" v={val(m.debtPayments, inr)} />
        <KV k="Disposable income (after essentials and repayments)" v={val(m.disposableIncome, inr)} />
        <KV k="Net monthly cash flow" v={val(m.cashFlow, inr)} />

        <H>7. Debt analysis</H>
        <KV k="Repayments ÷ monthly income" v={val(m.debtBurden, pct)} />
        <KV k="Liabilities ÷ annual income" v={val(m.debtToIncome, times)} />
        <KV k="Principal due within 12 months" v={val(m.shortTermLiabilities, inr)} />
        <KV k="Largest debt type as a share of liabilities" v={val(m.liabilityConcentration, pct)} />

        <H>8. Inflation exposure</H>
        <KV k={`Headline CPI inflation, ${CPI.period} (MoSPI, provisional)`} v={`${CPI.headline}%`} />
        <KV k="Expenditure-weighted estimate for this household" v={personal ? `${personal.rate.toFixed(2)}%` : "Unavailable. No expenses entered."} />
        <KV k="Today’s living costs in 10 years at headline rate" v={m.livingCosts.ok ? `${inr(futureCost(m.livingCosts.value, CPI.headline, 10))} a month` : val(m.livingCosts, inr)} />

        <H>9. Financial shock results</H>
        <Text style={s.note}>Hypothetical scenarios calculated from the figures above. They are not predictions.</Text>
        {scenarios.map((sc) => { const r = runScenario(h, sc.shock); return (
          <View key={sc.name} style={{ marginTop: 6 }} wrap={false}>
            <Text style={{ fontWeight: 600 }}>{sc.name}</Text>
            <Text>{r.status}</Text>
            <Text>Cash flow: {val(r.scenario.cashFlow, inr)}.  Coverage: {val(r.scenario.emergencyMonths, months)}.  Net worth: {val(r.scenario.netWorth, inr)}.</Text>
            {r.notes.map((n) => <Text key={n} style={s.note}>{n}</Text>)}
          </View>); })}

        <H>10. Resilience assessment</H>
        <Text style={s.p}>{res.total.ok ? `Experimental indicator: ${Math.round(res.total.value)} out of 100 (${band(res.total.value)}). This indicator has not been empirically validated.${res.cap ? ` ${res.cap.reason}` : ""}` : `No score: ${res.total.reason}`}</Text>
        {res.components.map((c) => <KV key={c.key} k={`${c.label} (weight ${c.weight}%)`} v={c.input.ok && c.score.ok ? `${c.unit === "months" ? months(c.input.value) : c.unit === "percent" ? pct(c.input.value) : times(c.input.value)}, ${((c.weight * c.score.value) / 100).toFixed(1)} points` : "Unavailable"} />)}

        <H>11. Important observations</H>
        {obs.length ? obs.map((o) => <View key={o.title} style={{ marginBottom: 5 }} wrap={false}><Text style={{ fontWeight: 600 }}>{o.title}</Text><Text>{o.body}</Text></View>) : <Text>None of the observation thresholds described in the methodology were triggered by the figures entered.</Text>}

        <H>12. Methodology</H>
        <Text style={s.p}>Net worth is assets minus liabilities. Liquidity is measured after applying a percentage haircut to each asset according to the table below. Monthly expenditure is living costs plus stated debt repayments. Principal due within a year is derived from a level-payment amortisation where a rate and term are given, and straight-line where only a term is given. Rate shocks add the change in the textbook EMI to the stated repayment, holding the term constant. The resilience indicator maps {COMPONENTS.length} ratios to 0–100 by linear interpolation and combines them with the weights shown in section 10.</Text>

        <H>13. Assumptions</H>
        <KV k="Emergency fund target" v={`${h.targetMonths} months`} />
        {h.assets.map((a) => <KV key={a.id} k={label(a, ASSETS[a.category].label)} v={`${a.value === null ? "no value" : inr(a.value)}, Tier ${tierOf(a)}, ${haircutOf(a)}% haircut${a.tier != null || a.haircut != null ? " (edited)" : ""}`} />)}

        <H>14. Limitations</H>
        {["All household figures are self-reported and have not been verified.", "Taxes on selling assets, insurance payouts, informal support from family and employer benefits are not modelled.", "Haircuts are fixed assumptions. Actual sale prices and delays in a crisis can be much worse.", "Scenarios hold everything not explicitly shocked constant, including behaviour.", "The resilience weights and thresholds are design choices without empirical validation.", "A qualified professional who knows your circumstances may reach different conclusions."].map((t) => <Text key={t} style={s.p}>• {t}</Text>)}

      </Page>
    </Document>
  );
}

let fontsReady = false;
export async function buildReport(h: Household, shock: Shock, sample: boolean): Promise<Blob> {
  if (!fontsReady) {
    Font.register({ family: "NotoSans", fonts: [{ src: "/fonts/NotoSans-Regular.ttf" }, { src: "/fonts/NotoSans-SemiBold.ttf", fontWeight: 600 }] });
    Font.registerHyphenationCallback((w) => [w]);
    fontsReady = true;
  }
  const date = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  return pdf(<Report h={h} shock={shock} sample={sample} date={date} />).toBlob();
}
