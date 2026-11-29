import type { Article, News, Story } from "../types";
import { country } from "./countries";
import { outlet } from "./outlets";

/** Turns the stories grouped by the daily run into full stories for the given countries. */
export function hydrateStories(news: News, codes: string[]): Story[] {
  const want = new Set(codes);
  const byId = new Map(news.articles.map((a) => [a.id, a]));
  const article = (id: string): Article => {
    const a = byId.get(id);
    if (!a) throw new Error(`Story refers to unknown article ${id}`);
    return a;
  };
  return news.stories
    .filter((s) => want.has(s.country))
    .map((s) => {
      const articles = s.articles.map(article);
      return {
        id: s.id,
        country: country(s.country),
        topic: s.topic,
        articles,
        outlets: [...new Set(articles.map((a) => a.outlet))].map(outlet),
        ai: news.summaries.items[s.articles[0]!] ?? null,
      };
    });
}

export const latest = (s: Story) => s.articles[0]!.published;
export const leadImage = (s: Story) => s.articles.find((a) => a.image !== null) ?? null;
