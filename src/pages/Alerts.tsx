import { useState } from "react";
import { SaveClip } from "../components/SaveClip";
import { EconomyLine } from "../components/EconomyLine";
import { Tr } from "../components/Tr";
import { Composer } from "../components/Composer";
import { LeanMix } from "../components/Lean";
import { AddAction } from "../components/Actions";
import { AiSummary, ArticleRow, CompareHeadlines, Headline, Coverage, StoryBalance, StoryImage } from "../components/StoryParts";
import { blindspotOf } from "../lib/balance";
import { ago } from "../components/ui";
import { WorldMap } from "../components/WorldMap";
import { country } from "../lib/countries";
import { useT } from "../lib/i18n";
import { useBrief } from "../lib/news";
import { focusScore, keywordHits, matchingFocus, type Ranked } from "../lib/relevance";
import { latest, outletLine } from "../lib/stories";
import { useProfile, useStore } from "../lib/store";
import type { Story } from "../types";

const OTHER_LIMIT = 25;
const MOST_REPORTED_LIMIT = 40;
const STRIP_LIMIT = 24;

export function Alerts() {
  const profile = useProfile();
  const t = useT();
  const brief = useBrief();
  const first = country(profile.watch[0]!).name;

  return (
    <div className="stack">
      <div className="page-head">
        <h1>{t("alerts.title")}</h1>
        {brief.status === "ready" && (
          <p className="hint">Collected {new Date(brief.news.fetchedAt).toLocaleString(document.documentElement.lang, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })} from {(brief.news.outlets ?? brief.news.feeds).toLocaleString()} outlets · {t("alerts.count", { n: brief.ranked.filter((r) => r.score > 0).length, total: brief.ranked.length })}</p>
        )}
      </div>
      <Composer example={`For example: warn me about protests or elections in ${first}`} />
      {brief.status === "loading" && <p className="hint">Loading today's news…</p>}
      {brief.status === "error" && <p className="error">Today's news could not be loaded ({brief.message}). When running locally, run <code>npm run news</code> first.</p>}
      {brief.status === "ready" && <Brief ranked={brief.ranked} />}
    </div>
  );
}

function Brief({ ranked }: { ranked: Ranked[] }) {
  const profile = useProfile();
  const t = useT();
  const { focus, updateFocus, read, markRead } = useStore();
  const [filter, setFilter] = useState<string | null>(null);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const shown = ranked.filter((r) => (!filter || r.story.country.code === filter) && (!unreadOnly || !read.includes(r.story.id)));
  const [selectedId, setSelectedId] = useState<string | null>(ranked[0]?.story.id ?? null);
  const selected = (shown.find((r) => r.story.id === selectedId) ?? shown[0])?.story;
  const noFocus = !focus.some((f) => f.on);
  const matching = noFocus ? shown.slice(0, MOST_REPORTED_LIMIT) : shown.filter((r) => r.score > 0);
  const other = noFocus ? [] : shown.filter((r) => r.score === 0).slice(0, OTHER_LIMIT);
  const countOf = (code: string) => ranked.filter((r) => r.story.country.code === code).length;
  // Observers watch all 195 countries: show only the ones most in today's news.
  const stripCodes = profile.kind === "observer"
    ? profile.watch.filter((code) => countOf(code) > 0).sort((a, b) => countOf(b) - countOf(a)).slice(0, STRIP_LIMIT)
    : profile.watch;
  const select = (id: string) => {
    setSelectedId(id);
    markRead(id);
    // On narrow screens the story opens below the list, so bring it into view.
    if (window.matchMedia("(max-width: 900px)").matches) requestAnimationFrame(() => document.querySelector(".detail")?.scrollIntoView({ behavior: "smooth" }));
  };

  return (
    <>
      <div>
        <div className="list-head"><span className="label">{t("alerts.focus")}</span><a href="#focus" className="hint">{t("alerts.edit")}</a></div>
        <div className="strip">
          {focus.map((f) => (
            <button key={f.id} className="cty" aria-pressed={f.on} onClick={() => updateFocus(f.id, { on: !f.on })} title={f.on ? "Switch off" : "Switch on"}>
              <span>{f.name}</span><span className="mono">{ranked.filter((r) => focusScore(r.story, f) > 0).length}</span>
            </button>
          ))}
          {focus.length === 0 && <span className="hint">None yet. Add one above.</span>}
        </div>
      </div>

      <div>
        <div className="list-head"><span className="label">{profile.kind === "observer" ? "Countries most in today's news" : t("alerts.watchlist", { n: profile.watch.length })}</span>
          {filter && <button className="btn ghost small" onClick={() => setFilter(null)}>Show all countries</button>}
        </div>
        <WorldMap compact counts={Object.fromEntries(profile.watch.map((code) => [code, countOf(code)]))} unit={["story", "stories"]} selected={filter} onSelect={(code) => setFilter(filter === code ? null : code)} />
        <div className="strip">
          {stripCodes.map((code) => (
            <button key={code} className="cty" aria-pressed={filter === code} onClick={() => setFilter(filter === code ? null : code)}>
              <span>{country(code).name}</span><span className="mono">{countOf(code)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid">
        <div className="list">
          <div className="list-head"><span className="label">{noFocus ? "Most reported" : t("alerts.ranked")}</span>
            <label className="toggle"><input type="checkbox" id="unread" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} /> {t("alerts.unread")}</label>
          </div>
          {matching.map((r) => <StoryRow key={r.story.id} r={r} selected={selected?.id === r.story.id} onSelect={select} unread={!read.includes(r.story.id)} />)}
          {matching.length === 0 && !noFocus && <p className="hint">Nothing in today's news matches your focus areas.</p>}
          {other.length > 0 && <div className="list-head sep"><span className="label">{t("alerts.other")}</span></div>}
          {other.map((r) => <StoryRow key={r.story.id} r={r} selected={selected?.id === r.story.id} onSelect={select} unread={!read.includes(r.story.id)} dim />)}
          {shown.length === 0 && <p className="hint">No news today names {filter ? country(filter).name : "your watched countries"}.</p>}
        </div>
        {selected && <Detail story={selected} />}
      </div>
    </>
  );
}

function StoryRow({ r, selected, onSelect, unread, dim = false }: { r: Ranked; selected: boolean; onSelect: (id: string) => void; unread: boolean; dim?: boolean }) {
  const s = r.story;
  return (
    <button className={`alert${s.outlets.length >= 2 ? " lv-priority" : ""}${dim ? " dim" : ""}${unread ? " unread" : ""}`} aria-current={selected} onClick={() => onSelect(s.id)}>
      <span className="meta"><Coverage story={s} />{blindspotOf(s) && <span className="pill p-blind">Blindspot</span>}<span>{s.country.name}</span>{s.topic && <span>· {s.topic}</span>}<span className="rel">{ago(latest(s))}</span></span>
      <span className="ttl"><Tr text={s.articles[0]!.title} /></span>
      <span className="srcline">{outletLine(s)}</span>
    </button>
  );
}

function Detail({ story: s }: { story: Story }) {
  const t = useT();
  const { focus } = useStore();
  const matched = matchingFocus(s, focus);
  return (
    <article className="detail" aria-live="polite">
      <div className="d-head">
        <div className="meta"><Coverage story={s} /><span>{s.country.name}{s.topic ? ` · ${s.topic}` : ""} · {ago(latest(s))}</span></div>
        <h2><Headline a={s.articles[0]!} className="plain-link" /></h2>
        <AiSummary story={s} />
        <StoryImage story={s} size="large" />
        <div className="row"><SaveClip clip={{ kind: "article", title: s.articles[0]!.title, url: s.articles[0]!.url, meta: `${s.country.name} · reported by ${s.outlets.map((o) => o.name).join(", ")}` }} /></div>
      </div>

      <section className="blk">
        <h3>Who reported it</h3>
        <LeanMix outlets={s.outlets} context="story" />
        <p className="hint">{s.outlets.length >= 2 ? `Reported by ${s.outlets.length} independent outlets.` : "Only one outlet in our list has reported this so far."} Lean labels are rough estimates, see Sources.</p>
        <StoryBalance story={s} />
      </section>

      {s.outlets.length >= 2 && (
        <section className="blk">
          <h3>Compare the headlines</h3>
          <CompareHeadlines story={s} />
        </section>
      )}

      <section className="blk">
        <h3>Why it is in your brief</h3>
        {matched.length ? (
          <ul className="plain">{matched.map((f) => <li key={f.id}><b>{f.name}</b>: mentions {keywordHits(s, f).map((k) => `“${k}”`).join(", ")}</li>)}</ul>
        ) : (
          <p className="hint">It names {s.country.name}, which you watch, but matches none of your focus areas.</p>
        )}
      </section>

      <EconomyLine story={s} />

      <section className="blk">
        <h3>Your next steps</h3>
        <AddAction story={s} />
      </section>

      <section className="blk">
        <h3>{t("detail.evidence")} ({s.articles.length})</h3>
        <ol className="articles">{s.articles.map((a) => <ArticleRow key={a.id} a={a} />)}</ol>
      </section>
    </article>
  );
}
