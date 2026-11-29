import { useEffect, useState } from "react";
import type { Lang } from "./i18n";
import { useStore } from "./store";

// Headlines are translated by the browser's own on-device Translator API (Chrome 138+ on a computer).
// It is free and nothing leaves the reader's computer. Other browsers keep headlines in English.

interface BrowserTranslator {
  translate(text: string): Promise<string>;
}
interface TranslatorApi {
  availability(o: { sourceLanguage: string; targetLanguage: string }): Promise<"unavailable" | "downloadable" | "downloading" | "available">;
  create(o: { sourceLanguage: string; targetLanguage: string }): Promise<BrowserTranslator>;
}
const api = (globalThis as { Translator?: TranslatorApi }).Translator;

export type TranslateSupport = "english" | "browser" | "none";

const translators = new Map<Lang, Promise<BrowserTranslator | null>>();
const done = new Map<string, string>();

/**
 * Starts (or reuses) the translator for a language. Call it from the language picker's change
 * handler: the first download of a language model needs that click.
 */
export function prepareTranslator(lang: Lang): Promise<BrowserTranslator | null> {
  if (lang === "en" || !api) return Promise.resolve(null);
  let t = translators.get(lang);
  if (!t) {
    const pair = { sourceLanguage: "en", targetLanguage: lang };
    t = api.availability(pair).then((a) => (a === "unavailable" ? null : api.create(pair)));
    translators.set(lang, t);
  }
  return t;
}

/** Whether headlines can be shown in the chosen language; "pending" while the browser checks. */
export function useTranslateSupport(): TranslateSupport | "pending" {
  const { lang } = useStore();
  const [support, setSupport] = useState<TranslateSupport | "pending">("pending");
  useEffect(() => {
    if (lang === "en") return setSupport("english");
    let live = true;
    setSupport("pending");
    prepareTranslator(lang).then(
      (t) => live && setSupport(t ? "browser" : "none"),
      () => live && setSupport("none"),
    );
    return () => {
      live = false;
    };
  }, [lang]);
  return support;
}

/** The text in the reader's language when the browser can translate it, else the English original. */
export function useTranslated(text: string): string {
  const { lang } = useStore();
  const key = `${lang}\u0000${text}`;
  const [out, setOut] = useState(done.get(key) ?? text);
  useEffect(() => {
    setOut(done.get(key) ?? text);
    if (lang === "en" || done.has(key)) return;
    let live = true;
    prepareTranslator(lang)
      .then((t) => t?.translate(text))
      .then((r) => {
        if (r === undefined) return;
        done.set(key, r);
        if (live) setOut(r);
      })
      .catch((e: Error) => console.warn(`Translation to ${lang} failed: ${e.message}`));
    return () => {
      live = false;
    };
  }, [key, lang, text]);
  return out;
}
