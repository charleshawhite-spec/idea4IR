/** "protests" should match "protest": compare on a simple stem when the word is long enough. */
export function stem(word: string): string {
  const w = word.toLowerCase();
  const s = w.replace(/(ing|ed|es|s)$/, "");
  return s.length >= 4 ? s : w;
}

/** True when `text` contains the keyword (or its stem) at a word start. */
export function mentions(text: string, keyword: string): boolean {
  const k = stem(keyword).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^\\p{L}])${k}`, "iu").test(text);
}
