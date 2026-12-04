import { useState } from "react";
import { ago } from "../components/ui";
import { WorldMap } from "../components/WorldMap";
import { country } from "../lib/countries";
import { fmtCount, rememberCountry, useNewsFile } from "../lib/data";
import type { DisastersFile, Displaced, RefugeesFile } from "../types";

type Tab = "origin" | "asylum" | "emergencies";
const PAGE = 15;
/** People displaced across a border: refugees, asylum seekers and others in need of international protection. */
export const abroad = (d: Displaced) => d.refugees + d.asylum_seekers + d.oip;

/** Forced displacement from UNHCR and current emergencies from ReliefWeb. */
export function Refugees() {
  const unhcr = useNewsFile<RefugeesFile>("refugees.json");
  const relief = useNewsFile<DisastersFile>("disasters.json");
  const [tab, setTab] = useState<Tab>("origin");
  return (
    <div className="stack">
      <div className="page-head">
        <h1>Refugees and emergencies</h1>
        <p className="hint">
          People forced to flee, from the <a href="https://www.unhcr.org/refugee-statistics/" target="_blank" rel="noreferrer">UNHCR Refugee Data Finder</a>{unhcr.status === "ready" && `, end of ${unhcr.file.year}`}. UNHCR publishes yearly figures about six months after the year ends.
          Current emergencies from <a href="https://reliefweb.int/disasters" target="_blank" rel="noreferrer">ReliefWeb</a> (UN OCHA), checked every hour.
        </p>
      </div>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "origin"} onClick={() => setTab("origin")}>Where people flee from</button>
        <button role="tab" aria-selected={tab === "asylum"} onClick={() => setTab("asylum")}>Where they find refuge</button>
        <button role="tab" aria-selected={tab === "emergencies"} onClick={() => setTab("emergencies")}>Emergencies now</button>
      </div>
      {tab !== "emergencies" && unhcr.status === "loading" && <p className="hint">Loading UNHCR figures…</p>}
      {tab !== "emergencies" && unhcr.status === "error" && <p className="error">The UNHCR figures could not be loaded ({unhcr.message}).</p>}
      {tab !== "emergencies" && unhcr.status === "ready" && <Table key={tab} rows={unhcr.file[tab]} side={tab} />}
      {tab === "emergencies" && relief.status === "loading" && <p className="hint">Loading ReliefWeb…</p>}
      {tab === "emergencies" && relief.status === "error" && <p className="error">The ReliefWeb list could not be loaded ({relief.message}).</p>}
      {tab === "emergencies" && relief.status === "ready" && (
        <ol className="compact-list">
          {relief.file.disasters.map((d) => (
            <li key={d.id}>
              <a className="compare-title" href={d.url} target="_blank" rel="noreferrer">{d.title}</a>
              <span className="hint">{ago(d.published)}{d.countries.length > 0 && ` · ${d.countries.map((c) => country(c).name).join(", ")}`}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function Table({ rows, side }: { rows: Record<string, Displaced>; side: "origin" | "asylum" }) {
  const [limit, setLimit] = useState(PAGE);
  const ranked = Object.entries(rows).sort((a, b) => abroad(b[1]) - abroad(a[1]));
  const counts = Object.fromEntries(ranked.map(([c, d]) => [c, abroad(d)]));
  return (
    <div className="cols">
      <WorldMap counts={counts} unit={["person", "people"]} label={side === "origin" ? "World map shaded by people who fled each country" : "World map shaded by people each country hosts"} />
      <section className="council">
        <table className="data-table">
          <thead><tr><th>Country</th><th>{side === "origin" ? "Fled abroad" : "Hosted"}</th><th>Of whom asylum seekers</th><th>{side === "origin" ? "Displaced at home" : "Stateless"}</th></tr></thead>
          <tbody>
            {ranked.slice(0, limit).map(([c, d]) => (
              <tr key={c}>
                <td><a className="textlink" href="#country" onClick={() => rememberCountry(c)}>{country(c).name}</a></td>
                <td>{fmtCount(abroad(d))}</td><td>{fmtCount(d.asylum_seekers)}</td><td>{fmtCount(side === "origin" ? d.idps : d.stateless)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {ranked.length > limit && <button className="btn ghost small" onClick={() => setLimit(limit + PAGE)}>Show {Math.min(PAGE, ranked.length - limit)} more</button>}
        <p className="hint">"{side === "origin" ? "Fled abroad" : "Hosted"}" adds refugees, asylum seekers and others in need of international protection. {side === "origin" ? "Displaced at home counts internally displaced people UNHCR reports on." : ""}</p>
      </section>
    </div>
  );
}
