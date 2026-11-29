import { useStore } from "../lib/store";

const AUDIENCES = [
  ["Foreign ministries", "Track how neighbours and partners shift their positions before a vote or a visit."],
  ["NGOs", "Spot new laws on foreign funding, access rules and risks to staff early."],
  ["International organisations", "Follow member-state positions, mandates and crises across a region."],
  ["Companies", "See regulation, export controls and unrest that affect operations abroad."],
];

export function Home() {
  const { profile } = useStore();
  return (
    <main>
      <section className="hero">
        <div className="inner hero-grid">
          <div className="hero-copy">
            <h1>See what changed overnight in the countries you work on.</h1>
            <p className="lede">
              Early Warning Brief reads official statements, UN records and local press, flags shifts in position and tone,
              and ranks them by what matters to your organisation. Every claim links back to its sources.
            </p>
            <div className="row">
              <a className="btn large" href="#setup">{profile ? "Change your profile" : "Set up your brief"}</a>
              {profile ? <a className="btn large secondary" href="#alerts">Open {profile.name}'s brief</a> : <a className="btn large secondary" href="#about">How it works</a>}
            </div>
          </div>
          <div className="mock" aria-label="Example alert">
            <div className="mock-bar"><span /><span /><span /></div>
            <div className="mock-body">
              <div className="mock-meta"><span className="sev sev-priority">Priority</span><span>UN position</span><span className="tag-sample">Sample</span></div>
              <b>Country signals it may abstain on a UN draft resolution it co-sponsored</b>
              <ul>
                <li><span className="dot pos" />Position under review <em>2 sources</em></li>
                <li><span className="dot acc" />Co-sponsored last month <em>UN record</em></li>
                <li><span className="dot med" />Linked to a trade deal <em>1 source</em></li>
              </ul>
              <div className="mock-foot">Matches: UN votes and positions</div>
            </div>
          </div>
        </div>
      </section>

      <section className="band">
        <div className="inner">
          <h2>Built for</h2>
          <div className="audiences">
            {AUDIENCES.map(([t, d]) => <div key={t}><h3>{t}</h3><p>{d}</p></div>)}
          </div>
        </div>
      </section>

      <section className="inner features">
        <div><h3>Ranked alerts</h3><p>Developments are ordered by how much they touch your focus areas, not by how loud the news is.</p></div>
        <div><h3>Sources you can check</h3><p>Each alert is split into claims marked confirmed, on the record, single source or analysis, with numbered citations.</p></div>
        <div><h3>You decide the focus</h3><p>Describe what you need in your own words, adjust keywords and countries, and add your own sources.</p></div>
        <div><h3>A daily note</h3><p>The morning's ranked developments as a short note you can paste into an email or briefing.</p></div>
      </section>

      <section className="cta">
        <div className="inner row">
          <h2>Start with the countries you already watch.</h2>
          <a className="btn large light" href="#setup">Set up your brief</a>
        </div>
      </section>
    </main>
  );
}
