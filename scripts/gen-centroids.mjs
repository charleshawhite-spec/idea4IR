// Generates src/data/centroids.json: one point per country, at the middle of its largest landmass (so France's
// point is in France, not in the sea between it and its overseas regions). Used to pin country-wide signals,
// such as internet outages, on the war map. Shapes from Natural Earth 1:50m via world-atlas.
import { readFileSync, writeFileSync } from "node:fs";
import { geoArea, geoCentroid } from "d3-geo";
import countries from "i18n-iso-countries";
import { feature } from "topojson-client";
import { COUNTRIES } from "../src/data/countries.ts";

const topo = JSON.parse(readFileSync(new URL("../node_modules/world-atlas/countries-50m.json", import.meta.url), "utf8"));
const wanted = new Set(COUNTRIES.map((c) => c.code));
const out = {};
for (const f of feature(topo, topo.objects.countries).features) {
  const code = f.id ? countries.numericToAlpha2(f.id) : undefined;
  if (!code || !wanted.has(code)) continue;
  const parts = f.geometry.type === "MultiPolygon" ? f.geometry.coordinates.map((c) => ({ type: "Polygon", coordinates: c })) : [f.geometry];
  const largest = parts.reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a));
  const [lon, lat] = geoCentroid(largest);
  out[code] = [+lat.toFixed(2), +lon.toFixed(2)];
}
const missing = [...wanted].filter((c) => !out[c]);
if (missing.length) console.log(`No 1:50m shape (too small to pin) for ${missing.join(" ")}`);
writeFileSync(new URL("../src/data/centroids.json", import.meta.url), JSON.stringify(out));
console.log(`Wrote ${Object.keys(out).length} country points`);
