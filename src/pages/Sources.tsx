import { LeanMix, LeanScale } from "../components/Lean";
import { SaveClip } from "../components/SaveClip";
import { CATALOGUE } from "../data/catalogue";
import { READ_HOURLY, outlet, recommendFor } from "../lib/outlets";
import { useT } from "../lib/i18n";
import { useProfile, useStore } from "../lib/store";

const REL_CLASS = { High: "p-pos", Mixed: "p-med", Low: "p-high", "Not rated": "p-line" } as const;

export function Sources() {
  const profile = useProfile();
  const t = useT();
  const { focus, followed, toggleFollow } = useStore();
  const recs = recommendFor(profile.watch);
  const own = focus.flatMap((f) => f.sources.map((s) => ({ ...s, focus: f.name })));

  return (
    <div className="stack">
      <div className="page-head">
        <h1>{t("sources.title")}</h1>
        <p className="hint">Outlets marked “Read every few minutes” feed your brief. Follow outlets to see how your mix leans.</p>
      </div>

      <section className="panel">
        <h2 className="h2">Your news mix</h2>
        {followed.length === 0 ? (
          <p className="hint">You don't follow any outlets yet. Pick some from the recommendations below to see how your mix leans.</p>
        ) : (
          <LeanMix outlets={followed.map(outlet)} />
        )}
        <p className="fine-print">Lean labels are rough estimates made for this prototype. They are not verified ratings and do not come from any rating service. Ownership is public information.</p>
      </section>

      <section>
        <h2 className="h2">Recommended for your watchlist</h2>
        <div className="tbl">
          <table>
            <thead><tr><th>Outlet</th><th>Covers</th><th>Lean (estimate)</th><th>Ownership</th><th>Reliability</th><th></th></tr></thead>
            <tbody>
              {recs.map(({ outlet: o, why }) => (
                <tr key={o.id}>
                  <td><a href={o.url} target="_blank" rel="noreferrer">{o.name}</a>{READ_HOURLY.has(o.id) && <span className="read-hourly">Read every few minutes</span>}<br /><span className="hint">{o.note}</span></td>
                  <td>{why}</td>
                  <td><LeanScale lean={o.lean} /></td>
                  <td>{o.ownership}</td>
                  <td><span className={`pill ${REL_CLASS[o.reliability]}`}>{o.reliability}</span></td>
                  <td><button className={`btn small${followed.includes(o.id) ? "" : " ghost"}`} aria-pressed={followed.includes(o.id)} onClick={() => toggleFollow(o.id)}>{followed.includes(o.id) ? "Following" : "Follow"}</button><br /><SaveClip clip={{ kind: "source", title: o.name, url: o.url, meta: o.note }} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="h2">Records and data</h2>
        <p className="hint" style={{ marginBottom: 10 }}>Primary records and datasets for checking stories. Not read automatically yet, and not rated for lean.</p>
        <div className="tbl">
          <table>
            <thead><tr><th>Source</th><th>Type</th><th>Reliability</th><th>Covers</th></tr></thead>
            <tbody>
              {CATALOGUE.map((s) => (
                <tr key={s.name}>
                  <td><a href={s.url} target="_blank" rel="noreferrer">{s.name}</a><br /><span className="hint">{s.note}</span></td>
                  <td>{s.type}</td>
                  <td><span className={`pill ${REL_CLASS[s.reliability]}`}>{s.reliability}</span></td>
                  <td>{s.covers}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="h2">Added by you</h2>
        {own.length === 0 ? (
          <p className="hint">None yet. Add sources on the <a href="#focus">Focus areas</a> page. They are listed here but not read automatically yet.</p>
        ) : (
          <div className="tbl">
            <table>
              <thead><tr><th>Source</th><th>Type</th><th>Reliability</th><th>Focus area</th></tr></thead>
              <tbody>
                {own.map((s, i) => (
                  <tr key={i}><td>{s.name}<br /><span className="url">{s.url}</span></td><td>{s.type}</td><td><span className="pill p-line">Not rated yet</span></td><td>{s.focus}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
