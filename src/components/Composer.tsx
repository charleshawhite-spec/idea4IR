import { useState } from "react";
import { draftFromWords } from "../lib/draft";
import { useProfile, useStore } from "../lib/store";

/** Plain-words entry for a new focus area. The drafting itself is simulated (see lib/draft.ts). */
export function Composer({ example }: { example: string }) {
  const profile = useProfile();
  const { addFocus } = useStore();
  const [words, setWords] = useState("");
  const [added, setAdded] = useState<string | null>(null);
  return (
    <form
      className="composer"
      onSubmit={(e) => {
        e.preventDefault();
        if (!words.trim()) return;
        const draft = draftFromWords(words, profile.watch);
        addFocus(draft);
        setAdded(draft.name);
        setWords("");
      }}
    >
      <label className="label" htmlFor="need">Add a focus area in your own words</label>
      <div className="row">
        <input id="need" type="text" value={words} onChange={(e) => setWords(e.target.value)} placeholder={example} />
        <button className="btn" type="submit">Add focus area</button>
      </div>
      {added && <p className="added" role="status">Added “{added}”. Your alerts are re-ranked. <a href="#focus">Edit keywords and countries</a></p>}
    </form>
  );
}
