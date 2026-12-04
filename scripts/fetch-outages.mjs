// Writes public/news/outages.json: countries where IODA (Internet Outage Detection and Analysis, Georgia Tech)
// saw internet outage signals in the last 24 hours. The API is open, no key needed.
import { countries } from "./lib/feeds.mjs";
import { get, writeNews } from "./lib/http.mjs";

const until = Math.floor(Date.now() / 1000);
const url = `https://api.ioda.inetintel.cc.gatech.edu/v2/outages/summary?from=${until - 86400}&until=${until}&entityType=country`;
const body = await (await get(url)).json();
if (!Array.isArray(body.data)) throw new Error(`IODA summary has no data list: ${JSON.stringify(body).slice(0, 300)}`);
const ours = new Set(countries.map((c) => c.code));
const outages = body.data.map((d) => {
  if (typeof d.entity?.code !== "string" || typeof d.scores?.overall !== "number") throw new Error(`Unexpected IODA entry: ${JSON.stringify(d).slice(0, 300)}`);
  return { country: d.entity.code.toUpperCase(), score: Math.round(d.scores.overall), events: d.event_cnt ?? 0 };
}).filter((o) => ours.has(o.country)) // territories (Puerto Rico, Hong Kong) are not on the map
  .sort((a, b) => b.score - a.score);
writeNews("outages.json", { outages });
console.log(`Wrote internet outage signals for ${outages.length} countries`);
