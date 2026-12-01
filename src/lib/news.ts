import { useEffect, useMemo, useState } from "react";
import type { NewsFile } from "../types";
import { liveUrl } from "./live";
import { registerSources } from "./outlets";
import { rank, type Ranked } from "./relevance";
import { hydrateStories } from "./stories";
import { useStore } from "./store";

export type NewsState = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; news: NewsFile };

export function fetchNews(): Promise<NewsFile> {
  return fetch(liveUrl("articles.json"), { cache: "no-cache" }).then((res) => {
    if (!res.ok) throw new Error(`The live news file returned ${res.status}`);
    return res.json() as Promise<NewsFile>;
  }).then((news) => {
    registerSources(news.sources ?? {}); // TRANSITION: remove "?? {}" once the live file has "sources"
    return news;
  });
}

let request: Promise<NewsFile> | null = null;

/** Loads the news once per page load; the Live page polls the file itself. */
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
