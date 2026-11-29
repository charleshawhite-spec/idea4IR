import { QuoteRow } from "../components/MarketParts";
import { COUNTRIES } from "../data/countries";
import { country } from "../lib/countries";
import { fmtFigure, useMarkets, type Quote } from "../lib/markets";
import { useStore } from "../lib/store";

const GROUPS: Quote["group"][] = ["Stock indices", "Index funds", "Bonds", "Currencies", "Commodities"];

export function Markets() {
  const markets = useMarkets();
  const { profile } = useStore();
  const watch = profile && profile.kind !== "observer" ? profile.watch : COUNTRIES.map((c) => c.code);
  const mine = (q: Quote) => q.country !== null && watch.includes(q.country);

  return (
    <div className="stack">
      <div className="page-head">
        <h1>Markets and public finances</h1>
        <p className="hint">Prices are delayed and show the last trade or close, with the change from the previous close and the last month as a line. Collected every hour from Yahoo Finance's public charts. Bond yields are OECD monthly averages; public finances are the latest World Bank figures, with the year.</p>
      </div>
      {markets.status === "loading" && <p className="hint">Loading market data…</p>}
      {markets.status === "error" && <p className="error">Market data could not be loaded ({markets.message}).</p>}
      {markets.status === "ready" && (
        <>
          {GROUPS.map((g) => {
            const list = markets.file.quotes.filter((q) => q.group === g).sort((a, b) => Number(mine(b)) - Number(mine(a)));
            return list.length > 0 && (
              <section key={g} className="mkt">
                <h2>{g}</h2>
                <table className="quotes fixed">
                  <colgroup><col style={{ width: "38%" }} /><col style={{ width: "17%" }} /><col style={{ width: "12%" }} /><col style={{ width: "18%" }} /><col style={{ width: "15%" }} /></colgroup>
                  <thead><tr><th>Name</th><th className="num">Last</th><th className="num">Day</th><th>1 month</th><th>As of</th></tr></thead>
                  <tbody>{list.map((q) => <QuoteRow key={q.symbol} q={q} />)}</tbody>
                </table>
              </section>
            );
          })}
          <section className="mkt">
            <h2>Public finances{profile && profile.kind !== "observer" ? " in your countries" : ""}</h2>
            <p className="hint">Government debt and budget balance are central government figures; many countries report them late or not at all.</p>
            <div className="tablewrap">
              <table className="quotes">
                <thead><tr><th>Country</th><th className="num">GDP growth</th><th className="num">Inflation</th><th className="num">10-year yield</th><th className="num">Gov. debt, % GDP</th><th className="num">Budget balance, % GDP</th><th className="num">Current account, % GDP</th></tr></thead>
                <tbody>
                  {watch.map(country).sort((a, b) => a.name.localeCompare(b.name)).map((c) => {
                    const e = markets.file.economy[c.code] ?? {};
                    const y = markets.file.yields[c.code];
                    return (
                      <tr key={c.code}>
                        <td><b>{c.name}</b></td>
                        <td className="num">{fmtFigure(e.growth)}</td>
                        <td className="num">{fmtFigure(e.inflation)}</td>
                        <td className="num">{y ? `${y.value.toFixed(2)}% (${y.period})` : "–"}</td>
                        <td className="num">{fmtFigure(e.debt)}</td>
                        <td className="num">{fmtFigure(e.balance)}</td>
                        <td className="num">{fmtFigure(e.current)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
          <p className="hint">Updated {new Date(markets.file.fetchedAt).toLocaleString(document.documentElement.lang, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}. Not investment advice.</p>
        </>
      )}
    </div>
  );
}
