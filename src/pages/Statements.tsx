import { useState } from "react";
import { CountrySelect } from "../components/CountrySelect";
import { ago } from "../components/ui";
import { country } from "../lib/countries";
import { shortDate, useNewsFile } from "../lib/data";
import type { Statement, StatementsFile } from "../types";
import { CAST_LABEL, useUnVotes, type UnVotesFile } from "./UnVotes";

const PAGE = 15;
const MONTHS = 12;

/** Statements per month over the last year, oldest first. */
function perMonth(list: Statement[]): { month: string; n: number }[] {
  const now = new Date();
  return Array.from({ length: MONTHS }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (MONTHS - 1 - i), 1));
    const month = d.toISOString().slice(0, 7);
    return { month, n: list.filter((s) => s.published.startsWith(month)).length };
  });
}

/** Foreign ministry statements kept over time, by ministry and by the country they name. */
export function Statements() {
  const state = useNewsFile<StatementsFile>("statements.json");
  const [ministry, setMinistry] = useState("");
  const [named, setNamed] = useState("");
  const [limit, setLimit] = useState(PAGE);
  return (
    <div className="stack">
      <div className="page-head">
        <h1>Leader statements</h1>
        <p className="hint">What foreign ministries say, kept over time: each hourly check adds their newest press releases and statements, up to a year back. Pick a ministry and a country to see how often it speaks about that country, and how its government voted at the UN on texts naming it.{state.status === "ready" && ` Checked ${ago(state.file.fetchedAt)}.`}</p>
      </div>
      {state.status === "loading" && <p className="hint">Loading statements…</p>}
      {state.status === "error" && <p className="error">The statements could not be loaded ({state.message}).</p>}
      {state.status === "ready" && (() => {
        const { ministries, statements } = state.file;
        const list = statements.filter((s) => (!ministry || s.ministry === ministry) && (!named || s.countries.includes(named)));
        const months = perMonth(list);
        const max = Math.max(1, ...months.map((m) => m.n));
        const first = statements.at(-1);
        return (
          <>
            {state.file.failed.length > 0 && <p className="hint">Not reachable at the last check: {state.file.failed.map((c) => ministries[c]!.name).join(", ")}. Earlier statements stay listed.</p>}
            <div className="filters">
              <div className="seg-toggle" role="group" aria-label="Ministry">
                <button aria-pressed={ministry === ""} onClick={() => setMinistry("")}>All</button>
                {Object.entries(ministries).map(([code, m]) => <button key={code} aria-pressed={ministry === code} title={m.name} onClick={() => setMinistry(code)}>{country(code).name}</button>)}
              </div>
              <label className="hint" htmlFor="st-country">Naming</label>
              <CountrySelect id="st-country" value={named} onChange={setNamed} placeholder="Any country" />
              {named && <button className="textlink" onClick={() => setNamed("")}>Clear</button>}
            </div>
            <div className="cols">
              <section className="council">
                <h2>{list.length} {list.length === 1 ? "statement" : "statements"}{first && ` since ${shortDate(first.published)}`}</h2>
                <div className="months" aria-label="Statements per month">{months.map((m) => <span key={m.month} style={{ height: `${(m.n / max) * 100}%` }} title={`${m.month}: ${m.n}`} />)}</div>
                <div className="months-axis"><span>{months[0]!.month}</span><span>{months.at(-1)!.month}</span></div>
                {ministry && named && <VotesOn voter={ministry} named={named} />}
              </section>
              <section className="council">
                <ol className="compact-list">
                  {list.slice(0, limit).map((s) => (
                    <li key={s.id}>
                      <a className="compare-title" href={s.url} target="_blank" rel="noreferrer">{s.title}</a>
                      <span className="hint">{ministries[s.ministry]!.name} · {shortDate(s.published)}</span>
                    </li>
                  ))}
                </ol>
                {list.length === 0 && <p className="hint">No statement matches.</p>}
                {list.length > limit && <button className="btn ghost small" onClick={() => setLimit(limit + PAGE)}>Show {Math.min(PAGE, list.length - limit)} more</button>}
              </section>
            </div>
            <p className="hint">Sources: {Object.values(ministries).map((m, i) => <span key={m.source}>{i > 0 && ", "}<a href={m.source} target="_blank" rel="noreferrer">{m.name}</a></span>)}. Ministries without a public feed or page that can be read automatically are not included yet.</p>
          </>
        );
      })()}
    </div>
  );
}

/** How the ministry's government voted on recorded UN votes whose title names the country. */
function VotesOn({ voter, named }: { voter: string; named: string }) {
  const votes = useUnVotes();
  if (votes.status !== "ready") return null;
  return <VoteRows file={votes.file} voter={voter} named={named} />;
}

function VoteRows({ file, voter, named }: { file: UnVotesFile; voter: string; named: string }) {
  const name = country(named).name.toLowerCase();
  const list = file.votes.filter((v) => v.title.toLowerCase().includes(name) && v.votes[voter]).slice(0, 6);
  return (
    <>
      <h2>{country(voter).name}'s UN votes on {country(named).name}</h2>
      {list.length === 0 ? <p className="hint">No recorded UN vote in the last year names {country(named).name} in its title.</p> : (
        <ol className="compact-list">
          {list.map((v) => (
            <li key={v.id}>
              <span className="sx-head"><b>{CAST_LABEL[v.votes[voter]!]}</b><span className="hint">{shortDate(v.date)} · {v.body}</span></span>
              <a className="compare-title" href={v.url} target="_blank" rel="noreferrer">{v.title}</a>
            </li>
          ))}
        </ol>
      )}
      <p className="hint">More pairs of words and votes on the <a href="#council">UN page</a> (Words vs votes).</p>
    </>
  );
}
