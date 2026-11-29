import { fmtChange, fmtFigure, useMarkets } from "../lib/markets";
import type { Story } from "../types";
import { MarketMoves } from "./MarketMoves";

/** The story country's economy at a glance: World Bank figures, OECD bond yield (via FRED) and its stock index. */
export function EconomyLine({ story }: { story: Story }) {
  const { code, name } = story.country;
  const markets = useMarkets();
  if (markets.status !== "ready") return null;
  const e = markets.file.economy[code];
  const y = markets.file.yields[code];
  const index = markets.file.quotes.find((q) => q.country === code && q.group === "Stock indices");
  if (!e && !y && !index) return null;
  return (
    <section className="blk">
      <h3>{name}'s economy</h3>
      <p className="econ">
        {e?.growth && <span>Growth <b>{fmtFigure(e.growth)}</b></span>}
        {e?.inflation && <span>Inflation <b>{fmtFigure(e.inflation)}</b></span>}
        {y && <span>10-year yield <b>{y.value.toFixed(2)}% ({y.period})</b></span>}
        {e?.debt && <span>Government debt <b>{fmtFigure(e.debt)}</b> of GDP</span>}
        {index && <span>{index.name} <b className={index.change >= 0 ? "up" : "down"}>{fmtChange(index.change)}</b></span>}
      </p>
      <MarketMoves story={story} />
      <a href="#markets" className="hint">All markets and public finances</a>
    </section>
  );
}
