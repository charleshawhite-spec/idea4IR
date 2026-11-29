import { useEffect, useState } from "react";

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

  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="stack">
      <div className="page-head">
        <h1>UN Security Council</h1>
        <p className="hint">Meetings of the last two weeks and those already scheduled. Listing from UN Web TV via <a href="https://transcripts.un.org" target="_blank" rel="noreferrer">transcripts.un.org</a>, checked every hour. The Council often schedules meetings only a few days ahead.</p>
      </div>
      {state.status === "loading" && <p className="hint">Loading the Council's meetings…</p>}
      {state.status === "error" && <p className="error">The meeting list could not be loaded ({state.message}).</p>}
      {state.status === "ready" && (
        <>
          <MeetingList title="Coming up" meetings={state.file.meetings.filter((m) => m.date >= today)} empty="No meetings are scheduled yet for the coming days." />
          <MeetingList title="Last two weeks" meetings={state.file.meetings.filter((m) => m.date < today).reverse()} empty="No meetings in the last two weeks." />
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
