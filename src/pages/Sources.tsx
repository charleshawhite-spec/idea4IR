import { CATALOGUE } from "../data/catalogue";
import { useProfile, useStore } from "../lib/store";

export function Sources() {
  const profile = useProfile();
  const { focus } = useStore();
  const own = focus.flatMap((f) => f.sources.map((s) => ({ ...s, focus: f.name })));
  return (
    <div className="stack">
      <div>
        <h1>Sources</h1>
        <p className="hint">Real public sources a full version would read, plus the official channels and local press of your {profile.watch.length} watched countries, plus anything you add. In this prototype nothing is fetched yet.</p>
      </div>
      <div className="tbl">
        <table>
          <thead><tr><th>Source</th><th>Type</th><th>Reliability</th><th>Covers</th></tr></thead>
          <tbody>
            {CATALOGUE.map((s) => (
              <tr key={s.name}>
                <td><a href={s.url} target="_blank" rel="noreferrer">{s.name}</a><br /><span className="url">{s.url.replace("https://", "")}</span></td>
                <td>{s.type}</td>
                <td><span className={`pill ${s.reliability === "High" ? "p-pos" : "p-med"}`}>{s.reliability}</span><br /><span className="hint">{s.note}</span></td>
                <td>{s.covers}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div>
        <h2 className="h2">Added by you</h2>
        {own.length === 0 ? (
          <p className="hint">None yet. Add sources on the <a href="#focus">Focus areas</a> page.</p>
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
      </div>
    </div>
  );
}
