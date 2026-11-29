import screenshot from "../assets/brief-screenshot.jpg";
import { useT, type Key } from "../lib/i18n";
import { useStore } from "../lib/store";

const AUDIENCES: [Key, Key][] = [
  ["home.for.gov", "home.for.gov.d"],
  ["home.for.ngo", "home.for.ngo.d"],
  ["home.for.igo", "home.for.igo.d"],
  ["home.for.mnc", "home.for.mnc.d"],
];
const STEPS: Key[] = ["home.step1", "home.step2", "home.step3", "home.step4"];

export function Home() {
  const { profile } = useStore();
  const t = useT();
  return (
    <main className="home">
      <section className="inner hero">
        <h1>{t("home.h1")}</h1>
        <p className="lede">{t("home.lede")}</p>
        <div className="row">
          <a className="btn large" href="#setup">{t("home.cta")}</a>
          {profile && <a className="textlink" href="#alerts">{t("home.open")} →</a>}
        </div>
      </section>

      <figure className="shot">
        <div className="inner">
          <img src={screenshot} alt="The alerts page: ranked sample alerts on the left, the selected alert with claims and sources on the right." width={1280} height={800} />
          <figcaption>{t("home.shot")}</figcaption>
        </div>
      </figure>

      <section className="inner split">
        <h2>{t("home.forTitle")}</h2>
        <dl className="defs">
          {AUDIENCES.map(([term, desc]) => (
            <div key={term}><dt>{t(term)}</dt><dd>{t(desc)}</dd></div>
          ))}
        </dl>
      </section>

      <section className="inner split">
        <h2>{t("home.stepsTitle")}</h2>
        <ol className="numbered">
          {STEPS.map((k) => <li key={k}>{t(k)}</li>)}
        </ol>
      </section>

      <section className="inner closing">
        <a className="btn large" href="#setup">{t("home.cta")}</a>
      </section>
    </main>
  );
}
