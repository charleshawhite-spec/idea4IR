import { useEffect, useState } from "react";

export interface Quote {
  symbol: string;
  name: string;
  group: "Stock indices" | "Index funds" | "Bonds" | "Currencies" | "Commodities" | "Crypto";
  country: string | null;
  price: number;
  change: number; // % against the previous close
  currency: string | null;
  time: string; // ISO, last price
  closes: number[]; // daily closes over the last month
  hourly?: [number, number][]; // [unix seconds, close] over the last five trading days; country instruments only
}
export interface Figure {
  value: number;
  year: number;
}
export interface Economy {
  growth?: Figure;
  inflation?: Figure;
  debt?: Figure;
  balance?: Figure;
  current?: Figure;
}
export interface MarketsFile {
  fetchedAt: string;
  quotes: Quote[];
  yields: Record<string, { value: number; period: string }>;
  economy: Record<string, Economy>;
}
export type MarketsState = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; file: MarketsFile };

let request: Promise<MarketsFile> | null = null;

/** Loads news/markets.json once per page load. The hourly run writes it. */
export function useMarkets(): MarketsState {
  const [state, setState] = useState<MarketsState>({ status: "loading" });
  useEffect(() => {
    request ??= fetch("news/markets.json", { cache: "no-cache" }).then((r) => {
      if (!r.ok) throw new Error(`news/markets.json returned ${r.status}`);
      return r.json() as Promise<MarketsFile>;
    });
    request.then((file) => setState({ status: "ready", file }), (e: Error) => setState({ status: "error", message: e.message }));
  }, []);
  return state;
}

export const fmtNumber = (n: number) => n.toLocaleString(document.documentElement.lang, { maximumFractionDigits: n >= 1000 ? 0 : n >= 10 ? 2 : 4 });
export const fmtChange = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n).toFixed(2)}%`;
export const fmtFigure = (f: Figure | undefined) => (f ? `${f.value.toFixed(1)}% (${f.year})` : "–");
