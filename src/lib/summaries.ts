import { useEffect, useState } from "react";
import type { Story } from "../types";

/** public/news/summaries.json, written hourly by scripts/summarize.mjs. */
export interface SummaryItem {
  articles: string[]; // the story's article ids when the summary was written
  read: number; // how many of them the model was given (the newest)
  bluf: string; // the bottom line in one sentence
  summary: string;
  watch: string; // an expected event the articles mention, or ""
  generatedAt: string;
}
export interface SummariesFile {
  model: string;
  items: SummaryItem[];
}

let request: Promise<SummariesFile> | null = null;
const load = () =>
  (request ??= fetch("news/summaries.json", { cache: "no-cache" }).then((r) => {
    if (!r.ok) throw new Error(`news/summaries.json returned ${r.status}`);
    return r.json() as Promise<SummariesFile>;
  }));

/** The whole summaries file, for pages that pair many stories with their summaries. */
export function useSummaries(): SummariesFile | null {
  const [file, setFile] = useState<SummariesFile | null>(null);
  useEffect(() => {
    load().then(setFile, (e: Error) => console.warn(e.message));
  }, []);
  return file;
}

/** The summary in the file for a story: the one written from any of its articles. */
export const summaryFor = (file: SummariesFile, story: Story) => {
  const ids = new Set(story.articles.map((a) => a.id));
  return file.items.find((i) => i.articles.some((id) => ids.has(id))) ?? null;
};

/** The AI summary written for this story, matched by its lead article or any article it shares. */
export function useSummary(story: Story): { item: SummaryItem; model: string } | null {
  const [file, setFile] = useState<SummariesFile | null>(null);
  useEffect(() => {
    load().then(setFile, (e: Error) => console.warn(e.message));
  }, []);
  if (!file) return null;
  const ids = new Set(story.articles.map((a) => a.id));
  const item = file.items.find((i) => i.articles.some((id) => ids.has(id)));
  return item ? { item, model: file.model } : null;
}
