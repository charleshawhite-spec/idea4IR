const STEPS = [
  ["Read", "Official statements, parliament and UN records, local press, plus every source you add."],
  ["Translate", "Keeps the original next to the translation so an analyst can check the wording."],
  ["Detect shifts", "Compares what each government or body says now with what it said before."],
  ["Check", "Splits each alert into claims. A claim needs two independent sources to count as confirmed."],
  ["Explain", "Ranks alerts by your focus areas, says what each means for you, and writes the note."],
];

export function About() {
  return (
    <div className="stack about">
      <section>
        <h1>How it works</h1>
        <ol className="pipe">
          {STEPS.map(([title, text]) => <li key={title}><b>{title}</b><p>{text}</p></li>)}
        </ol>
      </section>
      <section>
        <h2 className="h2">Ideas taken from other tools</h2>
        <ul className="plain">
          <li><b>Lean bar and blind spots</b>, as on news-comparison sites such as Ground News: see how the outlets you follow lean and what you are missing.</li>
          <li><b>Digest time and instant-alert threshold</b>, as in alerting services such as Dataminr: choose what interrupts you and what waits for the morning.</li>
          <li><b>Unread markers and saving items for the note</b>, as in newsroom alert desks: work through the brief like an inbox.</li>
          <li><b>Claims checked against independent sources</b>, as in verified-incident services such as Factal.</li>
        </ul>
      </section>
      <section className="cols">
        <div>
          <h2 className="h2">Real in this prototype</h2>
          <ul>
            <li>All 193 UN member states and the 2 UN observer states, grouped by UN sub-region.</li>
            <li>Real intergovernmental organisations to choose from.</li>
            <li>The source list on the Sources page: real public sources with links.</li>
            <li>Your focus areas, keywords, countries and sources. They are saved in this browser only.</li>
          </ul>
        </div>
        <div>
          <h2 className="h2">Simulated</h2>
          <ul>
            <li>Every alert is a made-up sample scenario placed on your watchlist countries to show the format. None of it happened, and nothing is quoted from any real government or organisation.</li>
            <li>Turning your own words into a focus area uses simple keyword and country matching. A full version would use a language model.</li>
            <li>Nothing is fetched or translated yet. Sources you add are listed but not read.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
