// Fetches real headlines for every country from the GDELT DOC 2.0 API (free, no key) and writes
// public/news/<ISO>.json plus public/news/meta.json. Runs in the GitHub Pages workflow before the build.
// Each article keeps the outlet's own preview image (GDELT's "socialimage"), its domain and its link.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const OUT = new URL("../public/news/", import.meta.url);
const API = "https://api.gdeltproject.org/api/v2/doc/doc";
const PER_QUERY = 10; // countries per request
const PER_COUNTRY = 12; // articles kept per country
const PAUSE_MS = 6000; // GDELT asks for at most one request every 5 seconds

// Extra spellings that appear in English headlines.
const ALIASES = {
  TR: ["Turkey"], CI: ["Ivory Coast"], CZ: ["Czech Republic"], CD: ["Congo"], CG: ["Congo-Brazzaville"],
  GB: ["Britain", "UK"], US: ["U.S."], MM: ["Burma"], VA: ["Vatican"], PS: ["Palestine", "Gaza", "West Bank"],
  CV: ["Cape Verde"], TL: ["East Timor"], SZ: ["Swaziland"], MK: ["Macedonia"], FM: ["Micronesia"],
};

const countries = readFileSync(new URL("../src/data/countries.ts", import.meta.url), "utf8")
  .split("\n").filter((l) => l.trim().startsWith("{")).map((l) => JSON.parse(l.trim().replace(/,$/, "")));
if (countries.length !== 195) throw new Error(`Expected 195 countries, read ${countries.length}`);

const termsOf = (c) => [c.name, ...(ALIASES[c.code] ?? [])];
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const matcherOf = (c) => new RegExp(`(^|[^\\p{L}])(${termsOf(c).map(escape).join("|")})([^\\p{L}]|$)`, "iu");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function query(group) {
  const q = `(${group.flatMap(termsOf).map((t) => `"${t}"`).join(" OR ")}) sourcelang:english`;
  const url = `${API}?query=${encodeURIComponent(q)}&mode=artlist&format=json&maxrecords=250&timespan=24h&sort=hybridrel`;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url);
    const text = await res.text();
    if (res.ok && text.trimStart().startsWith("{")) return JSON.parse(text).articles ?? [];
    if (attempt === 3) throw new Error(`GDELT failed (${res.status}): ${text.slice(0, 200)}`);
    console.warn(`GDELT said "${text.slice(0, 80)}", waiting before retry ${attempt}`);
    await sleep(PAUSE_MS * 2);
  }
}

const byCountry = Object.fromEntries(countries.map((c) => [c.code, []]));
for (let i = 0; i < countries.length; i += PER_QUERY) {
  const group = countries.slice(i, i + PER_QUERY);
  const articles = await query(group);
  for (const c of group) {
    const re = matcherOf(c);
    const seen = new Set(byCountry[c.code].map((a) => a.title));
    for (const a of articles) {
      if (byCountry[c.code].length >= PER_COUNTRY || !re.test(a.title) || seen.has(a.title)) continue;
      seen.add(a.title);
      byCountry[c.code].push({ title: a.title, url: a.url, domain: a.domain, image: a.socialimage || null, seen: a.seendate, sourceCountry: a.sourcecountry });
    }
  }
  console.log(`${group.map((c) => c.code).join(" ")}: ${articles.length} articles`);
  await sleep(PAUSE_MS);
}

mkdirSync(OUT, { recursive: true });
for (const [code, list] of Object.entries(byCountry)) writeFileSync(new URL(`${code}.json`, OUT), JSON.stringify(list));
const total = Object.values(byCountry).reduce((n, l) => n + l.length, 0);
writeFileSync(new URL("meta.json", OUT), JSON.stringify({ fetchedAt: new Date().toISOString(), source: "GDELT DOC 2.0 API", total }));
console.log(`Wrote ${total} headlines for ${countries.length} countries`);
