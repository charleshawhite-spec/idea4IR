import { KIND_LABEL } from "../components/ui";
import { LANGS, useT, type Lang } from "../lib/i18n";
import { EmailAlerts } from "../components/EmailAlerts";
import { useProfile, useStore, type Theme } from "../lib/store";

export function Settings() {
  const profile = useProfile();
  const { theme, lang, setTheme, setLang } = useStore();
  const t = useT();
  return (
    <div className="stack narrow">
      <h1>{t("settings.title")}</h1>

      <section className="form-section">
        <h2 className="h2">Profile</h2>
        <p>{profile.kind === "observer" ? "Observer · following every country" : `${profile.name} · ${KIND_LABEL[profile.kind]} · ${profile.sector} · ${profile.watch.length} countries watched`}</p>
        <p><a href="#setup">Change who you are or which countries you watch</a></p>
      </section>

      <section className="form-section">
        <h2 className="h2">{t("head.theme")} and {t("head.language").toLowerCase()}</h2>
        <div className="fields">
          <label className="field"><span>{t("head.theme")}</span>
            <select id="set-theme" value={theme} onChange={(e) => setTheme(e.target.value as Theme)}>
              <option value="light">{t("theme.light")}</option><option value="dark">{t("theme.dark")}</option>
            </select>
          </label>
          <label className="field"><span>{t("head.language")}</span>
            <select id="set-lang" value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
              {Object.entries(LANGS).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
            </select>
          </label>
        </div>
        <p className="hint">Menus and headings are translated. Translations are drafts that still need review by native speakers, and alert text is in English for now.</p>
      </section>

      <EmailAlerts codes={profile.watch} />
    </div>
  );
}
