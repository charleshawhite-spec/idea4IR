import FEEDS from "../data/feeds.json";
import { OUTLETS } from "../data/outlets";
import type { Outlet } from "../types";
import { country } from "./countries";

export interface Recommendation {
  outlet: Outlet;
  why: string; // e.g. "Covers Kenya, Uganda"
}

/** Outlets for the watchlist: country outlets first, then regional, then global. */
export function recommendFor(watch: string[]): Recommendation[] {
  const regions = new Set(watch.map((code) => country(code).region));
  const local: Recommendation[] = [];
  const regional: Recommendation[] = [];
  const global: Recommendation[] = [];
  for (const outlet of OUTLETS) {
    if (outlet.covers === "global") global.push({ outlet, why: "Global" });
    else if (typeof outlet.covers === "string") {
      if (regions.has(outlet.covers as never)) regional.push({ outlet, why: outlet.covers });
    } else {
      const hits = outlet.covers.filter((code) => watch.includes(code));
      if (hits.length) local.push({ outlet, why: hits.map((code) => country(code).name).join(", ") });
    }
  }
  return [...local, ...regional, ...global];
}

export function outlet(id: string): Outlet {
  const o = OUTLETS.find((x) => x.id === id);
  if (!o) throw new Error(`Unknown outlet: ${id}`);
  return o;
}

/** Outlets whose feeds the brief reads every few minutes. */
export const READ_HOURLY = new Set(FEEDS.map((f) => f.outlet));
for (const id of READ_HOURLY) outlet(id); // fail at load if a feed names an unknown outlet
