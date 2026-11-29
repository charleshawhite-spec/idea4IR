// Generates src/data/worldmap.json: one SVG path per UN member or observer state, keyed by ISO code.
// Shapes come from Natural Earth via world-atlas: 1:110m to keep the file small, 1:50m for states too small
// for that scale, and a dot for Tuvalu. Drawn in the Equal Earth projection.
import { readFileSync, writeFileSync } from "node:fs";
import { geoEqualEarth, geoPath } from "d3-geo";
import countries from "i18n-iso-countries";
import { feature } from "topojson-client";
import { COUNTRIES } from "../src/data/countries.ts";

const WIDTH = 960;
const HEIGHT = 440;
const load = (scale) => {
  const topo = JSON.parse(readFileSync(new URL(`../node_modules/world-atlas/countries-${scale}.json`, import.meta.url), "utf8"));
  return feature(topo, topo.objects.countries).features.filter((f) => f.properties.name !== "Antarctica");
};
const shapes = load("110m");
const projection = geoEqualEarth().fitExtent([[0, 0], [WIDTH, HEIGHT]], { type: "FeatureCollection", features: shapes });
const path = geoPath(projection).digits(1);

const wanted = new Set(COUNTRIES.map((c) => c.code));
const paths = {};
let other = "";
for (const f of shapes) {
  const code = f.id ? countries.numericToAlpha2(f.id) : undefined;
  const d = path(f);
  if (!d) continue;
  if (code && wanted.has(code)) paths[code] = (paths[code] ?? "") + d;
  else other += d; // territories and disputed areas: drawn in grey, not clickable
}
for (const f of load("50m")) {
  const code = f.id ? countries.numericToAlpha2(f.id) : undefined;
  if (code && wanted.has(code) && !paths[code]) paths[code] = path(f);
}

// Too small for the 1:50m shapes: drawn as a dot at its capital.
const DOTS = { TV: [179.2, -8.5] };
for (const [code, lonlat] of Object.entries(DOTS)) {
  const [x, y] = projection(lonlat);
  paths[code] = `M${(x - 2).toFixed(1)},${y.toFixed(1)}a2,2 0 1,0 4,0a2,2 0 1,0 -4,0Z`;
}
const missing = [...wanted].filter((c) => !paths[c]);
if (missing.length) throw new Error(`No map shape for ${missing.join(" ")}`);
writeFileSync(new URL("../src/data/worldmap.json", import.meta.url), JSON.stringify({ width: WIDTH, height: HEIGHT, paths, other }));
console.log(`Wrote ${Object.keys(paths).length} country shapes`);
