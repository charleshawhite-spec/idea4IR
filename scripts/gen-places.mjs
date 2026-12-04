// Generates src/data/places.json: towns and cities in the countries at war, so the war map can pin a headline to
// the place it names. Places come from GeoNames (CC BY 4.0) via the all-the-cities package. Names are stored
// without accents ("Khan Yunis", not "Khān Yūnis"); ALIASES adds the spellings the news uses where GeoNames differs.
import cities from "all-the-cities";
import { writeFileSync } from "node:fs";
import { plain, WAR_COUNTRIES } from "../src/lib/places.ts";

// Smallest population kept per country: every village near the front lines, only larger towns elsewhere.
const MIN_POP = { UA: 1000, PS: 1000, IL: 1000, LB: 1000, SY: 5000, RU: 20000, IR: 20000, IQ: 20000, YE: 10000, SD: 10000, SS: 10000, MM: 20000, CD: 20000, ML: 10000, BF: 10000, NE: 10000, SO: 10000, HT: 5000 };

// News spelling → GeoNames name (after accents are removed).
const ALIASES = {
  UA: { Kiev: "Kyiv", Odesa: "Odessa", Mykolaiv: "Mykolayiv", Sievierodonetsk: "Syevyerodonetsk", Zaporizhzhia: "Zaporizhia", Uzhhorod: "Uzhgorod", Kostiantynivka: "Kostyantynivka", Huliaipole: "Hulyaypole", Kupiansk: "Kupjansk", Avdiivka: "Avdiyivka", Kurakhove: "Kurakhovo" },
  PS: { "Khan Younis": "Khan Yunis", "Deir al Balah": "Dayr al Balah", "Beit Lahia": "Bayt Lahya", "Beit Hanoun": "Bayt Hanun", Jabalia: "Jabalya", Nuseirat: "An Nusayrat", Bureij: "Al Burayj", Jenin: "Janin", Qalqilya: "Qalqilyah", "Gaza City": "Gaza" },
  LB: { Nabatieh: "Nabatiye et Tahta", Byblos: "Jbail" },
  SY: { Hama: "Hamah", Raqqa: "Ar Raqqah", Daraa: "Dara", Tartus: "Tartouss", Hasakah: "Al Hasakah", Palmyra: "Tadmur", Kobani: "Ayn al Arab", Azaz: "Izaz", "Abu Kamal": "Albu Kamal" },
  IR: { Urmia: "Orumiyeh", Hamedan: "Hamadan" },
  YE: { Hodeidah: "Al Hudaydah", Taiz: "Taizz", Saada: "Sadah", Marib: "Marib" },
  SD: { "El Geneina": "Geneina", Gedaref: "Al Qadarif" },
};

// Place names that the news mostly uses for something else: a president's first name, a politician, a supermarket.
const NOT_PLACES = new Set(["Vladimir", "Lapid", "Carrefour"]);

const places = {};
for (const code of WAR_COUNTRIES) {
  const byName = new Map();
  for (const c of cities) {
    if (c.country !== code || c.population < MIN_POP[code]) continue;
    const name = plain(c.name);
    if (name.length < 4 || NOT_PLACES.has(name)) continue; // "Ain", "Til": too likely to be a word
    const [lon, lat] = c.loc.coordinates;
    const old = byName.get(name);
    if (!old || c.population > old.pop) byName.set(name, { pop: c.population, lat: +lat.toFixed(3), lon: +lon.toFixed(3) });
  }
  for (const [alias, name] of Object.entries(ALIASES[code] ?? {})) {
    const p = byName.get(plain(name));
    if (!p) throw new Error(`Alias ${alias}: no place named ${name} in ${code}`);
    byName.set(plain(alias), p);
  }
  places[code] = [...byName].map(([name, p]) => [name, p.lat, p.lon]);
}
// Russia has its own towns named Donetsk, Luhansk and so on; in the news those names mean the Ukrainian ones.
const ukrainian = new Set(places.UA.map(([name]) => name));
places.RU = places.RU.filter(([name]) => !ukrainian.has(name));
writeFileSync(new URL("../src/data/places.json", import.meta.url), JSON.stringify(places));
console.log(Object.entries(places).map(([c, l]) => `${c} ${l.length}`).join(", "));
