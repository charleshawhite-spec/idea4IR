// Writes public/news/conflict.json: armed-conflict events from the UCDP Candidate Events Dataset (Uppsala Conflict
// Data Program, CC BY 4.0). UCDP publishes one file per month, about a month after it ends, at
// ucdp.uu.se/downloads; the API needs a token, the downloads do not. The three newest monthly files are read.
import { countries } from "./lib/feeds.mjs";
import { get, writeNews } from "./lib/http.mjs";

const MONTHS = 3;
const LOOKBACK = 8;
const PER_COUNTRY = 15;
const DIR = "https://ucdp.uu.se/downloads/candidateged/";
const TYPE = { 1: "State-based", 2: "Non-state", 3: "One-sided" };
// UCDP's country names that differ from ours, after the historical name in brackets is removed.
const UCDP_NAMES = {
  "DR Congo": "CD", Congo: "CG", "Ivory Coast": "CI", Turkey: "TR", "United States of America": "US", "Bosnia-Herzegovina": "BA",
  "Kingdom of eSwatini": "SZ", "Czech Republic": "CZ", "Macedonia, FYR": "MK", "North Macedonia": "MK", Palestine: "PS",
  "Cape Verde": "CV", "East Timor": "TL", Burma: "MM",
};
const BY_NAME = new Map(countries.map((c) => [c.name.toLowerCase(), c.code]));
function iso(name) {
  const bare = name.replace(/\s*\(.*\)\s*$/, "").trim();
  const code = UCDP_NAMES[bare] ?? BY_NAME.get(bare.toLowerCase());
  if (!code) throw new Error(`Unknown UCDP country name: ${name}`);
  return code;
}

// RFC 4180 CSV: quoted fields may hold commas, quotes ("") and line breaks.
function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n") { row.push(field.replace(/\r$/, "")); rows.push(row); row = []; field = ""; }
    else field += ch;
  }
  if (field || row.length) rows.push([...row, field]);
  const [head, ...body] = rows;
  return body.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, i) => [h.replace(/^﻿/, ""), r[i]])));
}

// Monthly files are named GEDEvent_v<yy>_0_<month>.csv. A month not yet released returns 404.
const files = [];
const now = new Date();
for (let back = 0; back < LOOKBACK && files.length < MONTHS; back++) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back, 1));
  const name = `GEDEvent_v${String(d.getUTCFullYear()).slice(2)}_0_${d.getUTCMonth() + 1}.csv`;
  const res = await fetch(DIR + name, { signal: AbortSignal.timeout(60000) });
  if (res.status === 404) continue;
  if (!res.ok) throw new Error(`${DIR + name} returned ${res.status}`);
  files.push({ name, version: `${String(d.getUTCFullYear()).slice(2)}.0.${d.getUTCMonth() + 1}`, rows: parseCsv(await res.text()) });
}
if (files.length === 0) throw new Error(`No UCDP candidate file found in the last ${LOOKBACK} months`);

const events = files.flatMap((f) => f.rows).map((r) => ({
  id: r.id,
  date: r.date_start.slice(0, 10),
  country: iso(r.country),
  type: TYPE[r.type_of_violence],
  sides: `${r.side_a} – ${r.side_b}`,
  place: r.where_coordinates,
  lat: Number(r.latitude),
  lon: Number(r.longitude),
  deaths: Number(r.best),
  civilians: Number(r.deaths_civilians),
})).sort((a, b) => b.date.localeCompare(a.date));
if (events.some((e) => !e.date || !e.type || Number.isNaN(e.deaths) || Number.isNaN(e.lat) || Number.isNaN(e.lon))) throw new Error("UCDP file has unexpected columns");

const byCountry = {};
for (const e of events) {
  byCountry[e.country] ??= { events: 0, deaths: 0, civilians: 0 };
  byCountry[e.country].events++;
  byCountry[e.country].deaths += e.deaths;
  byCountry[e.country].civilians += e.civilians;
}
writeNews("conflict.json", {
  versions: files.map((f) => f.version),
  from: events.at(-1).date,
  to: events[0].date,
  byCountry,
  // The deadliest events of each country, to keep the file small.
  events: Object.keys(byCountry).flatMap((c) => events.filter((e) => e.country === c).sort((a, b) => b.deaths - a.deaths).slice(0, PER_COUNTRY)),
});
console.log(`Wrote ${events.length} UCDP events from ${files.map((f) => f.name).join(", ")} in ${Object.keys(byCountry).length} countries`);
