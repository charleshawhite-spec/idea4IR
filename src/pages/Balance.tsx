import { useMemo } from "react";
import { LeanMix } from "../components/Lean";
import { StateMediaCompare } from "../components/StateMedia";
import { Headline } from "../components/StoryParts";
import { ago } from "../components/ui";
import { COUNTRIES } from "../data/countries";
import { BLINDSPOT_LABEL, blindspotOf, type Blindspot } from "../lib/balance";
import { useNews } from "../lib/news";
import { outlet } from "../lib/outlets";
import { hydrateStories, latest, outletLine } from "../lib/stories";
import { useStore } from "../lib/store";
import type { Outlet } from "../types";

const ALL_CODES = COUNTRIES.map((c) => c.code);
const PER_GROUP = 12;

/** Blindspots across all of today's news, and the balance of what this reader has opened. */
export function Balance() {
  const news = useNews();
  const stories = useMemo(() => (news.status === "ready" ? hydrateStories(news.news, ALL_CODES) : []), [news]);
  const groups = (["left-only", "right-only", "state-only"] as Blindspot[]).map((b) => ({
    b,
    // A story naming two countries appears once per country; show it once.
    list: stories.filter((s, i) => blindspotOf(s) === b && stories.findIndex((x) => x.articles[0]!.id === s.articles[0]!.id) === i).sort((x, y) => y.outlets.length - x.outlets.length || latest(y).localeCompare(latest(x))),
  }));
  return (
    <div className="stack">
      <div className="page-head">
        <h1>Balance</h1>
        <p className="hint">Stories only one side is covering, how state media tell the news, and how balanced your own reading is. Lean labels are this site's rough estimates for each outlet; see Sources.</p>
      </div>
      <section className="council">
        <h2>Blindspots</h2>
        <p className="hint">A story is listed when at least three outlets reported it and none from the other side of the lean scale did, or when only state-aligned outlets reported it. The sides are uneven: our list has more left-leaning than right-leaning outlets, so the second column is usually short.</p>
        {news.status === "loading" && <p className="hint">Loading the news…</p>}
        {news.status === "error" && <p className="error">The news could not be loaded ({news.message}).</p>}
        {news.status === "ready" && (
          <div className="blind-grid">
            {groups.map(({ b, list }) => (
              <div key={b} className={`blind-col blind-${b}`}>
                <h3>{BLINDSPOT_LABEL[b]} <span className="hint">({list.length})</span></h3>
                {list.length === 0 ? <p className="hint">None right now.</p> : (
                  <ol className="blind-list">
                    {list.slice(0, PER_GROUP).map((s) => (
                      <li key={s.id}>
                        <span className="label">{s.country.name} · {ago(latest(s))}</span>
                        <Headline a={s.articles[0]!} className="compare-title" />
                        <span className="hint">{outletLine(s)}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
      {news.status === "ready" && <StateMediaCompare stories={stories} />}
      <MyReading />
    </div>
  );
}

function MyReading() {
  const { history, clearHistory } = useStore();
  const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString();
  const recent = history.filter((h) => h.at >= monthAgo);
  const outlets: Outlet[] = recent.map((h) => outlet(h.outlet));
  const share = (pred: (o: Outlet) => boolean) => `${Math.round((outlets.filter(pred).length / outlets.length) * 100)}%`;
  const top = [...outlets.reduce((m, o) => m.set(o.name, (m.get(o.name) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]).slice(0, 6);
  return (
    <section className="council">
      <h2>Your reading</h2>
      <p className="hint">Every article you open on this site in the last 30 days. This history is kept only in this browser and is never sent anywhere.</p>
      {recent.length === 0 ? <p className="hint">You have not opened any articles yet. Click a headline anywhere on the site and it will count here.</p> : (
        <>
          <LeanMix outlets={outlets} context="read" />
          <dl className="kpis">
            <div><dt>Articles opened</dt><dd>{recent.length}</dd><span className="hint">last 30 days</span></div>
            <div><dt>Different outlets</dt><dd>{new Set(outlets.map((o) => o.id)).size}</dd><span className="hint">of {recent.length} articles</span></div>
            <div><dt>Privately owned</dt><dd>{share((o) => o.ownership === "Private")}</dd><span className="hint">of what you opened</span></div>
            <div><dt>Public or state media</dt><dd>{share((o) => o.ownership === "Public media" || o.ownership === "State-controlled")}</dd><span className="hint">of what you opened</span></div>
            <div><dt>High reliability</dt><dd>{share((o) => o.reliability === "High")}</dd><span className="hint">of what you opened</span></div>
          </dl>
          <p className="hint">Most read: {top.map(([name, n]) => `${name} (${n})`).join(", ")}.</p>
          <div className="row"><button className="btn ghost small" onClick={() => { if (confirm("Clear your reading history on this device?")) clearHistory(); }}>Clear my reading history</button></div>
        </>
      )}
    </section>
  );
}
