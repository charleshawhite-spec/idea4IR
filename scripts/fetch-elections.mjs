// Writes public/news/elections.json: national elections from 30 days ago to a year ahead, from Wikidata.
// Wikidata's search finds this year's and next year's election items that have a date (P585) and a jurisdiction
// (P1001); an election counts as national when its jurisdiction is a country with an ISO code.
import { countries } from "./lib/feeds.mjs";
import { writeNews } from "./lib/http.mjs";
import { claim, dateOf, entities, isoCodes, search } from "./lib/wikidata.mjs";

const OURS = new Set(countries.map((c) => c.code));
const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
const year = new Date().getUTCFullYear();
const KINDS = ["general election", "presidential election", "parliamentary election", "legislative election", "referendum"];

const hits = [];
for (const y of [year, year + 1]) for (const k of KINDS) hits.push(...(await search(`${y} ${k} haswbstatement:P585 haswbstatement:P1001`, { limit: 500 })));
const items = Object.values(await entities([...new Set(hits)]));
const dated = items.flatMap((e) => {
  const label = e.labels?.en?.value;
  const time = claim(e, "P585");
  const where = claim(e, "P1001")?.id;
  if (!label || !time || !where) return [];
  const { date, precision } = dateOf(time);
  return date >= day(-30) && date <= day(366) ? [{ e, label, date, precision, where }] : [];
});
const iso = await isoCodes(dated.map((d) => d.where));
const elections = dated
  .filter((d) => OURS.has(iso[d.where]))
  .map((d) => ({ id: d.e.id, name: d.label, date: d.date, precision: d.precision, country: iso[d.where], url: d.e.sitelinks?.enwiki?.url ?? `https://www.wikidata.org/wiki/${d.e.id}` }))
  .sort((a, b) => a.date.localeCompare(b.date));
if (elections.length === 0) throw new Error(`None of the ${items.length} Wikidata election items is a national election in the window`);
writeNews("elections.json", { elections });
console.log(`Wrote ${elections.length} national elections (from ${items.length} Wikidata items)`);
