import type { Article, NewsFile, Story } from "../types";
import { country } from "./countries";
import { outlet } from "./outlets";

/** Turns the stories grouped by the hourly run (scripts/fetch-news.mjs) into full stories for the given countries. */
export function hydrateStories(news: NewsFile, codes: string[]): Story[] {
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
      return { id: s.id, country: country(s.country), topic: s.topic, articles, outlets: [...new Set(articles.map((a) => a.outlet))].map(outlet) };
    });
}

export const latest = (s: Story) => s.articles[0]!.published;
export const leadImage = (s: Story) => s.articles.find((a) => a.image !== null) ?? null;

/** "BBC News, Reuters, Le Monde and 12 more": outlet names, cut short for lists. */
export function outletLine(s: Story, max = 4): string {
  const names = s.outlets.map((o) => o.name);
  return names.length <= max ? names.join(", ") : `${names.slice(0, max).join(", ")} and ${names.length - max} more`;
}
