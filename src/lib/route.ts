import { useEffect, useState } from "react";

export const PAGES = ["home", "setup", "alerts", "focus", "sources", "notebook", "live", "osint", "sanctions", "business", "balance", "council", "markets", "conflict", "aviation", "country", "summits", "elections", "refugees", "statements", "risk", "regions", "about", "settings"] as const;
export type Page = (typeof PAGES)[number];

const isPage = (s: string): s is Page => (PAGES as readonly string[]).includes(s);

// Plain #name hash routing: works on any static host without server rewrites.
function current(): Page {
  const h = location.hash.slice(1);
  return isPage(h) ? h : "home";
}

export function useRoute(): Page {
  const [page, setPage] = useState<Page>(current);
  useEffect(() => {
    const onChange = () => {
      setPage(current());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return page;
}

export const go = (page: Page) => {
  location.hash = page;
};
