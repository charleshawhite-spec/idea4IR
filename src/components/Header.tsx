import type { Page } from "../lib/route";
import { useStore } from "../lib/store";
import { KIND_LABEL } from "./ui";

const NAV: { page: Page; label: string }[] = [
  { page: "alerts", label: "Alerts" },
  { page: "focus", label: "Focus areas" },
  { page: "sources", label: "Sources" },
  { page: "note", label: "One-page note" },
  { page: "about", label: "How it works" },
];

export function Header({ page }: { page: Page }) {
  const { profile } = useStore();
  return (
    <header className="site-head">
      <div className="banner" role="note">
        <b>Prototype.</b>
        <span>Countries, organisations and the source list are real. Every alert is a made-up sample scenario, not a real event or statement.</span>
      </div>
      <div className="bar">
        <a href="#home" className="brand">Early Warning Brief</a>
        {profile && (
          <a href="#setup" className="who" title="Change who you are">
            <span className="label">Viewing as</span>
            <span>{profile.name} · {KIND_LABEL[profile.kind]}</span>
          </a>
        )}
      </div>
      {profile && (
        <nav className="tabs" aria-label="Pages">
          {NAV.map((n) => (
            <a key={n.page} href={`#${n.page}`} aria-current={page === n.page ? "page" : undefined}>
              {n.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
