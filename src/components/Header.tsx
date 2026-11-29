import type { Page } from "../lib/route";
import { useStore } from "../lib/store";
import { KIND_LABEL } from "./ui";

const NAV: { page: Page; label: string }[] = [
  { page: "alerts", label: "Alerts" },
  { page: "focus", label: "Focus areas" },
  { page: "sources", label: "Sources" },
  { page: "note", label: "Daily note" },
  { page: "about", label: "How it works" },
];

export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="16" cy="16" r="7.5" fill="none" stroke="currentColor" strokeWidth="2.5" opacity=".55" />
      <circle cx="16" cy="16" r="2.6" fill="var(--signal)" />
    </svg>
  );
}

export function Header({ page }: { page: Page }) {
  const { profile } = useStore();
  return (
    <header>
      <div className="topbar">
        <div className="inner">
          <a href="#home" className="brand"><Logo />Early Warning Brief</a>
          <nav aria-label="Main">
            {(profile ? NAV : NAV.filter((n) => n.page === "about")).map((n) => (
              <a key={n.page} href={`#${n.page}`} aria-current={page === n.page ? "page" : undefined}>{n.label}</a>
            ))}
          </nav>
          {profile ? (
            <a href="#setup" className="who" title="Change who you are">
              <span className="avatar" aria-hidden="true">{profile.name.charAt(0)}</span>
              <span>{profile.name}<small>{KIND_LABEL[profile.kind]}</small></span>
            </a>
          ) : (
            <a href="#setup" className="btn small">Get started</a>
          )}
        </div>
      </div>
      <div className="notice">
        <div className="inner">
          <b>Prototype.</b> Countries, organisations and sources are real. Alerts are sample scenarios written to show the format, not real events.
        </div>
      </div>
    </header>
  );
}
