// Writes public/news/unvotes.json: the most recent recorded votes of the UN General Assembly and Security
// Council, with each country's vote, from the UN Digital Library "Voting Data" collection (MARC XML).
// Resolutions adopted without a vote have no country-by-country record and are left out.
import { mkdirSync, writeFileSync } from "node:fs";
import countries from "i18n-iso-countries";

const PAGES = 3; // 100 records each, newest first
const url = (start) => `https://digitallibrary.un.org/search?cc=Voting%20Data&ln=en&rg=100&jrec=${start}&of=xm&sf=latest%20first&so=d`;

const decode = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const fields = (rec, tag) => [...rec.matchAll(new RegExp(`<datafield tag="${tag}"[^>]*>(.*?)</datafield>`, "gs"))].map((m) => Object.fromEntries([...m[1].matchAll(/<subfield code="(.)">(.*?)<\/subfield>/gs)].map((s) => [s[1], decode(s[2])])));
const first = (rec, tag) => fields(rec, tag)[0] ?? {};

const votes = [];
for (let p = 0; p < PAGES; p++) {
  const res = await fetch(url(p * 100 + 1), { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`${url(p * 100 + 1)} returned ${res.status}`);
  const records = (await res.text()).split("<record>").slice(1);
  if (records.length === 0) throw new Error(`${url(p * 100 + 1)} returned no records`);
  for (const rec of records) {
    const cast = fields(rec, "967");
    if (cast.length === 0) continue;
    const t = first(rec, "245");
    // Security Council titles read "Security Council resolution 2838 (2026) [on extension of …]"; General Assembly titles are the subject itself.
    const bracket = t.a.match(/\[(.*)\]/)?.[1];
    const title = bracket ? bracket.charAt(0).toUpperCase() + bracket.slice(1) : t.a.replace(/\s*:$/, "");
    const tally = first(rec, "996");
    const byCountry = {};
    for (const c of cast) {
      const iso2 = countries.alpha3ToAlpha2(c.c);
      if (!iso2) throw new Error(`Unknown country code ${c.c} (${c.e}) in record ${rec.match(/tag="001">(\d+)/)[1]}`);
      byCountry[iso2] = c.d || "X"; // Y yes, N no, A abstain, X did not vote
    }
    const id = rec.match(/<controlfield tag="001">(\d+)<\/controlfield>/)[1];
    votes.push({
      id,
      symbol: first(rec, "791").a,
      body: first(rec, "981").a,
      date: first(rec, "992").a,
      title,
      agenda: fields(rec, "991").find((f) => f.c)?.c ?? null,
      yes: Number(tally.b), no: Number(tally.c), abstain: Number(tally.d), absent: Number(tally.e),
      meeting: first(rec, "952").a ?? null,
      votes: byCountry,
      url: `https://digitallibrary.un.org/record/${id}`,
    });
  }
}
votes.sort((a, b) => b.date.localeCompare(a.date));
mkdirSync(new URL("../public/news/", import.meta.url), { recursive: true });
writeFileSync(new URL("../public/news/unvotes.json", import.meta.url), JSON.stringify({ fetchedAt: new Date().toISOString(), votes }));
const count = (body) => votes.filter((v) => v.body === body).length;
console.log(`Wrote ${votes.length} recorded votes (${count("General Assembly")} General Assembly, ${count("Security Council")} Security Council), ${votes.at(-1).date} to ${votes[0].date}`);
for (const v of votes.slice(0, 4)) console.log(`  ${v.date} ${v.symbol} ${v.yes}-${v.no}-${v.abstain} ${v.title.slice(0, 120)} | ${v.agenda}`);
for (const v of votes.filter((v) => v.body === "General Assembly").slice(0, 3)) console.log(`  GA ${v.date} ${v.symbol} ${v.title.slice(0, 160)} | ${v.agenda}`);
