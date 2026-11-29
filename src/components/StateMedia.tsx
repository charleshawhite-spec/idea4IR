import { useMemo, useState } from "react";
import { STATE_MEDIA } from "../data/stateMedia";
import { country } from "../lib/countries";
import { outlet } from "../lib/outlets";
import type { Article, Story } from "../types";
import { Headline } from "./StoryParts";
import { ago } from "./ui";

const PAGE = 8;
const STOP = new Set("the and for but not its has was are new who how why out off says said after with from that this have will over into about amid more than they their been were what when where which while would could should there these those under against again also just still first year years week news live update latest report reports".split(" "));
const words = (t: string) => new Set((t.toLowerCase().match(/[\p{L}\d]+/gu) ?? []).filter((w) => w.length >= 4 && !STOP.has(w)));

/** Words a state outlet's headline uses that no independent headline on the same story uses. */
function ownWords(state: Article, others: Article[]): string[] {
  const theirs = new Set(others.flatMap((a) => [...words(`${a.title} ${a.summary}`)]));
  return [...words(state.title)].filter((w) => !theirs.has(w));
}

/** Stories reported both by government-run or government-aligned outlets and by at least two others, side by side. */
export function StateMediaCompare({ stories }: { stories: Story[] }) {
  const [gov, setGov] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const rows = useMemo(() => {
    const seen = new Set<string>();
    return stories
      .filter((s) => !seen.has(s.articles[0]!.id) && seen.add(s.articles[0]!.id))
      .map((s) => {
        const firstPer = s.outlets.map((o) => s.articles.find((a) => a.outlet === o.id)!);
        return { s, state: firstPer.filter((a) => STATE_MEDIA[a.outlet]), others: firstPer.filter((a) => !STATE_MEDIA[a.outlet]) };
      })
      .filter((r) => r.state.length > 0 && r.others.length >= 2)
      .sort((a, b) => b.s.outlets.length - a.s.outlets.length);
  }, [stories]);
  const govs = [...new Set(rows.flatMap((r) => r.state.map((a) => STATE_MEDIA[a.outlet]!)))].sort((a, b) => country(a).name.localeCompare(country(b).name));
  const matching = rows.filter((r) => !gov || r.state.some((a) => STATE_MEDIA[a.outlet] === gov));
  const shown = matching.slice(0, limit);
  return (
    <section className="council">
      <div className="row">
        <select aria-label="Government" value={gov} onChange={(e) => { setGov(e.target.value); setLimit(PAGE); }}>
          <option value="">All governments ({rows.length} stories)</option>
          {govs.map((g) => <option key={g} value={g}>{country(g).name}</option>)}
        </select>
        <span className="hint">Bold words appear only in the state outlet's headline.</span>
      </div>
      {shown.length === 0 ? <p className="hint">No story right now.</p> : (
        <ol className="compact-list">
          {shown.map(({ s, state, others }) => (
            <li key={s.id}>
              {pick(state, gov).slice(0, 2).map((a) => <StateHeadline key={a.id} a={a} others={others} />)}
              <details className="narr-others">
                <summary>{pick(state, gov).length > 2 ? `${pick(state, gov).length - 2} more state outlets and h` : "H"}ow {others.length} other outlets put it</summary>
                {pick(state, gov).slice(2).map((a) => <StateHeadline key={a.id} a={a} others={others} />)}
                {others.slice(0, 5).map((a) => (
                  <div key={a.id} className="narr-item">
                    <Headline a={a} className="compare-title" />
                    <span className="hint">{outlet(a.outlet).name} · {outlet(a.outlet).lean}</span>
                  </div>
                ))}
              </details>
            </li>
          ))}
        </ol>
      )}
      {matching.length > limit && <button className="btn ghost small" onClick={() => setLimit(limit + PAGE)}>Show {Math.min(PAGE, matching.length - limit)} more</button>}
      <details className="how">
        <summary>What counts as state media</summary>
        <p className="hint">Outlets a government owns, funds or closely follows (marked state-controlled or state-aligned under Sources). A story is listed when one of them and at least two other outlets reported it.</p>
      </details>
    </section>
  );
}

const pick = (state: Article[], gov: string) => state.filter((a) => !gov || STATE_MEDIA[a.outlet] === gov);

function StateHeadline({ a, others }: { a: Article; others: Article[] }) {
  const own = new Set(ownWords(a, others));
  return (
    <div className="narr-item">
      <Headline a={a} className="compare-title">{a.title.split(/(\s+)/).map((w, i) => (own.has(w.toLowerCase().replace(/[^\p{L}\d]/gu, "")) ? <b key={i} className="own-word">{w}</b> : w))}</Headline>
      <span className="hint"><b>{outlet(a.outlet).name}</b> ({country(STATE_MEDIA[a.outlet]!).name} state media) · {ago(a.published)}</span>
    </div>
  );
}
