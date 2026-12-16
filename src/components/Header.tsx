import { useEffect, useState } from "react";
import { prepareTranslator, useTranslateSupport } from "../lib/translate";
import { LANGS, useT, type Key, type Lang } from "../lib/i18n";
import type { Page } from "../lib/route";
import { useStore } from "../lib/store";

// Pages that need a profile are shown in the menu only once the reader has one.
const NEEDS_PROFILE: Page[] = ["alerts", "focus", "sources", "notebook"];

// The main pages stay in the bar; the rest sit under "More".
const NAV: { page: Page; key: Key; more?: true }[] = [
  { page: "alerts", key: "nav.alerts" },
  { page: "live", key: "nav.live" },
  { page: "country", key: "nav.country" },
  { page: "conflict", key: "nav.conflict" },
  { page: "aviation", key: "nav.aviation" },
  { page: "elections", key: "nav.elections" },
  { page: "council", key: "nav.council" },
  { page: "markets", key: "nav.markets" },
  { page: "sanctions", key: "nav.sanctions" },
  { page: "osint", key: "nav.osint" },
  { page: "refugees", key: "nav.refugees", more: true },
  { page: "summits", key: "nav.summits", more: true },
  { page: "statements", key: "nav.statements", more: true },
  { page: "risk", key: "nav.risk", more: true },
  { page: "regions", key: "nav.regions", more: true },
  { page: "balance", key: "nav.balance", more: true },
  { page: "business", key: "nav.business", more: true },
  { page: "focus", key: "nav.focus", more: true },
  { page: "sources", key: "nav.sources" },
  { page: "notebook", key: "nav.notebook" },
  { page: "about", key: "nav.about", more: true },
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
  const shown = profile ? NAV.filter((n) => n.page !== "about") : NAV.filter((n) => !NEEDS_PROFILE.includes(n.page));
  const more = shown.filter((n) => n.more);
  const link = (n: (typeof NAV)[number]) => <a key={n.page} href={`#${n.page}`} aria-current={page === n.page ? "page" : undefined}>{t(n.key)}</a>;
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
          {shown.filter((n) => !n.more).map(link)}
          {/* Remounted on every page change, so it closes after a pick. */}
          <details key={page} className="nav-more">
            <summary aria-current={more.some((n) => n.page === page) ? "page" : undefined}>{t("nav.more")}</summary>
            <div className="nav-more-list">{more.map(link)}</div>
          </details>
        </nav>
      </div>
      <p className="dateline"><span className="inner"><span>{new Date().toLocaleDateString(lang, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>{(support === "browser" || support === "none") && <span>{t(support === "browser" ? "notice.translated" : "notice.untranslated")}</span>}</span></p>
    </header>
  );
}
