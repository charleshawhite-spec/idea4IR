import { useState } from "react";
import { draftFromWords } from "../lib/draft";
import { go } from "../lib/route";
import { useProfile, useStore } from "../lib/store";

/** Plain-words entry for a new focus area. The drafting itself is simulated (see lib/draft.ts). */
export function Composer({ example }: { example: string }) {
  const profile = useProfile();
  const { addFocus } = useStore();
  const [words, setWords] = useState("");
  return (
    <form
      className="composer"
      onSubmit={(e) => {
        e.preventDefault();
        if (!words.trim()) return;
        addFocus(draftFromWords(words, profile.watch));
        setWords("");
        go("focus");
      }}
    >
      <label className="label" htmlFor="need">Tell the assistant what to watch, in your own words</label>
      <div className="row">
        <input id="need" type="text" value={words} onChange={(e) => setWords(e.target.value)} placeholder={example} />
        <button className="btn" type="submit">Set up focus area</button>
      </div>
    </form>
  );
}
