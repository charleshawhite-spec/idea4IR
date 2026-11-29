import { INBOX, useStore, type Clip } from "../lib/store";

/** "Save to notebook" for an article or source. New clips land in the inbox; the notebook page files them. */
export function SaveClip({ clip }: { clip: Omit<Clip, "id" | "added" | "folder" | "text"> }) {
  const { clips, addClip } = useStore();
  const saved = clips.some((c) => c.url === clip.url);
  return saved ? (
    <a className="linkbtn saved-clip" href="#notebook">In your notebook</a>
  ) : (
    <button className="linkbtn" onClick={() => addClip({ ...clip, folder: INBOX, text: "" })}>Save to notebook</button>
  );
}
