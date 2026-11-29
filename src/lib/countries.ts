import { COUNTRIES } from "../data/countries";
import type { Country } from "../types";

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]));

export function country(code: string): Country {
  const c = BY_CODE.get(code);
  if (!c) throw new Error(`Unknown country code: ${code}`);
  return c;
}

export function subregionOf(code: string): string[] {
  const sub = country(code).subregion;
  return COUNTRIES.filter((c) => c.subregion === sub && c.code !== code).map((c) => c.code);
}
