// Writes public/news/elections.json: national elections in the next 12 months (and the last 30 days), from Wikidata.
// An election counts as national when its jurisdiction (P1001) is a country with an ISO code.
import { sparql, precisionOf, qid } from "./lib/wikidata.mjs";
import { countries } from "./lib/feeds.mjs";
import { writeNews } from "./lib/http.mjs";

const OURS = new Set(countries.map((c) => c.code));
const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

// Starting from the countries keeps the query small (a few dozen elections each) instead of scanning every dated
// item in Wikidata; the optimizer hint keeps that order.
const rows = await sparql(`
SELECT ?e ?label ?date ?precision ?iso ?article WHERE {
  hint:Query hint:optimizer "None" .
  ?c wdt:P297 ?iso .
  ?e wdt:P1001 ?c .
  ?e p:P585/psv:P585 [ wikibase:timeValue ?date; wikibase:timePrecision ?precision ] .
  FILTER(?date >= "${day(-30)}T00:00:00Z"^^xsd:dateTime && ?date <= "${day(366)}T00:00:00Z"^^xsd:dateTime)
  ?e wdt:P31/wdt:P279* wd:Q40231 .
  ?e rdfs:label ?label . FILTER(LANG(?label) = "en")
  OPTIONAL { ?article schema:about ?e ; schema:isPartOf <https://en.wikipedia.org/> }
}`);
const seen = new Set();
const elections = rows
  .filter((r) => OURS.has(r.iso) && !seen.has(r.e) && seen.add(r.e))
  .map((r) => ({ id: qid(r.e), name: r.label, date: r.date.slice(0, 10), precision: precisionOf(Number(r.precision)), country: r.iso, url: r.article ?? r.e }))
  .sort((a, b) => a.date.localeCompare(b.date));
if (elections.length === 0) throw new Error("Wikidata returned no national elections");
writeNews("elections.json", { elections });
console.log(`Wrote ${elections.length} national elections from Wikidata`);
