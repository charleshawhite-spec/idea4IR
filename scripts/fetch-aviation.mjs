// Writes public/news/aviation.json: the conflict-zone airspace warnings EASA (the EU Aviation Safety Agency) has in
// force, and yesterday's GPS interference seen by aircraft, from gpsjam.org.
// EASA: the Conflict Zone Information Bulletins (CZIBs) table and each active bulletin's page, plus the shorter
// Information Notes. gpsjam.org: one CSV (sent gzip-encoded, which fetch undoes) a day of H3 hexagons (resolution 4) with the number of aircraft
// reporting good and bad navigation accuracy, built from ADS-B Exchange and adsb.lol data.
import { readFileSync } from "node:fs";
import { geoContains } from "d3-geo";
import { cellToBoundary, cellToLatLng } from "h3-js";
import countries from "i18n-iso-countries";
import { feature } from "topojson-client";
import { countries as ours } from "./lib/feeds.mjs";
import { get, writeNews } from "./lib/http.mjs";

const EASA = "https://www.easa.europa.eu";

const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#0?39;|&rsquo;/g, "’").replace(/\s+/g, " ").trim();
const cells = (row) => [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]);
const isoDate = (dmy) => {
  const m = dmy.trim().match(/^(\d\d)\/(\d\d)\/(\d{4})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
};
/** The text after a heading on a bulletin page, up to the next heading in `next`. */
function section(page, heading, next) {
  const i = page.indexOf(heading);
  if (i < 0) throw new Error(`No "${heading}" on a bulletin page`);
  const rest = page.slice(i + heading.length);
  const ends = next.map((n) => rest.indexOf(n)).filter((j) => j > 0);
  return rest.slice(0, Math.min(...ends, rest.length)).trim();
}

async function bulletins() {
  const html = await (await get(`${EASA}/en/domains/air-operations/czibs`)).text();
  // The page has one table per status; only the first, "Active", is wanted.
  const tables = html.split("<table").slice(1);
  if (!/cz-status-Active/.test(tables[0]?.slice(0, 2000) ?? "")) throw new Error("The first CZIB table is no longer the active one");
  const rows = tables[0].split("<tr").slice(2);
  if (rows.length === 0) throw new Error("No active CZIB found");
  const out = [];
  for (const row of rows) {
    const [issued, revised, until, title] = cells(row);
    const path = row.match(/href="(\/en\/domains\/air-operations\/czibs\/[^"]+)"/)?.[1];
    const area = title?.match(/<div class="cz-title">([\s\S]*?)<\/div>/)?.[1];
    const number = title?.match(/<div class="czib_number">([\s\S]*?)<\/div>/)?.[1];
    if (!path || !area || !number) throw new Error(`Unexpected CZIB row: ${text(row).slice(0, 200)}`);
    // Each bulletin's page holds the affected airspace and EASA's recommendations.
    const main = (await (await get(EASA + path)).text()).split("<main")[1] ?? "";
    const page = text(main.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ""));
    const advice = section(page, "Recommendation(s)", ["Contact us"]).replace(/^Air operators should:\s*/, "");
    out.push({
      kind: "czib",
      title: text(area),
      number: text(number),
      issued: isoDate(text(issued)),
      revised: isoDate(text(revised)),
      until: isoDate(text(until)),
      airspace: section(page, "Affected Airspace", ["Affected Countries", "Applicability"]),
      advice,
      // "Not operate" or "not to fly" is EASA's strongest advice: stay out of (part of) the airspace.
      avoid: /\bnot (?:to )?(?:operate|fly)\b/i.test(advice),
      url: EASA + path,
    });
  }
  return out;
}

async function notes() {
  const url = `${EASA}/en/domains/air-operations/czibs/information`;
  const html = await (await get(url)).text();
  const table = html.split("<table")[1];
  if (!table) throw new Error("No Information Notes table");
  return table.split("<tr").slice(2).map((row) => {
    const [area, issued, until] = cells(row);
    const [title, airspace] = text(area ?? "").split(/Airspace affected:\s*/);
    if (!title || !airspace) throw new Error(`Unexpected Information Note row: ${text(row).slice(0, 200)}`);
    return {
      kind: "note",
      title: title.replace(/^Information Note on (?:the )?threat and risk situation in the /, "").replace(/[.\s]+$/, "").replace(/^a/, "A"),
      number: "",
      issued: isoDate(text(issued)),
      revised: null,
      until: isoDate(text(until)),
      airspace,
      advice: "Take the potential risk into account in risk assessments and routing decisions.",
      avoid: false,
      url,
    };
  });
}

// The country each hexagon's centre lies in, from Natural Earth 1:50m shapes; hexagons at sea, and in territories
// the site does not list, have none.
const listed = new Set(ours.map((c) => c.code));
const topo = JSON.parse(readFileSync(new URL("../node_modules/world-atlas/countries-50m.json", import.meta.url), "utf8"));
const shapes = feature(topo, topo.objects.countries).features
  .map((f) => ({ code: f.id ? countries.numericToAlpha2(f.id) : undefined, f }))
  .filter((s) => listed.has(s.code));

async function jamming() {
  // The manifest lists every day with data, oldest first; the last line is the newest full day (UTC).
  const manifest = (await (await get("https://gpsjam.org/data/manifest.csv")).text()).trim().split("\n");
  const date = manifest.at(-1).split(",")[0];
  if (!/^\d{4}-\d\d-\d\d$/.test(date)) throw new Error(`Unexpected gpsjam manifest line: ${manifest.at(-1)}`);
  const csv = (await (await get(`https://gpsjam.org/data/${date}-h3_4.csv`)).text()).trim().split("\n");
  if (csv[0] !== "hex,count_good_aircraft,count_bad_aircraft") throw new Error(`Unexpected gpsjam columns: ${csv[0]}`);
  const hexes = [];
  for (const line of csv.slice(1)) {
    const [hex, good, bad] = line.split(",");
    const total = +good + +bad;
    const share = +bad / total;
    // gpsjam.org's own bands: under 2% of aircraft is normal, 2-10% medium, over 10% high. Very few aircraft prove little.
    if (share < 0.02 || +bad < 3) continue;
    const [lat, lon] = cellToLatLng(hex);
    hexes.push({
      level: share > 0.1 ? "high" : "medium",
      share: Math.round(share * 100),
      aircraft: total,
      country: shapes.find((s) => geoContains(s.f, [lon, lat]))?.code ?? "",
      ring: cellToBoundary(hex).map(([la, lo]) => [+la.toFixed(2), +lo.toFixed(2)]),
    });
  }
  return { date, hexes };
}

const warnings = [...(await bulletins()), ...(await notes())];
const gps = await jamming();
writeNews("aviation.json", { warnings, gps });
console.log(`Wrote ${warnings.length} airspace warnings and ${gps.hexes.length} GPS interference hexagons for ${gps.date}`);
