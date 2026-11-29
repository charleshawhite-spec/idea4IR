import { useEffect, useState } from "react";
import { COUNTRIES } from "../data/countries";
import { country } from "../lib/countries";
import { useStore } from "../lib/store";

export type Cast = "Y" | "N" | "A" | "X"; // yes, no, abstained, did not vote
export interface UnVote {
  id: string;
  symbol: string;
  body: "General Assembly" | "Security Council";
  date: string;
  title: string;
  agenda: string | null;
  yes: number;
  no: number;
  abstain: number;
  absent: number;
  meeting: string | null;
  votes: Record<string, Cast>;
  url: string;
}
export interface UnVotesFile {
  fetchedAt: string;
  votes: UnVote[];
}
type State = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; file: UnVotesFile };

export function useUnVotes(): State {
  const [state, setState] = useState<State>({ status: "loading" });
  useEffect(() => {
    fetch("news/unvotes.json", { cache: "no-cache" })
      .then((r) => {
        if (!r.ok) throw new Error(`news/unvotes.json returned ${r.status}`);
        return r.json() as Promise<UnVotesFile>;
      })
      .then((file) => setState({ status: "ready", file }), (e: Error) => setState({ status: "error", message: e.message }));
  }, []);
  return state;
}

export const CAST_LABEL: Record<Cast, string> = { Y: "Yes", N: "No", A: "Abstained", X: "Did not vote" };
const shortDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(document.documentElement.lang, { day: "numeric", month: "short", year: "numeric" });
/** Only adopted texts get a resolution symbol (A/RES/…, S/RES/…); a recorded vote under a draft symbol failed. */
const adopted = (v: UnVote) => /^[AS]\/RES\//.test(v.symbol);
const sameText = (a: string, b: string | null) => b !== null && a.replace(/\.$/, "").toLowerCase() === b.replace(/\.$/, "").toLowerCase();

function Tally({ v }: { v: UnVote }) {
  const total = v.yes + v.no + v.abstain + v.absent;
  const part = (n: number, cls: string) => n > 0 && <span className={cls} style={{ width: `${(n / total) * 100}%` }} />;
  return (
    <div className="tally">
      <div className="tally-bar" aria-hidden="true">{part(v.yes, "t-y")}{part(v.no, "t-n")}{part(v.abstain, "t-a")}{part(v.absent, "t-x")}</div>
      <span className="hint"><b className="c-y">{v.yes} yes</b> · <b className="c-n">{v.no} no</b> · {v.abstain} abstained{v.absent > 0 && ` · ${v.absent} did not vote`}</span>
    </div>
  );
}

function VoteHead({ v }: { v: UnVote }) {
  return (
    <>
      <div className="v-meta hint">
        <span>{shortDay(v.date)}</span> · <span>{v.body}</span> · <a href={v.url} target="_blank" rel="noreferrer">{v.symbol}</a>
        {!adopted(v) && <span className="v-failed">Not adopted</span>}
      </div>
      <h3 className="v-title">{v.title}</h3>
      {!sameText(v.title, v.agenda) && <p className="hint">Agenda: {v.agenda}</p>}
    </>
  );
}

/** Every recorded vote, newest first, with the tally and how each country voted. */
export function VoteList({ file }: { file: UnVotesFile }) {
  const { profile } = useStore();
  const [body, setBody] = useState<"All" | UnVote["body"]>("All");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(25);
  const term = query.trim().toLowerCase();
  const list = file.votes.filter((v) => (body === "All" || v.body === body) && (term === "" || `${v.title} ${v.agenda ?? ""} ${v.symbol}`.toLowerCase().includes(term)));
  const watch = profile ? profile.watch : [];
  return (
    <section className="council">
      <div className="row v-filters">
        <div className="seg-toggle" role="group" aria-label="Body">
          {(["All", "General Assembly", "Security Council"] as const).map((b) => <button key={b} aria-pressed={body === b} onClick={() => setBody(b)}>{b}</button>)}
        </div>
        <input type="search" aria-label="Search resolutions" placeholder="Search resolutions, e.g. Ukraine, nuclear, Palestine" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <p className="hint">{list.length} recorded {list.length === 1 ? "vote" : "votes"}.</p>
      <ol className="votes">
        {list.slice(0, shown).map((v) => (
          <li key={v.id}>
            <VoteHead v={v} />
            <Tally v={v} />
            {watch.some((c) => v.votes[c]) && (
              <p className="v-watch">{watch.filter((c) => v.votes[c]).map((c) => <span key={c}>{country(c).name}: <b className={`c-${v.votes[c]!.toLowerCase()}`}>{CAST_LABEL[v.votes[c]!]}</b></span>)}</p>
            )}
            <details>
              <summary>How each country voted</summary>
              {(["N", "A", "Y", "X"] as const).map((cast) => {
                const names = Object.entries(v.votes).filter(([, c]) => c === cast).map(([code]) => country(code).name).sort();
                return names.length > 0 && <p key={cast} className="v-names"><b className={`c-${cast.toLowerCase()}`}>{CAST_LABEL[cast]} ({names.length})</b> {names.join(", ")}</p>;
              })}
            </details>
          </li>
        ))}
      </ol>
      {shown < list.length && <button className="btn" onClick={() => setShown(shown + 25)}>Show more</button>}
    </section>
  );
}

const votesWord = (n: number) => `${n} ${n === 1 ? "vote" : "votes"}`;
const P5 = ["US", "CN", "RU", "GB", "FR"];
export const SORTED = [...COUNTRIES].sort((a, b) => a.name.localeCompare(b.name));

/** One country's record: how often it voted yes, no or abstained, who it voted with, and each vote. */
export function CountryVotes({ file }: { file: UnVotesFile }) {
  const { profile } = useStore();
  const [name, setName] = useState(profile && profile.watch[0] ? country(profile.watch[0]).name : "United States");
  const c = SORTED.find((x) => x.name.toLowerCase() === name.trim().toLowerCase());
  const mine = c ? file.votes.filter((v) => v.votes[c.code]) : [];
  const count = (cast: Cast) => mine.filter((v) => v.votes[c!.code] === cast).length;
  const pct = (n: number, d: number) => `${Math.round((n / d) * 100)}%`;
  const agreement = (other: string) => {
    const both = mine.filter((v) => v.votes[c!.code] !== "X" && v.votes[other] && v.votes[other] !== "X");
    return { n: both.length, same: both.filter((v) => v.votes[c!.code] === v.votes[other]).length };
  };
  return (
    <section className="council">
      <div className="row">
        <input list="un-countries" aria-label="Country" placeholder="Type or pick a country" value={name} onChange={(e) => setName(e.target.value)} onFocus={(e) => e.target.select()} />
        <datalist id="un-countries">{SORTED.map((x) => <option key={x.code} value={x.name} />)}</datalist>
      </div>
      {!c ? <p className="hint">Pick a country from the list.</p> : mine.length === 0 ? <p className="hint">{c.observer ? `${c.name} is a UN observer state: it takes part in General Assembly debates but cannot vote, so it has no recorded votes. Resolutions about it are listed under Votes.` : `${c.name} took part in none of these recorded votes.`}</p> : (
        <>
          <dl className="kpis">
            <div><dt>Recorded votes</dt><dd>{mine.length}</dd><span className="hint">{mine.filter((v) => v.body === "Security Council").length} in the Security Council</span></div>
            <div><dt>Yes</dt><dd className="c-y">{pct(count("Y"), mine.length)}</dd><span className="hint">{votesWord(count("Y"))}</span></div>
            <div><dt>No</dt><dd className="c-n">{pct(count("N"), mine.length)}</dd><span className="hint">{votesWord(count("N"))}</span></div>
            <div><dt>Abstained</dt><dd>{pct(count("A"), mine.length)}</dd><span className="hint">{votesWord(count("A"))}</span></div>
            <div><dt>Did not vote</dt><dd>{pct(count("X"), mine.length)}</dd><span className="hint">{votesWord(count("X"))}</span></div>
          </dl>
          <p className="hint">Voted the same way as the permanent members of the Security Council, when both voted:{" "}
            {P5.filter((p) => p !== c.code).map((p) => { const a = agreement(p); return a.n > 0 ? `${country(p).name} ${pct(a.same, a.n)}` : null; }).filter(Boolean).join(" · ")}</p>
          <ol className="votes">
            {mine.map((v) => (
              <li key={v.id} className="v-row">
                <b className={`v-cast c-${v.votes[c.code]!.toLowerCase()}`}>{CAST_LABEL[v.votes[c.code]!]}</b>
                <div className="grow"><VoteHead v={v} /><Tally v={v} /></div>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
