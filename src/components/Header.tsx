import { useEffect, useState } from "react";
import { prepareTranslator, useTranslateSupport } from "../lib/translate";
import { LANGS, useT, type Key, type Lang } from "../lib/i18n";
import type { Page } from "../lib/route";
import { useStore } from "../lib/store";

const NAV: { page: Page; key: Key }[] = [
  { page: "alerts", key: "nav.alerts" },
  { page: "live", key: "nav.live" },
  { page: "osint", key: "nav.osint" },
  { page: "focus", key: "nav.focus" },
  { page: "sources", key: "nav.sources" },
  { page: "balance", key: "nav.balance" },
  { page: "notebook", key: "nav.notebook" },
  { page: "markets", key: "nav.markets" },
  { page: "council", key: "nav.council" },
  { page: "about", key: "nav.about" },
];

export function Wordmark() {
  return (
    <a href="#home" className="brand">
      <svg className="mark" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 17 L10 3 L18 17 Z" fill="none" stroke="currentColor" strokeWidth="2" /><rect x="9" y="8" width="2" height="5" fill="currentColor" /><rect x="9" y="14" width="2" height="2" fill="currentColor" /></svg>
      Early Warning Brief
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
        <button className="menu-btn" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen((o) => !o)}>{open ? "Close" : "Menu"}</button>
        <nav id="site-menu" aria-label="Main">
          {(profile ? NAV.filter((n) => n.page !== "about") : NAV.filter((n) => n.page === "about" || n.page === "live" || n.page === "osint" || n.page === "balance" || n.page === "council" || n.page === "markets")).map((n) => (
            <a key={n.page} href={`#${n.page}`} aria-current={page === n.page ? "page" : undefined}>{t(n.key)}</a>
          ))}
        </nav>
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
            <a href="#setup" className="btn small">{t("head.start")}</a>
          )}
        </div>
      </div>
      <p className="notice"><span className="inner">{t("notice")}{(support === "browser" || support === "none") && ` ${t(support === "browser" ? "notice.translated" : "notice.untranslated")}`}</span></p>
    </header>
  );
}
