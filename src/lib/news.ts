import { useEffect, useMemo, useState } from "react";
import type { NewsFile } from "../types";
import { rank, type Ranked } from "./relevance";
import { hydrateStories } from "./stories";
import { useStore } from "./store";

export type NewsState = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; news: NewsFile };

/** The live workflow (.github/workflows/live.yml) rewrites this file every five minutes on the "live" branch.
 * GitHub's file server caches it for up to five minutes more. */
export const LIVE_URL = "https://raw.githubusercontent.com/charleshawhite-spec/idea4IR/live/articles.json";

export function fetchNews(): Promise<NewsFile> {
  return fetch(LIVE_URL, { cache: "no-cache" }).then((res) => {
    if (!res.ok) throw new Error(`The live news file returned ${res.status}`);
    return res.json() as Promise<NewsFile>;
  });
}

let request: Promise<NewsFile> | null = null;

/** Loads the news once per page load; the live page polls fetchNews itself. */
function loadNews(): Promise<NewsFile> {
  request ??= fetchNews();
  return request;
}

export function useNews(): NewsState {
  const [state, setState] = useState<NewsState>({ status: "loading" });
  useEffect(() => {
    loadNews().then(
      (news) => setState({ status: "ready", news }),
      (e: Error) => setState({ status: "error", message: e.message }),
    );
  }, []);
  return state;
}

export type BriefState = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; news: NewsFile; ranked: Ranked[] };

/** Today's stories for the current watchlist, ranked by the focus areas. */
export function useBrief(): BriefState {
  const news = useNews();
  const { profile, focus } = useStore();
  if (!profile) throw new Error("useBrief needs a profile");
  const watch = profile.watch;
  const stories = useMemo(() => (news.status === "ready" ? hydrateStories(news.news, watch) : []), [news, watch]);
  const ranked = useMemo(() => rank(stories, focus), [stories, focus]);
  return news.status === "ready" ? { status: "ready", news: news.news, ranked } : news;
}
