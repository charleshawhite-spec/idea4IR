import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { PageError } from "./components/PageError";
import { useRoute, type Page } from "./lib/route";
import { useStore } from "./lib/store";
import { About } from "./pages/About";
import { Alerts } from "./pages/Alerts";
import { Focus } from "./pages/Focus";
import { Home } from "./pages/Home";
import { Notebook } from "./pages/Notebook";
import { Council } from "./pages/Council";
import { Balance } from "./pages/Balance";
import { Live } from "./pages/Live";
import { Osint } from "./pages/Osint";
import { Sanctions } from "./pages/Sanctions";
import { Business } from "./pages/Business";
import { Markets } from "./pages/Markets";
import { Settings } from "./pages/Settings";
import { Setup } from "./pages/Setup";
import { Sources } from "./pages/Sources";

const NEEDS_PROFILE: Page[] = ["alerts", "focus", "sources", "notebook", "settings"];

export function App() {
  const route = useRoute();
  const { profile } = useStore();
  const page: Page = !profile && NEEDS_PROFILE.includes(route) ? "setup" : route;
  return (
    <>
      <Header page={page} />
      {page === "home" ? (
        <PageError key={page}>
          <Home />
        </PageError>
      ) : (
        <main key={page} className="inner page">
          <PageError>
          {page === "setup" && <Setup />}
          {page === "alerts" && <Alerts />}
          {page === "focus" && <Focus />}
          {page === "sources" && <Sources />}
          {page === "notebook" && <Notebook />}
          {page === "live" && <Live />}
          {page === "osint" && <Osint />}
          {page === "sanctions" && <Sanctions />}
          {page === "business" && <Business />}
          {page === "balance" && <Balance />}
          {page === "council" && <Council />}
          {page === "markets" && <Markets />}
          {page === "about" && <About />}
          {page === "settings" && <Settings />}
          </PageError>
        </main>
      )}
      <Footer />
    </>
  );
}
