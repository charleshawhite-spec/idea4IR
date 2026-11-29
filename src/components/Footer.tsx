import { useT } from "../lib/i18n";
import { Wordmark } from "./Header";

export function Footer() {
  const t = useT();
  return (
    <footer className="footer">
      <div className="inner">
        <div className="footer-main">
          <Wordmark />
          <p>{t("footer.tagline")}</p>
        </div>
        <nav aria-label="Footer">
          <a href="#alerts">{t("nav.alerts")}</a>
          <a href="#news">{t("nav.news")}</a>
          <a href="#focus">{t("nav.focus")}</a>
          <a href="#sources">{t("nav.sources")}</a>
          <a href="#note">{t("nav.note")}</a>
          <a href="#about">{t("nav.about")}</a>
          <a href="#settings">{t("nav.settings")}</a>
          <a href="https://github.com/charleshawhite-spec/idea4IR">GitHub</a>
        </nav>
        <p className="fine">{t("footer.fine")}</p>
      </div>
    </footer>
  );
}
