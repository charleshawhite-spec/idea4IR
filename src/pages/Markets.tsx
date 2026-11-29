import { useState } from "react";
import { QuoteCard } from "../components/MarketParts";
import { COUNTRIES } from "../data/countries";
import { country } from "../lib/countries";
import { fmtFigure, useMarkets, type MarketsFile, type Quote } from "../lib/markets";
import { useStore } from "../lib/store";

const REGIONS = ["World", "Americas", "Europe", "Asia-Pacific", "Middle East and Africa"] as const;
type MarketRegion = (typeof REGIONS)[number];

function regionOf(q: Quote): MarketRegion {
  if (q.country === null) return "World";
  const c = country(q.country);
  if (c.region === "Americas") return "Americas";
  if (c.region === "Europe") return "Europe";
  if (c.region === "Africa" || c.subregion === "Western Asia") return "Middle East and Africa";
  return "Asia-Pacific";
}

const SORTED = [...COUNTRIES].sort((a, b) => a.name.localeCompare(b.name));

export function Markets() {
  const markets = useMarkets();
  const { profile } = useStore();
  const [region, setRegion] = useState<MarketRegion>("World");
  const [pick, setPick] = useState(profile && profile.kind !== "observer" ? country(profile.watch[0]!).name : "United States");

  return (
    <div className="stack">
      <div className="page-head">
        <h1>Markets and public finances</h1>
        <p className="hint">Delayed prices, collected every hour from Yahoo Finance's public charts. Green is up, red is down; the line is the last month. Bond yields are OECD monthly averages; other country figures are the World Bank's latest year. Not investment advice.</p>
      </div>
      {markets.status === "loading" && <p className="hint">Loading market data…</p>}
      {markets.status === "error" && <p className="error">Market data could not be loaded ({markets.message}).</p>}
      {markets.status === "ready" && (
        <>
          <div className="mk-find">
            <CountryPanel file={markets.file} name={pick} setName={setPick} />
            <FundSearch quotes={markets.file.quotes} />
          </div>
          <section className="mkt">
            <h2>Markets by region</h2>
            <div className="tabs" role="tablist">
              {REGIONS.map((r) => <button key={r} role="tab" aria-selected={region === r} onClick={() => setRegion(r)}>{r}</button>)}
            </div>
            {(["Stock indices", "Index funds", "Bonds", "Currencies", "Commodities", "Crypto"] as const).map((g) => {
              const list = markets.file.quotes.filter((q) => q.group === g && regionOf(q) === region);
              return list.length > 0 && (
                <div key={g} className="qgroup">
                  <h3>{g}</h3>
                  <div className="qgrid">{list.map((q) => <QuoteCard key={q.symbol} q={q} />)}</div>
                </div>
              );
            })}
          </section>
          <p className="hint">Updated {new Date(markets.file.fetchedAt).toLocaleString(document.documentElement.lang, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}.</p>
        </>
      )}
    </div>
  );
}

/** One country at a glance: pick it from the list or type to search. */
function CountryPanel({ file, name, setName }: { file: MarketsFile; name: string; setName: (n: string) => void }) {
  const c = SORTED.find((x) => x.name.toLowerCase() === name.trim().toLowerCase());
  const e = c ? file.economy[c.code] : undefined;
  const y = c ? file.yields[c.code] : undefined;
  const quotes = c ? file.quotes.filter((q) => q.country === c.code) : [];
  const tone = (n: number | undefined, goodWhenHigh: boolean) => (n === undefined ? "" : (n >= 0) === goodWhenHigh ? "up" : "down");
  return (
    <section className="mkt">
      <h2>Country</h2>
      <div className="row">
        <input id="mk-country" list="mk-countries" aria-label="Country" placeholder="Type or pick a country" value={name} onChange={(ev) => setName(ev.target.value)} onFocus={(ev) => ev.target.select()} />
        <datalist id="mk-countries">{SORTED.map((x) => <option key={x.code} value={x.name} />)}</datalist>
      </div>
      {!c ? <p className="hint">Pick a country from the list.</p> : (
        <>
          <dl className="kpis">
            <div><dt>10-year bond yield</dt><dd>{y ? `${y.value.toFixed(2)}%` : "–"}</dd><span className="hint">{y ? y.period : "no OECD data"}</span></div>
            <div><dt>GDP growth</dt><dd className={tone(e?.growth?.value, true)}>{e?.growth ? `${e.growth.value.toFixed(1)}%` : "–"}</dd><span className="hint">{e?.growth?.year ?? "no data"}</span></div>
            <div><dt>Inflation</dt><dd>{e?.inflation ? `${e.inflation.value.toFixed(1)}%` : "–"}</dd><span className="hint">{e?.inflation?.year ?? "no data"}</span></div>
            <div><dt>Government debt</dt><dd>{e?.debt ? `${e.debt.value.toFixed(0)}%` : "–"}</dd><span className="hint">{e?.debt ? `of GDP, ${e.debt.year}` : "no data"}</span></div>
            <div><dt>Budget balance</dt><dd className={tone(e?.balance?.value, true)}>{fmtFigure(e?.balance).split(" ")[0]}</dd><span className="hint">{e?.balance ? `of GDP, ${e.balance.year}` : "no data"}</span></div>
          </dl>
          {quotes.length > 0 ? <div className="qgrid">{quotes.map((q) => <QuoteCard key={q.symbol} q={q} />)}</div> : <p className="hint">No market prices for {c.name} in our list yet.</p>}
        </>
      )}
    </section>
  );
}

/** Find an index fund or a cryptocurrency by name or ticker. */
function FundSearch({ quotes }: { quotes: Quote[] }) {
  const [query, setQuery] = useState("");
  const pool = quotes.filter((q) => q.group === "Index funds" || q.group === "Crypto");
  const term = query.trim().toLowerCase();
  const found = term === "" ? [] : pool.filter((q) => q.name.toLowerCase().includes(term) || q.symbol.toLowerCase().includes(term)).slice(0, 6);
  return (
    <section className="mkt">
      <h2>Index funds and crypto</h2>
      <div className="row">
        <input id="mk-fund" list="mk-funds" type="search" aria-label="Index fund or cryptocurrency" placeholder="Search a fund or coin, e.g. Bitcoin, S&P 500, VWO" value={query} onChange={(ev) => setQuery(ev.target.value)} />
        <datalist id="mk-funds">{pool.map((q) => <option key={q.symbol} value={q.name}>{q.symbol}</option>)}</datalist>
      </div>
      {term === "" ? <p className="hint">{pool.filter((q) => q.group === "Index funds").length} index funds and {pool.filter((q) => q.group === "Crypto").length} cryptocurrencies. All of them are also under World and each region below.</p>
        : found.length === 0 ? <p className="hint">Nothing in our list matches "{query}".</p>
        : <div className="qgrid">{found.map((q) => <QuoteCard key={q.symbol} q={q} />)}</div>}
    </section>
  );
}
