import { useT } from "../lib/i18n";
import { Wordmark } from "./Header";
import { Newsletter } from "./Newsletter";

export function Footer() {
  const t = useT();
  return (
    <footer className="footer">
      <div className="inner">
        <div className="footer-main">
          <Wordmark />
          <p>{t("footer.tagline")}</p>
          <Newsletter />
        </div>
        <nav aria-label="Footer">
          <a href="#alerts">{t("nav.alerts")}</a>
          <a href="#live">{t("nav.live")}</a>
          <a href="#osint">{t("nav.osint")}</a>
          <a href="#sanctions">{t("nav.sanctions")}</a>
          <a href="#business">{t("nav.business")}</a>
          <a href="#focus">{t("nav.focus")}</a>
          <a href="#sources">{t("nav.sources")}</a>
          <a href="#balance">{t("nav.balance")}</a>
          <a href="#notebook">{t("nav.notebook")}</a>
          <a href="#markets">{t("nav.markets")}</a>
          <a href="#council">{t("nav.council")}</a>
          <a href="#country">{t("nav.country")}</a>
          <a href="#conflict">{t("nav.conflict")}</a>
          <a href="#aviation">{t("nav.aviation")}</a>
          <a href="#refugees">{t("nav.refugees")}</a>
          <a href="#elections">{t("nav.elections")}</a>
          <a href="#summits">{t("nav.summits")}</a>
          <a href="#statements">{t("nav.statements")}</a>
          <a href="#risk">{t("nav.risk")}</a>
          <a href="#regions">{t("nav.regions")}</a>
          <a href="#about">{t("nav.about")}</a>
          <a href="#settings">{t("nav.settings")}</a>
          <a href="https://github.com/charleshawhite-spec/idea4IR">GitHub</a>
        </nav>
        <p className="fine">{t("footer.fine")}</p>
      </div>
    </footer>
  );
}
