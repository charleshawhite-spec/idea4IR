import FEEDS from "../data/feeds.json";
import { outlet } from "../lib/outlets";

const STEPS = [
  ["Read", "Every five minutes, GitHub reads the news feeds of the outlets listed below and a Google News search for every country, which brings in articles from thousands more outlets, and keeps articles from the last three days."],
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
        <h2 className="h2">Outlets we read</h2>
        <p className="plain-para">{outlets.map((o) => o.name).join(" · ")}</p>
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
            <li>The top stories carry a short AI summary from Google Gemini, written hourly from the headlines and feed summaries of the linked articles only. It is labelled, and it can be wrong. The regional summaries on "The day by region" are written the same way, once a day.</li>
            <li>Lean labels are rough estimates made for this prototype, not verified ratings.</li>
            <li>Suggested next steps are written by hand for each topic and type of reader; they are not AI.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
