// Wikidata's public API (free, no key; it asks for a descriptive User-Agent and one request at a time).
// Its SPARQL service times out on queries over all dated items, so the scripts search and then read the items.
import { get } from "./http.mjs";

const API = "https://www.wikidata.org/w/api.php?format=json&";
const json = async (params) => (await get(API + params)).json();

/** Item ids matching a CirrusSearch query, e.g. "G7 summit haswbstatement:P580". */
export async function search(query, { limit = 50, newest = false } = {}) {
  const data = await json(`action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=${limit}${newest ? "&srsort=create_timestamp_desc" : ""}`);
  if (!data.query) throw new Error(`Wikidata search for "${query}" failed: ${JSON.stringify(data.error ?? data)}`);
  return data.query.search.map((s) => s.title);
}

/** Items by id, with English labels, claims and the English Wikipedia link. */
export async function entities(ids) {
  const out = {};
  for (let i = 0; i < ids.length; i += 50) Object.assign(out, (await json(`action=wbgetentities&ids=${ids.slice(i, i + 50).join("|")}&props=labels|claims|sitelinks/urls&languages=en&sitefilter=enwiki`)).entities);
  return out;
}

export const claim = (e, p) => e.claims?.[p]?.[0]?.mainsnak?.datavalue?.value;

/** A Wikidata time as YYYY-MM-DD with its precision. A date known only to the month or year has 00 in its place. */
export function dateOf(time) {
  const [y, m, d] = time.time.slice(1, 11).split("-");
  return { date: `${y}-${m === "00" ? "01" : m}-${d === "00" ? "01" : d}`, precision: ({ 11: "day", 10: "month", 9: "year" })[time.precision] ?? "year" };
}

/** ISO codes of the countries among the given item ids (items with an ISO 3166-1 code, P297). */
export async function isoCodes(ids) {
  const items = await entities([...new Set(ids)]);
  return Object.fromEntries(Object.values(items).flatMap((e) => (claim(e, "P297") ? [[e.id, claim(e, "P297")]] : [])));
}
