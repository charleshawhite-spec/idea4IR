import type { FocusArea, Story } from "../types";
import { latest } from "./stories";
import { mentions } from "./text";

const PRIORITY_WEIGHT = { high: 1.5, normal: 1, low: 0.5 } as const;

const storyText = (s: Story) => s.articles.map((a) => `${a.title} ${a.summary}`).join(" ");

export function keywordHits(s: Story, f: FocusArea): string[] {
  const text = storyText(s);
  return f.keywords.filter((k) => mentions(text, k));
}

export function focusScore(s: Story, f: FocusArea): number {
  if (!f.on) return 0;
  if (f.countries.length > 0 && !f.countries.includes(s.country.code)) return 0;
  const hits = keywordHits(s, f).length;
  return hits === 0 ? 0 : Math.min(5, 2 + hits) * PRIORITY_WEIGHT[f.priority];
}

export function matchingFocus(s: Story, focus: FocusArea[]): FocusArea[] {
  return focus.filter((f) => focusScore(s, f) > 0);
}

export interface Ranked {
  story: Story;
  score: number; // 0 = matches no focus area
}

/** Focus-area matches first; then more independent outlets; then newest. */
export function rank(stories: Story[], focus: FocusArea[]): Ranked[] {
  return stories
    .map((story) => {
      const s = focus.reduce((sum, f) => sum + focusScore(story, f), 0);
      return { story, score: s === 0 ? 0 : Math.round(s + story.outlets.length) };
    })
    .sort((x, y) => y.score - x.score || y.story.outlets.length - x.story.outlets.length || latest(y.story).localeCompare(latest(x.story)));
}
