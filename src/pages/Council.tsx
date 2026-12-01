import { useEffect, useState } from "react";
import { WordsVotes } from "./WordsVotes";
import { CountryVotes, useUnVotes, VoteList } from "./UnVotes";

interface Meeting {
  date: string; // YYYY-MM-DD
  number: string | null;
  topic: string;
  url: string;
  held: boolean;
}
interface UnscFile {
  fetchedAt: string;
  meetings: Meeting[];
}
type State = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; file: UnscFile };

const longDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(document.documentElement.lang, { weekday: "short", day: "numeric", month: "long" });

export function Council() {
  const [state, setState] = useState<State>({ status: "loading" });
  useEffect(() => {
    fetch("news/unsc.json", { cache: "no-cache" })
      .then((r) => {
        if (!r.ok) throw new Error(`news/unsc.json returned ${r.status}`);
        return r.json() as Promise<UnscFile>;
      })
      .then((file) => setState({ status: "ready", file }), (e: Error) => setState({ status: "error", message: e.message }));
  }, []);

  const votes = useUnVotes();
  const [tab, setTab] = useState<"votes" | "country" | "words" | "meetings">("votes");
  const today = new Date().toISOString().slice(0, 10);
  const range = votes.status === "ready" && votes.file.votes.length > 0 ? `${votes.file.votes.length} votes since ${new Date(`${votes.file.votes.at(-1)!.date}T12:00:00Z`).toLocaleDateString(document.documentElement.lang, { month: "long", year: "numeric" })}` : "";
  return (
    <div className="stack">
      <div className="page-head">
        <h1>United Nations</h1>
        <p className="hint">Every recorded vote in the General Assembly and the Security Council, with each country's vote, from the <a href="https://digitallibrary.un.org/search?cc=Voting%20Data" target="_blank" rel="noreferrer">UN Digital Library</a>{range && `, ${range}`}, checked every hour. The Library adds a vote a few days to a few weeks after it happens. Resolutions adopted without a vote have no country-by-country record and are not listed.</p>
      </div>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "votes"} onClick={() => setTab("votes")}>Votes</button>
        <button role="tab" aria-selected={tab === "country"} onClick={() => setTab("country")}>How a country votes</button>
        <button role="tab" aria-selected={tab === "words"} onClick={() => setTab("words")}>Words vs votes</button>
        <button role="tab" aria-selected={tab === "meetings"} onClick={() => setTab("meetings")}>Security Council meetings</button>
      </div>
      {tab !== "meetings" && votes.status === "loading" && <p className="hint">Loading UN votes…</p>}
      {tab !== "meetings" && votes.status === "error" && <p className="error">The UN votes could not be loaded ({votes.message}).</p>}
      {tab === "votes" && votes.status === "ready" && <VoteList file={votes.file} />}
      {tab === "country" && votes.status === "ready" && <CountryVotes file={votes.file} />}
      {tab === "words" && votes.status === "ready" && <WordsVotes file={votes.file} />}
      {tab === "meetings" && (
        <>
          <p className="hint">Meetings of the last two weeks and those already scheduled. Listing from UN Web TV via <a href="https://transcripts.un.org" target="_blank" rel="noreferrer">transcripts.un.org</a>, checked every hour. The Council often schedules meetings only a few days ahead.</p>
          {state.status === "loading" && <p className="hint">Loading the Council's meetings…</p>}
          {state.status === "error" && <p className="error">The meeting list could not be loaded ({state.message}).</p>}
          {state.status === "ready" && (
            <>
              <MeetingList title="Coming up" meetings={state.file.meetings.filter((m) => m.date >= today)} empty="No meetings are scheduled yet for the coming days." />
              <MeetingList title="Last two weeks" meetings={state.file.meetings.filter((m) => m.date < today).reverse()} empty="No meetings in the last two weeks." />
            </>
          )}
        </>
      )}
    </div>
  );
}

function MeetingList({ title, meetings, empty }: { title: string; meetings: Meeting[]; empty: string }) {
  return (
    <section className="council">
      <h2>{title}</h2>
      {meetings.length === 0 ? <p className="hint">{empty}</p> : (
        <ol className="meetings">
          {meetings.map((m) => (
            <li key={m.url}>
              <span className="m-date">{longDay(m.date)}</span>
              <span className="grow"><a href={m.url} target="_blank" rel="noreferrer">{m.topic}</a>{m.number && <span className="hint"> · meeting {m.number}{m.held ? " · transcript" : ""}</span>}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
