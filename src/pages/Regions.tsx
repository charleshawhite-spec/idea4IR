import { country } from "../lib/countries";
import { shortDate, useNewsFile } from "../lib/data";
import type { RegionsFile } from "../types";

/** The day in each region: a short summary of its most-reported stories, with the stories it was written from. */
export function Regions() {
  const state = useNewsFile<RegionsFile>("regions.json");
  return (
    <div className="stack">
      <div className="page-head">
        <h1>The day by region</h1>
        <p className="hint">A few sentences per region, written once a day by Google Gemini from the headlines of the region's most-reported stories only. The stories it was written from are listed under each summary.{state.status === "ready" && ` Written ${shortDate(state.file.date)}.`}</p>
      </div>
      {state.status === "loading" && <p className="hint">Loading the regional summaries…</p>}
      {state.status === "error" && <p className="error">The regional summaries could not be loaded ({state.message}).</p>}
      {state.status === "ready" && (
        <div className="profile-grid">
          {state.file.regions.map((r) => (
            <section key={r.name} className="council">
              <h2>{r.name}</h2>
              <p>{r.summary}</p>
              <ol className="compact-list">
                {r.stories.map((s) => (
                  <li key={s.url}>
                    <a className="compare-title" href={s.url} target="_blank" rel="noreferrer">{s.title}</a>
                    <span className="hint">{country(s.country).name} · {s.outlets} outlets</span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
