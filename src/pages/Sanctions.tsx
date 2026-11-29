import { useEffect, useState } from "react";
import { ago } from "../components/ui";
import { outlet } from "../lib/outlets";
import type { SanctionsFile, SanctionsList } from "../types";

type State = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; file: SanctionsFile };
type Tab = "news" | "recent" | "lists";
const PAGE = 15;
const SHORT: Record<SanctionsList, string> = { ofac: "US", un: "UN", eu: "EU", uk: "UK" };
const TYPE = { person: "Person", entity: "Organisation", vessel: "Ship" };
const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(document.documentElement.lang, { day: "numeric", month: "short", year: "numeric" });

export function useSanctions(): State {
  const [state, setState] = useState<State>({ status: "loading" });
  useEffect(() => {
    fetch("news/sanctions.json", { cache: "no-cache" })
      .then((r) => {
        if (!r.ok) throw new Error(`news/sanctions.json returned ${r.status}`);
        return r.json() as Promise<SanctionsFile>;
      })
      .then((file) => setState({ status: "ready", file }), (e: Error) => setState({ status: "error", message: e.message }));
  }, []);
  return state;
}

/** Names on the US, UN, EU and UK sanctions lists that appear in the news, and who was listed recently. */
export function Sanctions() {
  const state = useSanctions();
  const [tab, setTab] = useState<Tab>("news");
  return (
    <div className="stack">
      <div className="page-head">
        <h1>Sanctions</h1>
        <p className="hint">People, organisations and ships on the US, UN, EU and UK sanctions lists that today's news names. Matched by name only, so check before relying on a match.{state.status === "ready" && ` Lists read ${ago(state.file.fetchedAt)}.`}</p>
      </div>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "news"} onClick={() => setTab("news")}>In the news{state.status === "ready" && ` (${state.file.matches.length})`}</button>
        <button role="tab" aria-selected={tab === "recent"} onClick={() => setTab("recent")}>Newly listed{state.status === "ready" && ` (${state.file.recent.length})`}</button>
        <button role="tab" aria-selected={tab === "lists"} onClick={() => setTab("lists")}>The lists</button>
      </div>
      {state.status === "loading" && <p className="hint">Loading the sanctions lists…</p>}
      {state.status === "error" && <p className="error">The sanctions data could not be loaded ({state.message}).</p>}
      {state.status === "ready" && tab === "news" && <InTheNews file={state.file} />}
      {state.status === "ready" && tab === "recent" && <Recent file={state.file} />}
      {state.status === "ready" && tab === "lists" && <Lists file={state.file} />}
    </div>
  );
}

function InTheNews({ file }: { file: SanctionsFile }) {
  const [highOnly, setHighOnly] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const list = file.matches.filter((m) => !highOnly || m.confidence === "high");
  return (
    <section className="council">
      <div className="seg-toggle" role="group" aria-label="Confidence">
        <button aria-pressed={!highOnly} onClick={() => setHighOnly(false)}>All matches</button>
        <button aria-pressed={highOnly} onClick={() => setHighOnly(true)}>High confidence only</button>
      </div>
      {list.length === 0 ? <p className="hint">No listed name in the news right now.</p> : (
        <ol className="compact-list">
          {list.slice(0, limit).map((m) => {
            const [first, ...more] = m.articles;
            return (
              <li key={m.name}>
                <span className="sx-head">
                  <b>{m.name}</b>
                  <span className="hint">{TYPE[m.type]}</span>
                  <span className={`pill ${m.confidence === "high" ? "p-high" : "p-line"}`} title={m.confidence === "high" ? "The full name has three or more distinctive words" : "A two-word name: it may belong to someone else"}>{m.confidence === "high" ? "High" : "Medium"}</span>
                  <span className="sx-lists">{[...new Set(m.lists.map((l) => l.list))].map((l) => <abbr key={l} title={file.lists[l].name} className="sx-list">{SHORT[l]}</abbr>)}</span>
                </span>
                <a className="compare-title" href={first!.url} target="_blank" rel="noreferrer">{first!.title}</a>
                <span className="hint">{outlet(first!.outlet).name} · {ago(first!.published)}{more.length > 0 && ` · and ${more.length} more article${more.length > 1 ? "s" : ""}`}</span>
                <details className="how">
                  <summary>Listing details</summary>
                  <ul className="sx-detail">
                    {m.also.length > 0 && <li>Also named as {m.also.join(", ")}</li>}
                    {m.lists.map((l) => <li key={`${l.list}${l.ref}`}>{file.lists[l.list].name}: {l.program || "programme not given"}{l.listed && `, listed ${day(l.listed)}`} (ref. {l.ref})</li>)}
                    {more.map((a) => <li key={a.id}><a href={a.url} target="_blank" rel="noreferrer">{a.title}</a> <span className="hint">{outlet(a.outlet).name}</span></li>)}
                  </ul>
                </details>
              </li>
            );
          })}
        </ol>
      )}
      {list.length > limit && <button className="btn ghost small" onClick={() => setLimit(limit + PAGE)}>Show {Math.min(PAGE, list.length - limit)} more</button>}
      <details className="how">
        <summary>How names are matched</summary>
        <p className="hint">Every hour the full lists are downloaded and each name (and alias) is looked for, word for word, in the headlines and summaries of the last three days. Single-word names are skipped, organisation names made only of generic words ("Ministry of Defence") are skipped, and a ship counts only when the article calls it a ship, tanker or vessel just before its name. High confidence means three or more distinctive words; medium means two, which a different person or company can share.</p>
      </details>
    </section>
  );
}

function Recent({ file }: { file: SanctionsFile }) {
  const [limit, setLimit] = useState(PAGE);
  return (
    <section className="council">
      <p className="hint">Records the EU, UK and UN added in the last 30 days, newest first. OFAC does not publish listing dates in its download.</p>
      <ol className="compact-list">
        {file.recent.slice(0, limit).map((r) => (
          <li key={`${r.list}${r.ref}`}>
            <span className="sx-head"><b>{r.name}</b><span className="hint">{TYPE[r.type]}</span><abbr title={file.lists[r.list].name} className="sx-list">{SHORT[r.list]}</abbr></span>
            <span className="hint">{day(r.listed!)} · {r.program}</span>
          </li>
        ))}
      </ol>
      {file.recent.length > limit && <button className="btn ghost small" onClick={() => setLimit(limit + PAGE)}>Show {Math.min(PAGE, file.recent.length - limit)} more</button>}
    </section>
  );
}

function Lists({ file }: { file: SanctionsFile }) {
  return (
    <section className="council">
      <table className="sx-table">
        <thead><tr><th>List</th><th>Records</th></tr></thead>
        <tbody>
          {(Object.keys(file.lists) as SanctionsList[]).map((l) => (
            <tr key={l}><td><a href={file.lists[l].page} target="_blank" rel="noreferrer">{file.lists[l].name}</a></td><td>{file.lists[l].records.toLocaleString()}</td></tr>
          ))}
        </tbody>
      </table>
      <p className="hint">All four are free public downloads, read in full every hour. A match here is a lead to check against the official list, not a legal finding.</p>
    </section>
  );
}
