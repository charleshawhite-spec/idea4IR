import { useState } from "react";
import { country } from "../lib/countries";

const FEEDS = new URL("feeds/", location.href.split("#")[0]).href;

/**
 * Email alerts per country. Each country has an RSS feed, updated every hour; Blogtrottr (free,
 * no account) emails new items from any feed. The newsletter covers the most-reported stories.
 */
export function EmailAlerts({ codes }: { codes: string[] }) {
  const [copied, setCopied] = useState("");
  const shown = [...codes].map(country).sort((a, b) => a.name.localeCompare(b.name));
  const copy = (url: string) => navigator.clipboard.writeText(url).then(() => setCopied(url), () => setCopied(""));
  return (
    <section className="form-section">
      <h2 className="h2">Email alerts for your countries</h2>
      <p>Every country you watch has its own news feed, updated every hour. To get it by email for free:</p>
      <ol className="plain">
        <li>Copy the feed address of a country below.</li>
        <li>Open <a href="https://blogtrottr.com" target="_blank" rel="noreferrer">Blogtrottr</a>, a free service that emails new items from a feed, paste the address, type your email and choose how often (for example once a day).</li>
        <li>Confirm the email Blogtrottr sends you. You can stop any time from the link in each email.</li>
      </ol>
      <p className="hint">Blogtrottr is run by another company and its free emails carry adverts. The feeds also work in any news reader. For the day's top stories across all countries, use the newsletter at the bottom of the page.</p>
      <ul className="feedlist">
        {shown.map((c) => {
          const url = `${FEEDS}${c.code}.xml`;
          return (
            <li key={c.code}>
              <span className="grow">{c.name}</span>
              <a href={url} target="_blank" rel="noreferrer" className="hint">Feed</a>
              <button className="btn ghost small" onClick={() => copy(url)}>{copied === url ? "Copied" : "Copy address"}</button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
