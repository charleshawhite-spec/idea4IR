import { useState } from "react";
import { WarMap } from "../components/WarMap";
import { WorldMap } from "../components/WorldMap";
import { country } from "../lib/countries";
import { fmtCount, rememberCountry, shortDate, useNewsFile } from "../lib/data";
import type { ConflictFile } from "../types";

const PAGE = 12;

/** Armed-conflict events by country from the UCDP Candidate Events Dataset. */
export function Conflict() {
  const state = useNewsFile<ConflictFile>("conflict.json");
  const [selected, setSelected] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);
  return (
    <div className="stack">
      <div className="page-head">
        <h1>Conflict events</h1>
        <p className="hint">
          Every event of organised violence with at least one death, coded by the <a href="https://ucdp.uu.se/downloads/" target="_blank" rel="noreferrer">Uppsala Conflict Data Program</a> (Candidate Events Dataset, CC BY 4.0).
          UCDP releases each month about a month after it ends, so the deaths map below runs a few weeks behind the news; the War monitor above is live.
          {state.status === "ready" && ` Events from ${shortDate(state.file.from)} to ${shortDate(state.file.to)} (releases ${state.file.versions.join(", ")}).`}
        </p>
      </div>
      <section className="council">
        <h2>War monitor</h2>
        <WarMap />
      </section>
      {state.status === "loading" && <p className="hint">Loading conflict events…</p>}
      {state.status === "error" && <p className="error">The conflict events could not be loaded ({state.message}).</p>}
      {state.status === "ready" && (() => {
        const { byCountry, events } = state.file;
        const ranked = Object.entries(byCountry).sort((a, b) => b[1].deaths - a[1].deaths);
        const counts = Object.fromEntries(ranked.map(([c, v]) => [c, v.deaths]));
        const shown = selected ? events.filter((e) => e.country === selected) : [];
        return (
          <div className="cols">
            <section className="council">
              <WorldMap counts={counts} unit={["death", "deaths"]} selected={selected} onSelect={setSelected} label="World map shaded by deaths in organised violence" hint="Click a country to see its deadliest events." />
              <table className="data-table">
                <thead><tr><th>Country</th><th>Events</th><th>Deaths</th><th>Civilians</th></tr></thead>
                <tbody>
                  {ranked.slice(0, limit).map(([c, v]) => (
                    <tr key={c} className={selected === c ? "sel" : undefined}>
                      <td><button className="textlink" onClick={() => setSelected(c)}>{country(c).name}</button></td>
                      <td>{fmtCount(v.events)}</td><td>{fmtCount(v.deaths)}</td><td>{fmtCount(v.civilians)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {ranked.length > limit && <button className="btn ghost small" onClick={() => setLimit(limit + PAGE)}>Show {Math.min(PAGE, ranked.length - limit)} more</button>}
            </section>
            <section className="council">
              <h2>{selected ? `Deadliest events: ${country(selected).name}` : "Deadliest events"}</h2>
              {!selected && <p className="hint">Pick a country on the map or in the table.</p>}
              {selected && (
                <>
                  <ol className="compact-list">
                    {shown.map((e) => (
                      <li key={e.id}>
                        <span className="sx-head"><b>{fmtCount(e.deaths)} {e.deaths === 1 ? "death" : "deaths"}</b><span className="hint">{shortDate(e.date)} · {e.type}{e.civilians > 0 && ` · ${fmtCount(e.civilians)} civilian`}</span></span>
                        <span>{e.sides}</span>
                        <span className="hint">{e.place}</span>
                      </li>
                    ))}
                  </ol>
                  <a href="#country" onClick={() => rememberCountry(selected)}>Everything on {country(selected).name} →</a>
                </>
              )}
            </section>
          </div>
        );
      })()}
    </div>
  );
}
