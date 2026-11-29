import { useMemo, useState } from "react";
import { STATE_MEDIA } from "../data/stateMedia";
import { country } from "../lib/countries";
import { outlet } from "../lib/outlets";
import type { Article, Story } from "../types";
import { Headline } from "./StoryParts";
import { ago } from "./ui";

const MAX_STORIES = 25;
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
  const shown = rows.filter((r) => !gov || r.state.some((a) => STATE_MEDIA[a.outlet] === gov)).slice(0, MAX_STORIES);
  return (
    <section className="council">
      <h2>How state media tell it</h2>
      <p className="hint">Stories reported by at least one outlet that a government owns, funds or closely follows, and by at least two others. The state outlet's headline is on the left, the others on the right. Words in bold appear only in the state headline. State media here means outlets marked state-controlled or state-aligned under Sources.</p>
      <div className="row">
        <select aria-label="Government" value={gov} onChange={(e) => setGov(e.target.value)}>
          <option value="">All governments ({rows.length} stories)</option>
          {govs.map((g) => <option key={g} value={g}>{country(g).name}</option>)}
        </select>
      </div>
      {shown.length === 0 ? <p className="hint">No story right now.</p> : (
        <ol className="narratives">
          {shown.map(({ s, state, others }) => (
            <li key={s.id}>
              <span className="label">{s.country.name} · {ago(s.articles[0]!.published)} · {s.outlets.length} outlets</span>
              <div className="narr-grid">
                <div className="narr-state">
                  {state.filter((a) => !gov || STATE_MEDIA[a.outlet] === gov).map((a) => {
                    const own = new Set(ownWords(a, others));
                    return (
                      <div key={a.id} className="narr-item">
                        <span className="hint"><b>{outlet(a.outlet).name}</b> · {country(STATE_MEDIA[a.outlet]!).name}, state media</span>
                        <Headline a={a} className="compare-title">{a.title.split(/(\s+)/).map((w, i) => (own.has(w.toLowerCase().replace(/[^\p{L}\d]/gu, "")) ? <b key={i} className="own-word">{w}</b> : w))}</Headline>
                      </div>
                    );
                  })}
                </div>
                <div className="narr-others">
                  {others.slice(0, 3).map((a) => (
                    <div key={a.id} className="narr-item">
                      <span className="hint"><b>{outlet(a.outlet).name}</b> · {outlet(a.outlet).lean}</span>
                      <Headline a={a} className="compare-title" />
                    </div>
                  ))}
                  {others.length > 3 && <span className="hint">and {others.length - 3} more</span>}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
