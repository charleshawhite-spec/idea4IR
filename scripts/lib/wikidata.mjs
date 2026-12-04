// Wikidata's public SPARQL endpoint (free, no key; it asks for a descriptive User-Agent).
import { get } from "./http.mjs";

export async function sparql(query) {
  const res = await get(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`, { Accept: "application/sparql-results+json" });
  return (await res.json()).results.bindings.map((b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.value])));
}

/** Wikidata time precision: 11 day, 10 month, 9 year. */
export const precisionOf = (p) => ({ 11: "day", 10: "month", 9: "year" })[p] ?? "year";
export const qid = (uri) => uri.split("/").pop();
