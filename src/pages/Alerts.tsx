import { useState } from "react";
import { Composer } from "../components/Composer";
import { LevelPill, SamplePill, StatusPill, dateLabel } from "../components/ui";
import { country } from "../lib/countries";
import { focusScore, matchingFocus, type Ranked } from "../lib/relevance";
import { useRankedAlerts } from "../lib/useAlerts";
import { useT } from "../lib/i18n";
import { useProfile, useStore } from "../lib/store";
import type { Alert } from "../types";

export function Alerts() {
  const profile = useProfile();
  const { focus, updateFocus, read, markRead } = useStore();
  const t = useT();
  const ranked = useRankedAlerts();
  const [filter, setFilter] = useState<string | null>(null);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const shown = ranked.filter((r) => (!filter || r.alert.country.code === filter) && (!unreadOnly || !read.includes(r.alert.id)));
  const [selectedId, setSelectedId] = useState(ranked[0]!.alert.id);
  const selected = (shown.find((r) => r.alert.id === selectedId) ?? shown[0])?.alert;
  const matching = shown.filter((r) => r.score > 0);
  const other = shown.filter((r) => r.score === 0);
  const first = country(profile.watch[0]!).name;
  const select = (id: string) => {
    setSelectedId(id);
    markRead(id);
  };

  return (
    <div className="stack">
      <div className="page-head">
        <h1>{t("alerts.title")}</h1>
        <p className="hint">{new Date().toLocaleDateString(document.documentElement.lang, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · {t("alerts.count", { n: matching.length, total: shown.length })}</p>
      </div>
      <Composer example={`For example: warn me about protests or strikes in ${first}`} />

      <div>
        <div className="list-head"><span className="label">{t("alerts.focus")}</span><a href="#focus" className="hint">{t("alerts.edit")}</a></div>
        <div className="strip">
          {focus.map((f) => (
            <button key={f.id} className="cty" aria-pressed={f.on} onClick={() => updateFocus(f.id, { on: !f.on })} title={f.on ? "Switch off" : "Switch on"}>
              <span>{f.name}</span>
              <span className="mono">{ranked.filter((r) => focusScore(r.alert, f) > 0).length}</span>
            </button>
          ))}
          {focus.length === 0 && <span className="hint">None yet. Add one above.</span>}
        </div>
      </div>

      <div>
        <div className="list-head"><span className="label">{t("alerts.watchlist", { n: profile.watch.length })}</span>
          {filter && <button className="btn ghost small" onClick={() => setFilter(null)}>Show all countries</button>}
        </div>
        <div className="strip">
          {profile.watch.map((code) => {
            const n = ranked.filter((r) => r.alert.country.code === code && r.score > 0).length;
            return (
              <button key={code} className="cty" aria-pressed={filter === code} onClick={() => setFilter(filter === code ? null : code)}>
                <span>{country(code).name}</span>
                <span className="mono">{n}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid">
        <div className="list">
          <div className="list-head"><span className="label">{t("alerts.ranked")}</span>
            <label className="toggle"><input type="checkbox" id="unread" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} /> {t("alerts.unread")}</label></div>
          {matching.map((r) => <AlertCard key={r.alert.id} r={r} selected={selected?.id === r.alert.id} onSelect={select} unread={!read.includes(r.alert.id)} />)}
          {matching.length === 0 && <p className="hint">Nothing here matches your focus areas.</p>}
          {other.length > 0 && <div className="list-head sep"><span className="label">{t("alerts.other")}</span></div>}
          {other.map((r) => <AlertCard key={r.alert.id} r={r} selected={selected?.id === r.alert.id} onSelect={select} unread={!read.includes(r.alert.id)} dim />)}
        </div>
        {selected ? <Detail alert={selected} focusNames={matchingFocus(selected, focus).map((f) => f.name)} /> : <p className="hint">No alerts for this country.</p>}
      </div>
    </div>
  );
}

function AlertCard({ r, selected, onSelect, unread, dim = false }: { r: Ranked; selected: boolean; onSelect: (id: string) => void; unread: boolean; dim?: boolean }) {
  const a = r.alert;
  return (
    <button className={`alert lv-${a.level}${dim ? " dim" : ""}${unread ? " unread" : ""}`} aria-current={selected} onClick={() => onSelect(a.id)}>
      <span className="meta"><SamplePill /><LevelPill level={a.level} /><span>{a.country.name}</span><span>· {a.topic}</span>{r.score > 0 && <span className="rel">relevance {r.score}</span>}</span>
      <span className="ttl">{a.title}</span>
      <span className="srcline">{a.evidence.length} sources · {dateLabel(Math.min(...a.evidence.map((e) => e.daysAgo)))}</span>
    </button>
  );
}

function Detail({ alert: a, focusNames }: { alert: Alert; focusNames: string[] }) {
  const t = useT();
  const { saved, toggleSaved } = useStore();
  const isSaved = saved.includes(a.id);
  return (
    <article className="detail" aria-live="polite">
      <div className="d-head">
        <div className="meta"><SamplePill /><LevelPill level={a.level} /><span>{a.country.name} · {a.topic}</span></div>
        <h2>{a.title}</h2>
        <p className="summary">{a.summary}</p>
        <p className="hint">Sample scenario made up to show the format. It did not happen.</p>
        <div className="row"><button className={`btn small${isSaved ? "" : " ghost"}`} aria-pressed={isSaved} onClick={() => toggleSaved(a.id)}>{isSaved ? t("detail.unsave") : t("detail.save")}</button></div>
      </div>

      <section className="blk">
        <h3>{t("detail.changed")}</h3>
        <div className="pair">
          <div><span className="lab">Before</span>{a.before}</div>
          <div className="now"><span className="lab">Now</span>{a.now}</div>
        </div>
      </section>

      <section className="blk">
        <h3>{t("detail.claims")}</h3>
        <ul className="claims">
          {a.claims.map((c) => (
            <li key={c.text}>
              <span>{c.text}</span>
              <StatusPill status={c.status} />
              <span className="refs">
                {c.refs.map((n) => <a key={n} className="cite" href={`#ev-${a.id}-${n}`} onClick={(e) => { e.preventDefault(); document.getElementById(`ev-${a.id}-${n}`)?.scrollIntoView({ behavior: "smooth", block: "center" }); }}>[{n}]</a>)}
                {c.note && <span>{c.note}</span>}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="blk">
        <h3>{t("detail.evidence")}</h3>
        {a.evidence.map((e, i) => (
          <div key={i} id={`ev-${a.id}-${i + 1}`} className="ev">
            <div className="top"><span className="num">[{i + 1}]</span><b>{e.source}</b><span className="hint">{dateLabel(e.daysAgo)} · sample item</span></div>
            <p>{e.text}</p>
          </div>
        ))}
      </section>

      <section className="blk">
        <h3>{t("detail.meaning")}</h3>
        <p>{a.impact}</p>
        <p className="hint">{focusNames.length ? `Matches your focus areas: ${focusNames.join("; ")}.` : "Matches none of your focus areas."}</p>
      </section>

      <section className="blk">
        <h3>{t("detail.confidence")}</h3>
        <div className="conf">
          <span className="meter" aria-label={`Confidence ${a.confidence} of 3`}>{[1, 2, 3].map((n) => <i key={n} className={n <= a.confidence ? "on" : ""} />)}</span>
          <span>{a.confidenceNote}</span>
        </div>
      </section>

      <section className="blk">
        <h3>{t("detail.next")}</h3>
        <ol className="steps">{a.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      </section>
    </article>
  );
}
