import { useEffect, useRef, useState } from "react";

/** Files on the "live" branch, rewritten every five minutes by .github/workflows/live.yml.
 * GitHub's file server caches them for up to five minutes more. */
export type LiveFile = "articles.json" | "osint.json" | "flights.json";
export const liveUrl = (file: LiveFile) => `https://raw.githubusercontent.com/charleshawhite-spec/idea4IR/live/${file}`;

export type LiveState<T> = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; file: T; checked: Date };

const POLL_MS = 60_000;

/** Loads a live file and checks it again every minute while the tab is visible.
 * `fresh` holds the ids that appeared after the page was opened. */
export function useLiveFile<T>(file: LiveFile, idsOf: (f: T) => string[]): { state: LiveState<T>; fresh: Set<string> } {
  const [state, setState] = useState<LiveState<T>>({ status: "loading" });
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    const poll = () => {
      if (document.visibilityState === "hidden" && seen.current) return;
      fetch(liveUrl(file), { cache: "no-cache" })
        .then((res) => {
          if (!res.ok) throw new Error(`${file} returned ${res.status}`);
          return res.json() as Promise<T>;
        })
        .then(
          (f) => {
            const ids = idsOf(f);
            if (seen.current) {
              const added = ids.filter((id) => !seen.current!.has(id));
              if (added.length > 0) setFresh((old) => new Set([...old, ...added]));
            }
            seen.current = new Set(ids);
            setState({ status: "ready", file: f, checked: new Date() });
          },
          (e: Error) => setState((old) => (old.status === "ready" ? old : { status: "error", message: e.message })),
        );
    };
    poll();
    const timer = setInterval(poll, POLL_MS);
    document.addEventListener("visibilitychange", poll);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [file]);
  return { state, fresh };
}
