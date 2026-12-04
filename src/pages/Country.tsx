import { useState, type ReactNode } from "react";
import { CountrySelect } from "../components/CountrySelect";
import { Headline } from "../components/StoryParts";
import { ago } from "../components/ui";
import { country } from "../lib/countries";
import { fmtCount, fuzzyDate, lastCountry, rememberCountry, shortDate, useNewsFile, type FileState } from "../lib/data";
import { fmtChange, fmtFigure, fmtNumber, useMarkets } from "../lib/markets";
import { useNews } from "../lib/news";
import { outlet } from "../lib/outlets";
import { useStore } from "../lib/store";
import type { ConflictFile, DefenceFigure, DefenceFile, ElectionsFile, RefugeesFile, RiskFile, StatementsFile, SummitsFile, TreatiesFile } from "../types";
import { abroad } from "./Refugees";
import { baseline } from "./Risk";
import { useSanctions } from "./Sanctions";
import { CAST_LABEL, useUnVotes } from "./UnVotes";

/** One country on one page: the site's news, conflict, displacement, elections, diplomacy, UN votes, sanctions and markets data. */
export function Country() {
  const { profile } = useStore();
  const [code, setCode] = useState(lastCountry() || profile?.homeCode || profile?.watch[0] || "");
  const choose = (c: string) => {
    rememberCountry(c);
    setCode(c);
  };
  return (
    <div className="stack">
      <div className="page-head">
        <h1>{code ? country(code).name : "Country profile"}</h1>
        <p className="hint">Everything the site knows about one country, from the same sources as the other pages. Each box says where its figures come from and how fresh they are.</p>
      </div>
      <div className="row"><CountrySelect id="profile-country" value={code} onChange={choose} placeholder="Type a country" /></div>
      {code ? <Profile key={code} code={code} /> : <p className="hint">Pick a country to see its profile.</p>}
    </div>
  );
}

function Box({ title, link, children }: { title: string; link?: [string, string]; children: ReactNode }) {
  return (
    <section className="council">
      <h2>{title}</h2>
      {children}
      {link && <a className="hint" href={link[0]}>{link[1]} →</a>}
    </section>
  );
}

/** Renders a box's body once its file has loaded; loading and errors are said in one line. */
function Loaded<T>({ state, what, children }: { state: FileState<T>; what: string; children: (file: T) => ReactNode }) {
  if (state.status === "loading") return <p className="hint">Loading {what}…</p>;
  if (state.status === "error") return <p className="error">{what} could not be loaded ({state.message}).</p>;
  return <>{children(state.file)}</>;
}

function Profile({ code }: { code: string }) {
  const name = country(code).name;
  const news = useNews();
  const conflict = useNewsFile<ConflictFile>("conflict.json");
  const refugees = useNewsFile<RefugeesFile>("refugees.json");
  const elections = useNewsFile<ElectionsFile>("elections.json");
  const summits = useNewsFile<SummitsFile>("summits.json");
  const treaties = useNewsFile<TreatiesFile>("treaties.json");
  const statements = useNewsFile<StatementsFile>("statements.json");
  const votes = useUnVotes();
  const sanctions = useSanctions();
  const markets = useMarkets();
  const defence = useNewsFile<DefenceFile>("defence.json");
  const risk = useNewsFile<RiskFile>("risk.json");
  const today = new Date().toISOString().slice(0, 10);
  const articles = news.status === "ready" ? news.news.articles.filter((a) => a.countries.includes(code)).sort((x, y) => y.published.localeCompare(x.published)) : [];
  const articleIds = new Set(articles.map((a) => a.id));

  return (
    <div className="profile-grid">
      <Box title="Risk score" link={["#risk", "All countries' risk"]}>
        <Loaded state={risk} what="Risk scores">
          {(f) => {
            const s = f.scores[code]!;
            const base = baseline(f);
            const change = base ? s.score - (base.scores[code] ?? 0) : null;
            return (
              <>
                <p className="risk-big"><b>{s.score}</b> / 100{change !== null && change !== 0 && <span className={change > 0 ? "c-n" : "c-y"}> {change > 0 ? "+" : "−"}{Math.abs(change)} since {shortDate(base!.date)}</span>}</p>
                <dl className="facts">
                  <dt>Conflict</dt><dd>{s.conflict} ({fmtCount(s.deaths)} deaths)</dd>
                  <dt>Alarming headlines</dt><dd>{s.headlines} ({s.alarms} in 3 days)</dd>
                  <dt>Election</dt><dd>{s.election}{s.electionInDays !== null && ` (in ${s.electionInDays} days)`}</dd>
                  <dt>Sanctioned names</dt><dd>{s.sanctions} ({s.names})</dd>
                </dl>
              </>
            );
          }}
        </Loaded>
      </Box>

      <Box title="In the news" link={["#live", "All live headlines"]}>
        {news.status === "loading" && <p className="hint">Loading the news…</p>}
        {news.status === "error" && <p className="error">The news could not be loaded ({news.message}).</p>}
        {news.status === "ready" && (articles.length === 0 ? <p className="hint">{name} is not in the last three days of news.</p> : (
          <ol className="compact-list">
            {articles.slice(0, 5).map((a) => <li key={a.id}><Headline a={a} className="compare-title" /><span className="hint">{outlet(a.outlet).name} · {ago(a.published)}</span></li>)}
          </ol>
        ))}
      </Box>

      <Box title="Conflict" link={["#conflict", "Conflict map"]}>
        <Loaded state={conflict} what="Conflict events">
          {(f) => {
            const c = f.byCountry[code];
            if (!c) return <p className="hint">UCDP recorded no deadly organised violence in {name} from {shortDate(f.from)} to {shortDate(f.to)}.</p>;
            const worst = f.events.filter((e) => e.country === code).slice(0, 2);
            return (
              <>
                <dl className="facts"><dt>Events</dt><dd>{fmtCount(c.events)}</dd><dt>Deaths</dt><dd>{fmtCount(c.deaths)}</dd><dt>Civilians killed</dt><dd>{fmtCount(c.civilians)}</dd></dl>
                <ul className="compact-list">{worst.map((e) => <li key={e.id}><span>{fmtCount(e.deaths)} deaths, {shortDate(e.date)}: {e.sides}</span><span className="hint">{e.place}</span></li>)}</ul>
                <p className="hint">UCDP, {shortDate(f.from)} to {shortDate(f.to)}.</p>
              </>
            );
          }}
        </Loaded>
      </Box>

      <Box title="Displacement" link={["#refugees", "Refugees and emergencies"]}>
        <Loaded state={refugees} what="UNHCR figures">
          {(f) => {
            const out = f.origin[code];
            const hosted = f.asylum[code];
            return (
              <>
                <dl className="facts">
                  <dt>Fled abroad</dt><dd>{out ? fmtCount(abroad(out)) : "–"}</dd>
                  <dt>Displaced at home</dt><dd>{out ? fmtCount(out.idps) : "–"}</dd>
                  <dt>Hosted from abroad</dt><dd>{hosted ? fmtCount(abroad(hosted)) : "–"}</dd>
                  <dt>Stateless</dt><dd>{hosted ? fmtCount(hosted.stateless) : "–"}</dd>
                </dl>
                <p className="hint">UNHCR, {f.year} figures.</p>
              </>
            );
          }}
        </Loaded>
      </Box>

      <Box title="Elections" link={["#elections", "Elections calendar"]}>
        <Loaded state={elections} what="Elections">
          {(f) => {
            const list = f.elections.filter((e) => e.country === code && e.date >= today);
            return list.length === 0 ? <p className="hint">No national election listed for {name} in the next twelve months.</p> : (
              <ul className="compact-list">{list.map((e) => <li key={e.id}><a className="compare-title" href={e.url} target="_blank" rel="noreferrer">{e.name}</a><span className="hint">{fuzzyDate(e.date, e.precision)}</span></li>)}</ul>
            );
          }}
        </Loaded>
      </Box>

      <Box title="Diplomacy" link={["#summits", "Summits and treaties"]}>
        <Loaded state={summits} what="Summits">
          {(f) => {
            const hosting = f.summits.filter((s) => s.country === code && (s.end ?? s.date) >= today);
            return hosting.length > 0 && <ul className="compact-list">{hosting.map((s) => <li key={s.id}><span>Hosts <a href={s.url} target="_blank" rel="noreferrer">{s.name}</a></span><span className="hint">{fuzzyDate(s.date, s.precision)}</span></li>)}</ul>;
          }}
        </Loaded>
        <Loaded state={treaties} what="Treaty actions">
          {(f) => {
            const list = f.notifications.filter((n) => n.country === code).slice(0, 3);
            return list.length === 0 ? <p className="hint">No treaty action by {name} among the {f.notifications.length} latest UN depositary notifications.</p> : (
              <ul className="compact-list">{list.map((n) => <li key={n.id}><span><b>{n.action}</b>: <a href={n.url} target="_blank" rel="noreferrer">{n.treaty}</a></span><span className="hint">{shortDate(n.date)}</span></li>)}</ul>
            );
          }}
        </Loaded>
      </Box>

      <Box title="What ministries say about it" link={["#statements", "Leader statements"]}>
        <Loaded state={statements} what="Statements">
          {(f) => {
            const list = f.statements.filter((s) => s.countries.includes(code)).slice(0, 4);
            return list.length === 0 ? <p className="hint">No statement from {Object.values(f.ministries).map((m) => m.name).join(", ")} names {name} yet.</p> : (
              <ul className="compact-list">{list.map((s) => <li key={s.id}><a className="compare-title" href={s.url} target="_blank" rel="noreferrer">{s.title}</a><span className="hint">{f.ministries[s.ministry]!.name} · {shortDate(s.published)}</span></li>)}</ul>
            );
          }}
        </Loaded>
      </Box>

      <Box title="UN votes" link={["#council", "United Nations"]}>
        <Loaded state={votes} what="UN votes">
          {(f) => {
            const mine = f.votes.filter((v) => v.votes[code]);
            if (mine.length === 0) return <p className="hint">{name} took part in none of the {f.votes.length} recorded votes of the last year.</p>;
            const share = (c: "Y" | "N" | "A") => `${Math.round((mine.filter((v) => v.votes[code] === c).length / mine.length) * 100)}%`;
            return (
              <>
                <dl className="facts"><dt>Recorded votes</dt><dd>{mine.length}</dd><dt>Yes / No / Abstained</dt><dd>{share("Y")} / {share("N")} / {share("A")}</dd></dl>
                <ul className="compact-list">{mine.slice(0, 3).map((v) => <li key={v.id}><span><b>{CAST_LABEL[v.votes[code]!]}</b>: <a href={v.url} target="_blank" rel="noreferrer">{v.title}</a></span><span className="hint">{shortDate(v.date)}</span></li>)}</ul>
              </>
            );
          }}
        </Loaded>
      </Box>

      <Box title="Sanctioned names in its news" link={["#sanctions", "Sanctions"]}>
        <Loaded state={sanctions} what="Sanctions matches">
          {(f) => {
            const list = f.matches.filter((m) => m.articles.some((a) => articleIds.has(a.id)));
            return list.length === 0 ? <p className="hint">No name on the US, UN, EU or UK lists appears in today's news about {name}.</p> : (
              <ul className="compact-list">{list.slice(0, 5).map((m) => <li key={m.name}><b>{m.name}</b><span className="hint">{m.confidence === "high" ? "High" : "Medium"} confidence · {m.lists.map((l) => l.list.toUpperCase()).join(", ")}</span></li>)}</ul>
            );
          }}
        </Loaded>
      </Box>

      <Box title="Defence and arms trade">
        <Loaded state={defence} what="SIPRI figures">
          {(f) => {
            const d = f.byCountry[code];
            if (!d) return <p className="hint">SIPRI publishes no military spending or arms trade figures for {name}.</p>;
            const tiv = (x: DefenceFigure | undefined) => (x ? `${fmtCount(Math.round(x.value / 1e6))} million TIV (${x.year})` : "–");
            return (
              <>
                <dl className="facts">
                  <dt>Military spending</dt><dd>{d.spending ? `$${(d.spending.value / 1e9).toFixed(1)} billion (${d.spending.year})` : "–"}</dd>
                  <dt>Share of GDP</dt><dd>{d.share ? `${d.share.value.toFixed(1)}% (${d.share.year})` : "–"}</dd>
                  <dt>Arms imports</dt><dd>{tiv(d.imports)}</dd>
                  <dt>Arms exports</dt><dd>{tiv(d.exports)}</dd>
                </dl>
                <p className="hint">SIPRI, via the World Bank. Arms trade is in SIPRI trend-indicator values (TIV), which measure military capability transferred, not price.</p>
              </>
            );
          }}
        </Loaded>
      </Box>

      <Box title="Markets and economy" link={["#markets", "Markets"]}>
        <Loaded state={markets} what="Markets">
          {(f) => {
            const quotes = f.quotes.filter((q) => q.country === code);
            const e = f.economy[code];
            return (
              <>
                {quotes.length > 0 && <ul className="compact-list">{quotes.map((q) => <li key={q.symbol}><span><b>{q.name}</b> {fmtNumber(q.price)} <span className={q.change >= 0 ? "c-y" : "c-n"}>{fmtChange(q.change)}</span></span></li>)}</ul>}
                {e ? <dl className="facts"><dt>Growth</dt><dd>{fmtFigure(e.growth)}</dd><dt>Inflation</dt><dd>{fmtFigure(e.inflation)}</dd><dt>Public debt</dt><dd>{fmtFigure(e.debt)}</dd></dl>
                  : quotes.length === 0 && <p className="hint">No market or World Bank figures for {name}.</p>}
              </>
            );
          }}
        </Loaded>
      </Box>
    </div>
  );
}
