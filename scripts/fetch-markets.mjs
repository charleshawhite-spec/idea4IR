// Writes public/news/markets.json: market prices, 10-year government bond yields and public-finance
// figures. All sources are free and need no key:
// - prices: Yahoo Finance's public chart endpoint (unofficial; delayed, last trade or close)
// - 10-year bond yields: OECD, monthly averages
// - growth, inflation, debt, budget and current account: World Bank, latest year available
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import isoCountries from "i18n-iso-countries";

const INSTRUMENTS = JSON.parse(readFileSync(new URL("../src/data/instruments.json", import.meta.url), "utf8"));
const MAX_FAILED_SHARE = 0.25;
// The site looks up every instrument's country; a code outside src/data/countries.ts breaks the Markets page.
const KNOWN = new Set([...readFileSync(new URL("../src/data/countries.ts", import.meta.url), "utf8").matchAll(/"code":"([A-Z]{2})"/g)].map((m) => m[1]));
const unknown = INSTRUMENTS.filter((i) => i.country !== null && !KNOWN.has(i.country));
if (unknown.length) throw new Error(`Instruments with a country the site does not know: ${unknown.map((i) => `${i.symbol} ${i.country}`).join(", ")}`);
// The OECD server answers the same query with 200 or 500 from one minute to the next, so server errors get two more tries.
const get = async (url, as, tries = 3) => {
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(30000) });
  if (res.status >= 500 && tries > 1) {
    await new Promise((r) => setTimeout(r, 15000));
    return get(url, as, tries - 1);
  }
  if (!res.ok) throw new Error(`${url} returned ${res.status}`);
  return as === "text" ? res.text() : res.json();
};

// ---- prices
async function quote(i) {
  const data = await get(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(i.symbol)}?range=1mo&interval=1d`);
  const r = data.chart?.result?.[0];
  if (!r) throw new Error(`no chart for ${i.symbol}`);
  const points = r.timestamp.map((t, k) => [t, r.indicators.quote[0].close[k]]).filter(([, c]) => c !== null);
  if (points.length < 2) throw new Error(`too few prices for ${i.symbol}`);
  const [t, last] = points.at(-1);
  const prev = points.at(-2)[1];
  return { ...i, price: last, change: ((last - prev) / prev) * 100, currency: r.meta.currency ?? null, time: new Date(t * 1000).toISOString(), closes: points.map(([, c]) => Number(c.toPrecision(6))) };
}
const settled = await Promise.allSettled(INSTRUMENTS.map(quote));
const failed = settled.map((s, k) => (s.status === "rejected" ? `${INSTRUMENTS[k].symbol}: ${s.reason.message}` : null)).filter(Boolean);
if (failed.length > INSTRUMENTS.length * MAX_FAILED_SHARE) throw new Error(`${failed.length} of ${INSTRUMENTS.length} prices failed:\n${failed.join("\n")}`);
if (failed.length) console.warn(`::warning::${failed.length} price(s) skipped:\n${failed.join("\n")}`);
const quotes = settled.filter((s) => s.status === "fulfilled").map((s) => s.value);

// ---- 10-year government bond yields (OECD, monthly)
const oecd = await get("https://sdmx.oecd.org/public/rest/data/OECD.SDD.STES,DSD_STES@DF_FINMARK,4.0/.M.IRLT.PA.....?lastNObservations=1&format=csvfilewithlabels", "text");
const rows = oecd.trim().split("\n").map((l) => l.match(/("[^"]*"|[^,]*)(,|$)/g).map((c) => c.replace(/,$/, "").replace(/^"|"$/g, "")));
const head = rows[0];
const col = (name) => {
  const k = head.indexOf(name);
  if (k < 0) throw new Error(`OECD file has no ${name} column`);
  return k;
};
const [cArea, cTime, cValue] = [col("REF_AREA"), col("TIME_PERIOD"), col("OBS_VALUE")];
const yields = {};
for (const r of rows.slice(1)) {
  const code = isoCountries.alpha3ToAlpha2(r[cArea]);
  if (code && r[cValue]) yields[code] = { value: Number(r[cValue]), period: r[cTime] };
}

// ---- public finances (World Bank, latest non-empty year per country)
const INDICATORS = {
  growth: "NY.GDP.MKTP.KD.ZG",
  inflation: "FP.CPI.TOTL.ZG",
  debt: "GC.DOD.TOTL.GD.ZS",
  balance: "GC.NLD.TOTL.GD.ZS",
  current: "BN.CAB.XOKA.GD.ZS",
};
const economy = {};
for (const [key, id] of Object.entries(INDICATORS)) {
  const [, list] = await get(`https://api.worldbank.org/v2/country/all/indicator/${id}?format=json&mrnev=1&per_page=400`);
  for (const d of list) {
    if (d.value === null || !/^[A-Z]{2}$/.test(d.country.id)) continue;
    (economy[d.country.id] ??= {})[key] = { value: Number(d.value.toFixed(1)), year: Number(d.date) };
  }
}

mkdirSync(new URL("../public/news/", import.meta.url), { recursive: true });
writeFileSync(new URL("../public/news/markets.json", import.meta.url), JSON.stringify({ fetchedAt: new Date().toISOString(), quotes, yields, economy }));
console.log(`Wrote ${quotes.length} prices, ${Object.keys(yields).length} bond yields, economic figures for ${Object.keys(economy).length} countries`);
for (const q of quotes.slice(0, 3)) console.log(`  ${q.name}: ${q.price} (${q.change.toFixed(2)}%)`);
