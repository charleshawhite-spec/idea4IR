import { TOPICS } from "../data/topics";
import type { Article, Story } from "../types";
import { country } from "./countries";
import { mentions } from "./text";
import { outlet } from "./outlets";

const STOP = new Set("the and for but not its has was are new who how why out off says after with from that this have says said will over into about amid more than they their been were what when where which while would could should there these those under against again also just still first year years week news live update latest report reports".split(" "));

/** Significant headline words, cut to six letters so "protests" and "protesters" compare equal. */
function wordsOf(title: string, exclude: Set<string>): Set<string> {
  const words = (title.toLowerCase().match(/[\p{L}\d]+/gu) ?? []).filter((w) => w.length >= 3 && !STOP.has(w) && !exclude.has(w));
  return new Set(words.map((w) => w.slice(0, 6)));
}

function overlap(a: Set<string>, b: Set<string>): number {
  let n = 0;
  for (const w of a) if (b.has(w)) n++;
  return n;
}

export function topicOf(articles: Article[]): string | null {
  const text = articles.map((a) => `${a.title} ${a.summary}`).join(" ");
  return TOPICS.find((t) => t.words.some((w) => mentions(text, w)))?.name ?? null;
}

/**
 * Groups each country's articles into stories: an article joins the first story whose headlines
 * share at least two significant words with it. Simple and explainable; a language model would do better.
 */
export function buildStories(articles: Article[], codes: string[]): Story[] {
  const stories: Story[] = [];
  for (const code of codes) {
    const c = country(code);
    const nameWords = new Set(c.name.toLowerCase().split(/\s+/));
    const groups: { words: Set<string>; articles: Article[] }[] = [];
    for (const a of articles.filter((x) => x.countries.includes(code))) {
      const words = wordsOf(a.title, nameWords);
      const g = groups.find((x) => overlap(x.words, words) >= 2);
      if (g) {
        g.articles.push(a);
        words.forEach((w) => g.words.add(w));
      } else groups.push({ words, articles: [a] });
    }
    for (const g of groups) {
      stories.push({
        id: `${code}-${g.articles[0]!.id}`,
        country: c,
        topic: topicOf(g.articles),
        articles: g.articles,
        outlets: [...new Set(g.articles.map((a) => a.outlet))].map(outlet),
      });
    }
  }
  return stories;
}

export const latest = (s: Story) => s.articles[0]!.published;
export const leadImage = (s: Story) => s.articles.find((a) => a.image !== null) ?? null;
