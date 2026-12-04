// Writes public/news/frontline.json: the area of Ukraine under Russian occupation, as mapped by DeepStateMap.
// The cyterat/deepstate-map-data project (GPL-3.0) saves DeepState's map as GeoJSON every day at about 03:00 UTC,
// one file per day named by date. The newest file of the last week is used.
import { writeNews } from "./lib/http.mjs";

const DIR = "https://raw.githubusercontent.com/cyterat/deepstate-map-data/main/data/";
const LOOKBACK = 7;

for (let back = 0; back < LOOKBACK; back++) {
  const day = new Date(Date.now() - back * 86400000).toISOString().slice(0, 10);
  const url = `${DIR}deepstatemap_data_${day.replaceAll("-", "")}.geojson`;
  const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (res.status === 404) continue;
  if (!res.ok) throw new Error(`${url} returned ${res.status}`);
  const geo = await res.json();
  if (geo.features?.[0]?.geometry?.type !== "MultiPolygon") throw new Error(`${url} has no occupied-area shape`);
  writeNews("frontline.json", { ukraine: { date: day, area: geo.features[0].geometry } });
  console.log(`Wrote the occupied area of Ukraine from DeepStateMap, ${day}`);
  process.exit(0);
}
throw new Error(`No DeepStateMap file in the last ${LOOKBACK} days`);
