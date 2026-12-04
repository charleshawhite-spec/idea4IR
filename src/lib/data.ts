import { useEffect, useState } from "react";
import type { Precision } from "../types";

export type FileState<T> = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; file: T };

const requests = new Map<string, Promise<unknown>>();

/** Loads a file the hourly run writes to news/, once per page load. */
export function useNewsFile<T>(name: string): FileState<T> {
  const [state, setState] = useState<FileState<T>>({ status: "loading" });
  useEffect(() => {
    if (!requests.has(name)) {
      requests.set(name, fetch(`news/${name}`, { cache: "no-cache" }).then((r) => {
        if (!r.ok) throw new Error(`news/${name} returned ${r.status}`);
        return r.json();
      }));
    }
    requests.get(name)!.then((file) => setState({ status: "ready", file: file as T }), (e: Error) => setState({ status: "error", message: e.message }));
  }, [name]);
  return state;
}

/** A date shown only as exactly as the source knows it: "14 Dec 2026", "December 2026" or "2026". */
export function fuzzyDate(date: string, precision: Precision): string {
  const d = new Date(`${date}T12:00:00Z`);
  const lang = document.documentElement.lang;
  if (precision === "year") return String(d.getUTCFullYear());
  if (precision === "month") return d.toLocaleDateString(lang, { month: "long", year: "numeric" });
  return d.toLocaleDateString(lang, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

export const shortDate = (date: string) => new Date(`${date.slice(0, 10)}T12:00:00Z`).toLocaleDateString(document.documentElement.lang, { day: "numeric", month: "short", year: "numeric" });
export const fmtCount = (n: number) => n.toLocaleString(document.documentElement.lang);

/** The country page opens on the country chosen last, here or from another page. */
const COUNTRY_KEY = "ewb.country";
export const lastCountry = () => localStorage.getItem(COUNTRY_KEY) ?? "";
export const rememberCountry = (code: string) => localStorage.setItem(COUNTRY_KEY, code);
