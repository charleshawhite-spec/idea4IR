import type { Lean, Outlet, Story } from "../types";

export type Side = "left" | "centre" | "right" | "state" | "unrated";
export const SIDE_LABEL: Record<Side, string> = { left: "Left-leaning", centre: "Centre", right: "Right-leaning", state: "State-aligned", unrated: "Not rated" };

export function sideOf(lean: Lean): Side {
  if (lean === "Left" || lean === "Centre-left") return "left";
  if (lean === "Right" || lean === "Centre-right") return "right";
  if (lean === "State-aligned") return "state";
  if (lean === "Not rated") return "unrated";
  return "centre";
}

export type Blindspot = "left-only" | "right-only" | "state-only";
export const BLINDSPOT_LABEL: Record<Blindspot, string> = {
  "left-only": "Only left-leaning and centre outlets",
  "right-only": "Only right-leaning and centre outlets",
  "state-only": "Only state-aligned outlets",
};

/** A story is a blindspot when at least three outlets reported it and one side of the lean scale did not report it at all
 * while the other side did, at least twice. Lean labels are this project's estimates (see data/outlets.ts). */
export function blindspotOf(s: Story): Blindspot | null {
  const count = (side: Side) => s.outlets.filter((o) => sideOf(o.lean) === side).length;
  if (s.outlets.length >= 2 && count("state") === s.outlets.length) return "state-only";
  if (s.outlets.length < 3) return null;
  if (count("left") >= 2 && count("right") === 0) return "left-only";
  if (count("right") >= 2 && count("left") === 0) return "right-only";
  return null;
}

/** "3 private, 1 public media" style counts for a list of outlets. */
export function tally<K extends keyof Outlet>(outlets: Outlet[], key: K): string {
  const counts = new Map<string, number>();
  for (const o of outlets) counts.set(String(o[key]), (counts.get(String(o[key])) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n} ${k.toLowerCase()}`).join(", ");
}
