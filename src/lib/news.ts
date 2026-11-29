import { useEffect, useMemo, useState } from "react";
import type { News, NewsFile, SummariesFile } from "../types";
import { rank, type Ranked } from "./relevance";
import { hydrateStories } from "./stories";
import { useStore } from "./store";

export type NewsState = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; news: News };

let request: Promise<News> | null = null;

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path} returned ${res.status}`);
  return res.json() as Promise<T>;
}

/** Loads the articles and AI notes once per page load. The deploy workflow writes both every morning. */
function loadNews(): Promise<News> {
  request ??= Promise.all([getJson<NewsFile>("news/articles.json"), getJson<SummariesFile>("news/summaries.json")]).then(([file, summaries]) => ({ ...file, summaries }));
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
