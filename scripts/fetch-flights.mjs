// Writes public/news/flights.json: aircraft that adsb.fi marks as military, with their last position.
// adsb.fi open data: free for personal, non-commercial use, must be credited with a link. One request per run.
// Aircraft that switch their transponder off, as most combat aircraft over a front line do, are not in it.
import { get, writeNews } from "./lib/http.mjs";

const body = await (await get("https://opendata.adsb.fi/api/v2/mil")).json();
if (!Array.isArray(body.ac)) throw new Error(`adsb.fi answer has no aircraft list: ${JSON.stringify(body).slice(0, 300)}`);
const flights = body.ac.filter((a) => typeof a.lat === "number" && typeof a.lon === "number").map((a) => ({
  hex: a.hex,
  callsign: (a.flight ?? "").trim(),
  type: a.t ?? "",
  reg: a.r ?? "",
  lat: a.lat,
  lon: a.lon,
  alt: typeof a.alt_baro === "number" ? a.alt_baro : null, // feet; "ground" when landed
  track: typeof a.track === "number" ? a.track : null,
}));
writeNews("flights.json", { flights });
console.log(`Wrote ${flights.length} military aircraft`);
