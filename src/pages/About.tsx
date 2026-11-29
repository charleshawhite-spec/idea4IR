import FEEDS from "../data/feeds.json";
import { outlet } from "../lib/outlets";

const STEPS = [
  ["Read", "Every hour, GitHub reads the news feeds of the outlets listed below and keeps articles from the last three days."],
  ["Match countries", "Each article is tagged with the countries its headline or summary names."],
  ["Group", "Articles about the same country that share key headline words become one story."],
  ["Rank", "Stories are ranked by your focus areas, then by how many independent outlets reported them, then by time."],
  ["Show sources", "Every story lists its articles with links, the outlets' own images and a lean bar of who reported it."],
];

export function About() {
  const outlets = [...new Set(FEEDS.map((f) => f.outlet))].map(outlet);
  return (
    <div className="stack about">
      <section>
        <h1>How it works</h1>
        <ol className="pipe">
          {STEPS.map(([title, text]) => <li key={title}><b>{title}</b><p>{text}</p></li>)}
        </ol>
      </section>

      <section>
        <h2 className="h2">Outlets read every hour</h2>
        <p className="plain-para">{outlets.map((o) => o.name).join(" · ")}</p>
      </section>

      <section>
        <h2 className="h2">Ideas taken from other tools</h2>
        <ul className="plain">
          <li><b>Lean bar and blind spots</b>, as on news-comparison sites such as Ground News: see who reported a story and how your outlets lean.</li>
          <li><b>Next steps on a story</b>, as in public-affairs tools such as Polibri: turn a warning into a task with a deadline, listed on your daily note.</li>
          <li><b>Email alerts per country and a daily newsletter</b>, as in alerting services such as Dataminr: an hourly feed for every country and a morning email of the most-reported stories.</li>
          <li><b>Unread markers and saving stories for the note</b>, as in newsroom alert desks.</li>
          <li><b>Counting independent sources</b>, as in verified-incident services such as Factal: a story reported by one outlet is marked as such.</li>
        </ul>
      </section>

      <section className="cols">
        <div>
          <h2 className="h2">What is real</h2>
          <ul>
            <li>Every story, headline, image and link comes from a real article published by the outlet named next to it.</li>
            <li>All 193 UN member states and the 2 UN observer states; real international organisations.</li>
            <li>Your focus areas, followed outlets and settings, saved in this browser.</li>
          </ul>
        </div>
        <div>
          <h2 className="h2">Automatic and not yet checked</h2>
          <ul>
            <li>Grouping and ranking use word matching, so some stories are split or merged wrongly, and a country can be tagged because its name appears in passing.</li>
            <li>Feeds are English-language for now.</li>
            <li>There are no AI summaries yet. Adding them needs an AI API key and a small server to keep it secret.</li>
            <li>Lean labels are rough estimates made for this prototype, not verified ratings.</li>
            <li>Suggested next steps are written by hand for each topic and type of reader; they are not AI.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
