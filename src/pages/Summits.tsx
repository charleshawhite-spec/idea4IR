import { useState } from "react";
import { ago } from "../components/ui";
import { country } from "../lib/countries";
import { fuzzyDate, shortDate, useNewsFile } from "../lib/data";
import type { SummitsFile, TreatiesFile } from "../types";

type Tab = "summits" | "treaties";
const PAGE = 15;
const ACTIONS = ["Ratification", "Signature", "Accession"] as const;

/** Summits in the coming year (Wikidata) and the latest treaty actions deposited with the UN (UN Treaty Collection). */
export function Summits() {
  const [tab, setTab] = useState<Tab>("summits");
  return (
    <div className="stack">
      <div className="page-head">
        <h1>Summits and treaties</h1>
        <p className="hint">Summits of the G7, G20, ASEAN, the African Union, NATO and others from <a href="https://www.wikidata.org" target="_blank" rel="noreferrer">Wikidata</a>, and the signatures, ratifications and accessions deposited with the UN Secretary-General from the <a href="https://treaties.un.org/Pages/CNs.aspx?cnTab=tab1&clang=_en" target="_blank" rel="noreferrer">UN Treaty Collection</a>. Both checked every hour.</p>
      </div>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "summits"} onClick={() => setTab("summits")}>Summits</button>
        <button role="tab" aria-selected={tab === "treaties"} onClick={() => setTab("treaties")}>Treaty signings and ratifications</button>
      </div>
      {tab === "summits" ? <SummitList /> : <TreatyList />}
    </div>
  );
}

function SummitList() {
  const state = useNewsFile<SummitsFile>("summits.json");
  const today = new Date().toISOString().slice(0, 10);
  if (state.status === "loading") return <p className="hint">Loading summits…</p>;
  if (state.status === "error") return <p className="error">The summit list could not be loaded ({state.message}).</p>;
  const groups = [
    { title: "Coming up", list: state.file.summits.filter((s) => (s.end ?? s.date) >= today) },
    { title: "Last two weeks", list: state.file.summits.filter((s) => (s.end ?? s.date) < today).reverse() },
  ];
  return (
    <>
      {groups.map((g) => (
        <section key={g.title} className="council">
          <h2>{g.title}</h2>
          {g.list.length === 0 ? <p className="hint">None listed.</p> : (
            <ol className="meetings">
              {g.list.map((s) => (
                <li key={s.id}>
                  <span className="m-date">{fuzzyDate(s.date, s.precision)}{s.end && ` – ${shortDate(s.end)}`}</span>
                  <span className="grow"><a href={s.url} target="_blank" rel="noreferrer">{s.name}</a>{s.country && <span className="hint"> · {country(s.country).name}</span>}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      ))}
      <p className="hint">A date shown as a month or a year has not been fixed yet. Wikidata is edited by volunteers: a summit appears here once someone has added it with a date. Read {ago(state.file.fetchedAt)}.</p>
    </>
  );
}

function TreatyList() {
  const state = useNewsFile<TreatiesFile>("treaties.json");
  const [action, setAction] = useState<(typeof ACTIONS)[number] | "">("");
  const [limit, setLimit] = useState(PAGE);
  if (state.status === "loading") return <p className="hint">Loading treaty actions…</p>;
  if (state.status === "error") return <p className="error">The treaty actions could not be loaded ({state.message}).</p>;
  const list = state.file.notifications.filter((n) => !action || n.action === action);
  return (
    <section className="council">
      <div className="seg-toggle" role="group" aria-label="Action">
        <button aria-pressed={action === ""} onClick={() => setAction("")}>All actions</button>
        {ACTIONS.map((a) => <button key={a} aria-pressed={action === a} onClick={() => setAction(a)}>{a}s</button>)}
      </div>
      <ol className="compact-list">
        {list.slice(0, limit).map((n) => (
          <li key={n.id}>
            <span className="sx-head"><b>{n.participant}</b><span className="hint">{n.action} · {shortDate(n.date)}</span></span>
            <a className="compare-title" href={n.url} target="_blank" rel="noreferrer">{n.treaty}</a>
            <span className="hint">Depositary notification {n.id} · treaty {n.ref}</span>
          </li>
        ))}
      </ol>
      {list.length > limit && <button className="btn ghost small" onClick={() => setLimit(limit + PAGE)}>Show {Math.min(PAGE, list.length - limit)} more</button>}
      <p className="hint">The UN shows only its newest notifications, so this list grows with every hourly check and keeps the last {state.file.notifications.length} actions.</p>
    </section>
  );
}
