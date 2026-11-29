import { useEffect, useState } from "react";
import type { NewsItem, NewsMeta } from "../types";

export type NewsState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; meta: NewsMeta; byCountry: Record<string, NewsItem[]> };

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path} returned ${res.status}`);
  return (await res.json()) as T;
}

/** Loads the headline files the deploy workflow wrote into news/. */
export function useNews(codes: string[]): NewsState {
  const [state, setState] = useState<NewsState>({ status: "loading" });
  const key = codes.join(",");
  useEffect(() => {
    let live = true;
    Promise.all([getJson<NewsMeta>("news/meta.json"), ...codes.map((c) => getJson<NewsItem[]>(`news/${c}.json`))])
      .then(([meta, ...lists]) => {
        if (live) setState({ status: "ready", meta: meta as NewsMeta, byCountry: Object.fromEntries(codes.map((c, i) => [c, lists[i] as NewsItem[]])) });
      })
      .catch((e: Error) => live && setState({ status: "error", message: e.message }));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state;
}

/** "20261129T101500Z" -> Date */
export function gdeltDate(s: string): Date {
  const m = s.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
  if (!m) throw new Error(`Unexpected GDELT date: ${s}`);
  return new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +m[4]!, +m[5]!, +m[6]!));
}
