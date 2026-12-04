// Writes public/news/summits.json: summits (G7, G20, ASEAN, AU, NATO and others) from two weeks ago to a year ahead,
// from Wikidata. Wikidata's search finds the newest items called "summit" that carry a date or name this year or
// the next; their dates, host country and English Wikipedia article are then read.
import { countries } from "./lib/feeds.mjs";
import { get, writeNews } from "./lib/http.mjs";
import { precisionOf } from "./lib/wikidata.mjs";

const API = "https://www.wikidata.org/w/api.php?format=json&";
const OURS = new Set(countries.map((c) => c.code));
const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
const json = async (params) => (await get(API + params)).json();

async function search(query) {
  const data = await json(`action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=500&srsort=create_timestamp_desc`);
  return data.query.search.map((s) => s.title);
}
async function entities(ids) {
  const out = {};
  for (let i = 0; i < ids.length; i += 50) Object.assign(out, (await json(`action=wbgetentities&ids=${ids.slice(i, i + 50).join("|")}&props=labels|claims|sitelinks/urls&languages=en&sitefilter=enwiki`)).entities);
  return out;
}
const claim = (e, p) => e.claims?.[p]?.[0]?.mainsnak?.datavalue?.value;

const year = new Date().getUTCFullYear();
const queries = ["summit haswbstatement:P580", "summit haswbstatement:P585", `summit ${year}`, `summit ${year + 1}`];
const ids = [...new Set((await Promise.all(queries.map(search))).flat())];
const found = Object.values(await entities(ids)).flatMap((e) => {
  const label = e.labels?.en?.value;
  const time = claim(e, "P580") ?? claim(e, "P585");
  if (!label || !/summit/i.test(label) || !time) return [];
  const date = time.time.slice(1, 11);
  if (date < day(-14) || date > day(366)) return [];
  const end = claim(e, "P582")?.time.slice(1, 11) ?? null;
  return [{ id: e.id, name: label, date, end: end && end !== date ? end : null, precision: precisionOf(time.precision), countryId: claim(e, "P17")?.id ?? null, url: e.sitelinks?.enwiki?.url ?? `https://www.wikidata.org/wiki/${e.id}` }];
});
const hosts = await entities([...new Set(found.map((s) => s.countryId).filter(Boolean))]);
const summits = found
  .map(({ countryId, ...s }) => {
    const code = countryId ? claim(hosts[countryId], "P297") : undefined;
    return { ...s, country: code && OURS.has(code) ? code : null };
  })
  .sort((a, b) => a.date.localeCompare(b.date));
if (summits.length === 0) throw new Error(`None of the ${ids.length} Wikidata summit items falls in the coming year`);
writeNews("summits.json", { summits });
console.log(`Wrote ${summits.length} summits (from ${ids.length} Wikidata items)`);
for (const s of summits) console.log(`  ${s.date} ${s.name}`);
