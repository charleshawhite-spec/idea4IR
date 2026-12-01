import { fmtChange, useMarkets, type Quote } from "../lib/markets";
import type { Story } from "../types";

const ORDER: Quote["group"][] = ["Stock indices", "Currencies", "Index funds", "Bonds"];
const MAX = 3;

/** How the story country's main market instruments moved since the story's first article, from hourly prices. */
export function MarketMoves({ story }: { story: Story }) {
  const markets = useMarkets();
  if (markets.status !== "ready") return null;
  const start = Date.parse(story.articles.at(-1)!.published) / 1000;
  const moves = markets.file.quotes
    .filter((q) => q.country === story.country.code && q.hourly && q.hourly.length > 1)
    .sort((a, b) => ORDER.indexOf(a.group) - ORDER.indexOf(b.group))
    .map((q) => {
      const before = q.hourly!.filter(([t]) => t <= start).at(-1);
      const last = q.hourly!.at(-1)!;
      return before && last[0] > before[0] ? { q, change: ((last[1] - before[1]) / before[1]) * 100 } : null;
    })
    .filter((m) => m !== null)
    .slice(0, MAX);
  if (moves.length === 0) return null;
  const when = new Date(start * 1000).toLocaleString(document.documentElement.lang, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <p className="econ">
      <span className="hint">Since the first report ({when}):</span>
      {moves.map(({ q, change }) => <span key={q.symbol}>{q.name} <b className={change >= 0 ? "up" : "down"}>{fmtChange(change)}</b></span>)}
      <span className="hint">Hourly prices from Yahoo Finance. Markets move for many reasons; this does not mean the story moved them.</span>
    </p>
  );
}
