import { useEffect, useState } from "react";
import { prepareTranslator, useTranslateSupport } from "../lib/translate";
import { LANGS, useT, type Key, type Lang } from "../lib/i18n";
import type { Page } from "../lib/route";
import { useStore } from "../lib/store";

// Pages that need a profile are shown in the menu only once the reader has one.
const NEEDS_PROFILE: Page[] = ["alerts", "focus", "sources", "notebook"];

const NAV: { page: Page; key: Key }[] = [
  { page: "alerts", key: "nav.alerts" },
  { page: "live", key: "nav.live" },
  { page: "osint", key: "nav.osint" },
  { page: "sanctions", key: "nav.sanctions" },
  { page: "focus", key: "nav.focus" },
  { page: "sources", key: "nav.sources" },
  { page: "balance", key: "nav.balance" },
  { page: "notebook", key: "nav.notebook" },
  { page: "markets", key: "nav.markets" },
  { page: "council", key: "nav.council" },
  { page: "country", key: "nav.country" },
  { page: "conflict", key: "nav.conflict" },
  { page: "refugees", key: "nav.refugees" },
  { page: "elections", key: "nav.elections" },
  { page: "summits", key: "nav.summits" },
  { page: "statements", key: "nav.statements" },
  { page: "business", key: "nav.business" },
  { page: "about", key: "nav.about" },
];

export function Wordmark() {
  return (
    <a href="#home" className="brand">
      <span className="wm-a">Early Warning</span><span className="wm-b">Brief</span>
    </a>
  );
}

export function Header({ page }: { page: Page }) {
  const { profile, theme, lang, setTheme, setLang } = useStore();
  const t = useT();
  const support = useTranslateSupport();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [page]);
  return (
    <header className={`site-header${open ? " open" : ""}`}>
      <div className="inner bar">
        <Wordmark />
        <a href="#live" className="live-mark" aria-label="Live news"><i aria-hidden="true" />Live</a>
        <button className="menu-btn" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen((o) => !o)}>{open ? "Close" : "Menu"}</button>
        <div className="tools">
          <label className="sr" htmlFor="lang">{t("head.language")}</label>
          <select id="lang" value={lang} onChange={(e) => { const l = e.target.value as Lang; prepareTranslator(l).catch(() => undefined); setLang(l); }}>
            {Object.entries(LANGS).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
          <div className="seg-toggle" role="group" aria-label={t("head.theme")}>
            {(["light", "dark"] as const).map((th) => <button key={th} aria-pressed={theme === th} onClick={() => setTheme(th)}>{t(`theme.${th}`)}</button>)}
          </div>
          {profile ? (
            <a href="#settings" className="who" aria-current={page === "settings" ? "page" : undefined}>{profile.name}</a>
          ) : (
            <a href="#setup" className="btn small">{t("home.cta")}</a>
          )}
        </div>
      </div>
      <div className="inner navrow">
        <nav id="site-menu" aria-label="Main">
          {(profile ? NAV.filter((n) => n.page !== "about") : NAV.filter((n) => !NEEDS_PROFILE.includes(n.page))).map((n) => (
            <a key={n.page} href={`#${n.page}`} aria-current={page === n.page ? "page" : undefined}>{t(n.key)}</a>
          ))}
        </nav>
      </div>
      <p className="dateline"><span className="inner"><span>{new Date().toLocaleDateString(lang, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>{(support === "browser" || support === "none") && <span>{t(support === "browser" ? "notice.translated" : "notice.untranslated")}</span>}</span></p>
    </header>
  );
}
