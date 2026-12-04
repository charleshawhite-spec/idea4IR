import { useState } from "react";
import { WorldMap } from "../components/WorldMap";
import { ago } from "../components/ui";
import { country } from "../lib/countries";
import { rememberCountry, shortDate, useNewsFile } from "../lib/data";
import type { RiskFile } from "../types";

const PAGE = 15;
const RISING = 10;

/** The score a week ago, or on the oldest day kept if the history is shorter. Null when there is no earlier day. */
export function baseline(file: RiskFile): { date: string; scores: Record<string, number> } | null {
  const days = Object.keys(file.history).filter((d) => d < file.date).sort();
  if (days.length === 0) return null;
  const weekAgo = new Date(Date.parse(`${file.date}T00:00:00Z`) - 7 * 86400000).toISOString().slice(0, 10);
  const date = [...days].reverse().find((d) => d <= weekAgo) ?? days[0]!;
  return { date, scores: file.history[date]! };
}

/** A simple risk score per country, and the countries whose score rose most over the last week. */
export function Risk() {
  const state = useNewsFile<RiskFile>("risk.json");
  const [limit, setLimit] = useState(PAGE);
  return (
    <div className="stack">
      <div className="page-head">
        <h1>Risk</h1>
        <p className="hint">One simple score per country, from 0 to 100, built from four things the site already tracks: deaths in organised violence, alarming headlines, an election coming up and sanctioned names in the news. It is a pointer to where to look, not a forecast.{state.status === "ready" && ` Worked out ${ago(state.file.fetchedAt)}.`}</p>
      </div>
      {state.status === "loading" && <p className="hint">Loading risk scores…</p>}
      {state.status === "error" && <p className="error">The risk scores could not be loaded ({state.message}).</p>}
      {state.status === "ready" && (() => {
        const f = state.file;
        const ranked = Object.entries(f.scores).filter(([, s]) => s.score > 0).sort((a, b) => b[1].score - a[1].score);
        const base = baseline(f);
        const rising = base ? ranked.map(([c, s]) => ({ c, now: s.score, change: s.score - (base.scores[c] ?? 0) })).filter((r) => r.change >= 5).sort((a, b) => b.change - a.change).slice(0, RISING) : [];
        return (
          <>
            <div className="cols">
              <section className="council">
                <h2>Rising</h2>
                {!base ? <p className="hint">The watchlist needs a few days of scores. The first was kept on {shortDate(f.date)}; rising countries appear from tomorrow.</p>
                  : rising.length === 0 ? <p className="hint">No country's score rose by 5 points or more since {shortDate(base.date)}.</p> : (
                    <ol className="compact-list">
                      {rising.map((r) => (
                        <li key={r.c}>
                          <span className="sx-head"><a className="compare-title" href="#country" onClick={() => rememberCountry(r.c)}>{country(r.c).name}</a><b className="c-n">+{r.change}</b><span className="hint">now {r.now}, since {shortDate(base.date)}</span></span>
                        </li>
                      ))}
                    </ol>
                  )}
              </section>
              <WorldMap counts={Object.fromEntries(ranked.map(([c, s]) => [c, s.score]))} unit={["point", "points"]} label="World map shaded by risk score" />
            </div>
            <section className="council">
              <h2>All countries</h2>
              <table className="data-table">
                <thead><tr><th>Country</th><th>Score</th><th>Conflict</th><th>Headlines</th><th>Election</th><th>Sanctions</th></tr></thead>
                <tbody>
                  {ranked.slice(0, limit).map(([c, s]) => (
                    <tr key={c}>
                      <td><a className="textlink" href="#country" onClick={() => rememberCountry(c)}>{country(c).name}</a></td>
                      <td><b>{s.score}</b></td>
                      <td title={`${s.deaths} deaths`}>{s.conflict}</td>
                      <td title={`${s.alarms} alarming headlines`}>{s.headlines}</td>
                      <td title={s.electionInDays === null ? "No election listed" : `Election in ${s.electionInDays} days`}>{s.election}</td>
                      <td title={`${s.names} sanctioned names`}>{s.sanctions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {ranked.length > limit && <button className="btn ghost small" onClick={() => setLimit(limit + PAGE)}>Show {Math.min(PAGE, ranked.length - limit)} more</button>}
            </section>
            <details className="how">
              <summary>How the score works</summary>
              <ul className="plain">
                <li><b>Conflict, up to 40:</b> deaths in organised violence recorded by UCDP from {shortDate(f.conflictFrom)} to {shortDate(f.conflictTo)}. 10 deaths give 10 points, 100 give 20, 1,000 give 30.</li>
                <li><b>Headlines, up to 30:</b> headlines of the last three days that name the country together with words such as attack, killed, strike, protest, coup or evacuation. 10 headlines give 16 points, 100 give 30.</li>
                <li><b>Election, 10 or 15:</b> 15 when a national election is within 30 days, 10 when it is within 90 (from the Elections page).</li>
                <li><b>Sanctions, up to 15:</b> 5 for each name on the US, UN, EU or UK lists found in news about the country.</li>
                <li>The score is worked out every hour; the last score of each day is kept for 30 days, and "Rising" compares today with a week ago.</li>
              </ul>
            </details>
          </>
        );
      })()}
    </div>
  );
}
