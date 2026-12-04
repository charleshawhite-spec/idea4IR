// Writes public/news/summits.json: summits of the G7, G20, ASEAN, the AU, NATO and other intergovernmental bodies
// from two weeks ago to a year ahead, from Wikidata. For each body, Wikidata's search returns the newest items
// that carry a date; those in the window with an English Wikipedia article are kept (that leaves out business
// conferences that call themselves summits).
import { countries } from "./lib/feeds.mjs";
import { writeNews } from "./lib/http.mjs";
import { claim, dateOf, entities, isoCodes, search } from "./lib/wikidata.mjs";

const OURS = new Set(countries.map((c) => c.code));
const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
const BODIES = ["G7 summit", "G20 summit", "ASEAN Summit", "East Asia Summit", "African Union summit", "NATO summit", "BRICS summit", "SCO summit", "APEC", "European Council", "CHOGM", "Arab League summit", "GCC summit", "OIC summit", "Summit of the Americas", "CELAC summit", "Ibero-American Summit", "Non-Aligned Movement summit", "United Nations Climate Change Conference", "Pacific Islands Forum"];

const hits = [];
for (const b of BODIES) for (const p of ["P580", "P585"]) hits.push(...(await search(`${b} haswbstatement:${p}`, { limit: 10, newest: true })));
const ids = [...new Set(hits)];
const found = Object.values(await entities(ids)).flatMap((e) => {
  const label = e.labels?.en?.value;
  const time = claim(e, "P580") ?? claim(e, "P585");
  if (!label || !time || !e.sitelinks?.enwiki) return [];
  const { date, precision } = dateOf(time);
  if (date < day(-14) || date > day(366)) return [];
  const end = claim(e, "P582") ? dateOf(claim(e, "P582")).date : null;
  return [{ id: e.id, name: label, date, end: end && end !== date ? end : null, precision, countryId: claim(e, "P17")?.id ?? null, url: e.sitelinks.enwiki.url }];
});
const iso = await isoCodes(found.flatMap((s) => (s.countryId ? [s.countryId] : [])));
const summits = found
  .map(({ countryId, ...s }) => ({ ...s, country: countryId && OURS.has(iso[countryId]) ? iso[countryId] : null }))
  .sort((a, b) => a.date.localeCompare(b.date));
if (summits.length === 0) throw new Error(`None of the ${ids.length} Wikidata summit items falls in the coming year`);
writeNews("summits.json", { summits });
console.log(`Wrote ${summits.length} summits (from ${ids.length} Wikidata items)`);
for (const s of summits) console.log(`  ${s.date} ${s.name}`);
