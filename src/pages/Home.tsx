import { useStore } from "../lib/store";
import { KIND_LABEL } from "../components/ui";

export function Home() {
  const { profile } = useStore();
  return (
    <div className="home">
      <section className="hero">
        <p className="label">For governments, NGOs, international organisations and companies</p>
        <h1>Know what changed overnight in the countries you watch, and why it matters to you.</h1>
        <p className="lede">
          The brief reads official statements, UN records and local press, flags shifts in position and tone, and ranks them by the focus areas you write in your own words.
          Every claim shows its sources.
        </p>
        <div className="row">
          <a className="btn" href="#setup">{profile ? "Change who you are" : "Choose who you are"}</a>
          {profile && <a className="btn ghost" href="#alerts">Continue as {profile.name} ({KIND_LABEL[profile.kind]})</a>}
        </div>
      </section>
      <section className="features">
        <div><h3>Ranked alerts</h3><p>Developments are ordered by how much they touch your focus areas, not by how loud the news is.</p></div>
        <div><h3>Claim-level sourcing</h3><p>Each alert splits into claims marked confirmed, on the record, single source or the assistant's analysis, with numbered citations.</p></div>
        <div><h3>You set the focus</h3><p>Describe what you need in plain words, edit keywords and countries, and add your own sources. The assistant only suggests.</p></div>
        <div><h3>A one-page note</h3><p>The morning's ranked developments as a note you can copy into an email or briefing.</p></div>
      </section>
    </div>
  );
}
