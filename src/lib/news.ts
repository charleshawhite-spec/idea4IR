import { useEffect, useMemo, useState } from "react";
import type { NewsFile } from "../types";
import { rank, type Ranked } from "./relevance";
import { buildStories } from "./stories";
import { useStore } from "./store";

export type NewsState = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; news: NewsFile };

let request: Promise<NewsFile> | null = null;

/** Loads news/articles.json once per page load. The deploy workflow writes it every hour. */
function loadNews(): Promise<NewsFile> {
  request ??= fetch("news/articles.json", { cache: "no-cache" }).then((res) => {
    if (!res.ok) throw new Error(`news/articles.json returned ${res.status}`);
    return res.json() as Promise<NewsFile>;
  });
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
  const stories = useMemo(() => (news.status === "ready" ? buildStories(news.news.articles, watch) : []), [news, watch]);
  const ranked = useMemo(() => rank(stories, focus), [stories, focus]);
  return news.status === "ready" ? { status: "ready", news: news.news, ranked } : news;
}
