// Writes public/news/fires.json: fires and heat spots seen by satellite in the last 24 hours, from NASA FIRMS
// (VIIRS 375 m, Suomi NPP, NOAA-20 and NOAA-21). FIRMS publishes the global last-24-hours files openly, no key needed.
// Kept only around the front lines, where a hotspot is often a strike, shelling or a burning depot; elsewhere
// (Sudan, the Sahel, Myanmar) farm and bush burning would drown out the signal.
import { get, writeNews } from "./lib/http.mjs";

const FILES = [
  "https://firms.modaps.eosdis.nasa.gov/data/active_fire/suomi-npp-viirs-c2/csv/SUOMI_VIIRS_C2_Global_24h.csv",
  "https://firms.modaps.eosdis.nasa.gov/data/active_fire/noaa-20-viirs-c2/csv/J1_VIIRS_C2_Global_24h.csv",
  "https://firms.modaps.eosdis.nasa.gov/data/active_fire/noaa-21-viirs-c2/csv/J2_VIIRS_C2_Global_24h.csv",
];
// [south, west, north, east]: Ukraine and the Russian border regions; Israel, Gaza and the West Bank; Lebanon and Syria.
const AREAS = [[44, 22, 53, 41], [29.4, 33.9, 33.4, 35.9], [32.3, 35, 37.4, 42.4]];
const inside = (lat, lon) => AREAS.some(([s, w, n, e]) => lat >= s && lat <= n && lon >= w && lon <= e);

const fires = [];
for (const url of FILES) {
  const [head, ...rows] = (await (await get(url)).text()).trim().split("\n");
  const col = Object.fromEntries(head.split(",").map((h, i) => [h.trim(), i]));
  for (const name of ["latitude", "longitude", "acq_date", "acq_time", "confidence", "frp", "satellite"]) {
    if (col[name] === undefined) throw new Error(`${url} has no ${name} column (columns: ${head})`);
  }
  for (const row of rows) {
    const f = row.split(",");
    const lat = Number(f[col.latitude]), lon = Number(f[col.longitude]);
    if (!inside(lat, lon) || f[col.confidence] === "l") continue; // "l" = low confidence
    const t = f[col.acq_time].padStart(4, "0");
    fires.push({ lat, lon, at: `${f[col.acq_date]}T${t.slice(0, 2)}:${t.slice(2)}:00Z`, frp: Number(f[col.frp]) });
  }
}
writeNews("fires.json", { fires });
console.log(`Wrote ${fires.length} fire detections near the front lines`);
