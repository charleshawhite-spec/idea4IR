import { useMemo, useState } from "react";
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
import type { Outlet, Story } from "../types";

const ALL_CODES = COUNTRIES.map((c) => c.code);
const PAGE = 10;
type Tab = "blind" | "state" | "reading";
const SIDES: Blindspot[] = ["left-only", "right-only", "state-only"];

/** Blindspots across all of today's news, state media framing, and the balance of what this reader has opened. */
export function Balance() {
  const news = useNews();
  const [tab, setTab] = useState<Tab>("blind");
  const stories = useMemo(() => (news.status === "ready" ? hydrateStories(news.news, ALL_CODES) : []), [news]);
  return (
    <div className="stack">
      <div className="page-head">
        <h1>Balance</h1>
        <p className="hint">What one side of the press is missing, how state media tell it, and what you read. Lean labels are this site's estimates (see Sources).</p>
      </div>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "blind"} onClick={() => setTab("blind")}>Blindspots</button>
        <button role="tab" aria-selected={tab === "state"} onClick={() => setTab("state")}>State media</button>
        <button role="tab" aria-selected={tab === "reading"} onClick={() => setTab("reading")}>Your reading</button>
      </div>
      {tab !== "reading" && news.status === "loading" && <p className="hint">Loading the news…</p>}
      {tab !== "reading" && news.status === "error" && <p className="error">The news could not be loaded ({news.message}).</p>}
      {tab === "blind" && news.status === "ready" && <Blindspots stories={stories} />}
      {tab === "state" && news.status === "ready" && <StateMediaCompare stories={stories} />}
      {tab === "reading" && <MyReading />}
    </div>
  );
}

function Blindspots({ stories }: { stories: Story[] }) {
  const [side, setSide] = useState<Blindspot>("left-only");
  const [limit, setLimit] = useState(PAGE);
  const groups = useMemo(() => {
    // A story naming two countries appears once per country; show it once.
    const unique = stories.filter((s, i) => stories.findIndex((x) => x.articles[0]!.id === s.articles[0]!.id) === i);
    return new Map(SIDES.map((b) => [b, unique.filter((s) => blindspotOf(s) === b).sort((x, y) => y.outlets.length - x.outlets.length || latest(y).localeCompare(latest(x)))]));
  }, [stories]);
  const list = groups.get(side)!;
  return (
    <section className="council">
      <div className="seg-toggle" role="group" aria-label="Side">
        {SIDES.map((b) => (
          <button key={b} aria-pressed={side === b} onClick={() => { setSide(b); setLimit(PAGE); }}>
            {BLINDSPOT_LABEL[b]} ({groups.get(b)!.length})
          </button>
        ))}
      </div>
      {list.length === 0 ? <p className="hint">None right now.</p> : (
        <ol className="compact-list">
          {list.slice(0, limit).map((s) => (
            <li key={s.id}>
              <Headline a={s.articles[0]!} className="compare-title" />
              <span className="hint">{s.country.name} · {ago(latest(s))} · {outletLine(s, 3)}</span>
            </li>
          ))}
        </ol>
      )}
      {list.length > limit && <button className="btn ghost small" onClick={() => setLimit(limit + PAGE)}>Show {Math.min(PAGE, list.length - limit)} more</button>}
      <details className="how">
        <summary>How blindspots are found</summary>
        <p className="hint">A story is listed when at least three outlets reported it and none from the other side of the lean scale did, or when only state-aligned outlets reported it. Our list has more left-leaning than right-leaning outlets, so "Right only" is usually short.</p>
      </details>
    </section>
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
      <p className="hint">Articles you opened here in the last 30 days. Kept only in this browser, never sent anywhere.</p>
      {recent.length === 0 ? <p className="hint">You have not opened any articles yet. Click a headline anywhere on the site and it will count here.</p> : (
        <>
          <LeanMix outlets={outlets} context="read" />
          <dl className="kpis">
            <div><dt>Articles</dt><dd>{recent.length}</dd></div>
            <div><dt>Outlets</dt><dd>{new Set(outlets.map((o) => o.id)).size}</dd></div>
            <div><dt>Private</dt><dd>{share((o) => o.ownership === "Private")}</dd></div>
            <div><dt>Public or state</dt><dd>{share((o) => o.ownership === "Public media" || o.ownership === "State-controlled")}</dd></div>
            <div><dt>High reliability</dt><dd>{share((o) => o.reliability === "High")}</dd></div>
          </dl>
          <p className="hint">Most read: {top.map(([name, n]) => `${name} (${n})`).join(", ")}.</p>
          <div className="row"><button className="btn ghost small" onClick={() => { if (confirm("Clear your reading history on this device?")) clearHistory(); }}>Clear my reading history</button></div>
        </>
      )}
    </section>
  );
}
