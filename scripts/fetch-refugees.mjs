// Writes public/news/refugees.json: people forced to flee, by country of origin and by country of asylum, from the
// UNHCR Refugee Data Finder API (api.unhcr.org, free, no key). UNHCR publishes end-of-year figures, about six months
// after the year ends, so the newest year in the API is used.
import iso from "i18n-iso-countries";
import { countries } from "./lib/feeds.mjs";
import { get, writeNews } from "./lib/http.mjs";

const OURS = new Set(countries.map((c) => c.code));
const year = new Date().getUTCFullYear();
const FIELDS = ["refugees", "asylum_seekers", "idps", "oip", "stateless"];

// side "coo": totals per country of origin; side "coa": totals per country of asylum.
async function totals(side) {
  const url = `https://api.unhcr.org/population/v1/population/?limit=1000&yearFrom=${year - 2}&yearTo=${year}&${side}_all=true`;
  const data = await (await get(url, { Accept: "application/json" })).json();
  if (data.maxPages > 1) throw new Error(`${url} has more than one page`);
  if (!data.items?.length || !FIELDS.every((f) => f in data.items[0]) || !(`${side}_iso` in data.items[0])) throw new Error(`${url} has unexpected fields`);
  const latest = Math.max(...data.items.map((r) => Number(r.year)));
  const rows = {};
  for (const r of data.items.filter((r) => Number(r.year) === latest)) {
    const code = iso.alpha3ToAlpha2(r[`${side}_iso`]);
    if (!code || !OURS.has(code)) continue; // "Unknown", stateless and territories outside the 195 countries
    // UNHCR writes "-" for none.
    rows[code] = Object.fromEntries(FIELDS.map((f) => [f, Number(r[f]) || 0]));
  }
  return { year: latest, rows };
}

const origin = await totals("coo");
const asylum = await totals("coa");
writeNews("refugees.json", { year: origin.year, origin: origin.rows, asylum: asylum.rows });
console.log(`Wrote UNHCR ${origin.year}: ${Object.keys(origin.rows).length} countries of origin, ${Object.keys(asylum.rows).length} of asylum`);
