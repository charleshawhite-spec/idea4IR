import PLACES from "../data/places.json";
import { plain } from "./places";

export interface Place {
  key: string; // coordinates, so "Kiev" and "Kyiv" are one place
  name: string;
  country: string;
  lat: number;
  lon: number;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// One regular expression per country, longest names first so "Khan Yunis" wins over a shorter name inside it.
const MATCHERS = Object.entries(PLACES as unknown as Record<string, [string, number, number][]>).map(([country, list]) => ({
  country,
  coords: new Map(list.map(([name, lat, lon]) => [name, [lat, lon] as const])),
  re: new RegExp(`\\b(${list.map(([name]) => name).sort((a, b) => b.length - a.length).map(escape).join("|")})\\b`),
}));
const BY_COUNTRY = new Map(MATCHERS.map((m) => [m.country, m]));

/** The first town or city the text names, among the countries the article is about. Null when it names none. */
export function locate(text: string, countries: string[]): Place | null {
  const t = plain(text);
  let best: { at: number; place: Place } | null = null;
  for (const code of countries) {
    const m = BY_COUNTRY.get(code);
    if (!m) continue;
    const hit = m.re.exec(t);
    if (!hit || (best && best.at <= hit.index)) continue;
    const [lat, lon] = m.coords.get(hit[1]!)!;
    best = { at: hit.index, place: { key: `${lat},${lon}`, name: hit[1]!, country: code, lat, lon } };
  }
  return best?.place ?? null;
}
