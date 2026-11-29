import { useTranslated } from "../lib/translate";

/** Article text (headline or summary) in the reader's language where the browser can translate it. */
export function Tr({ text }: { text: string }) {
  return <>{useTranslated(text)}</>;
}
