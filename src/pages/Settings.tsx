import { KIND_LABEL } from "../components/ui";
import { LANGS, useT, type Lang } from "../lib/i18n";
import { useProfile, useStore, type Delivery, type Theme } from "../lib/store";

export function Settings() {
  const profile = useProfile();
  const { theme, lang, delivery, setTheme, setLang, setDelivery } = useStore();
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
              <option value="system">{t("theme.system")}</option><option value="light">{t("theme.light")}</option><option value="dark">{t("theme.dark")}</option>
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

      <section className="form-section">
        <h2 className="h2">{t("settings.delivery")}</h2>
        <div className="fields">
          <label className="field"><span>{t("settings.digest")}</span>
            <input id="set-digest" type="time" value={delivery.digestTime} onChange={(e) => setDelivery({ ...delivery, digestTime: e.target.value })} />
          </label>
          <label className="field"><span>{t("settings.instant")}</span>
            <select id="set-instant" value={delivery.instant} onChange={(e) => setDelivery({ ...delivery, instant: e.target.value as Delivery["instant"] })}>
              <option value="priority">{t("settings.instant.priority")}</option>
              <option value="all">{t("settings.instant.all")}</option>
              <option value="off">{t("settings.instant.off")}</option>
            </select>
          </label>
        </div>
        <p className="hint">Saved for when email and push delivery exist. Nothing is sent in this prototype.</p>
      </section>
    </div>
  );
}
