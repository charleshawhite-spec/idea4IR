import { useState } from "react";
import { downloadText, downloadWord } from "../lib/exportFolder";
import { INBOX, useStore, type Clip, type Folder } from "../lib/store";

const KIND_LABEL: Record<Clip["kind"], string> = { note: "Note", article: "Article", source: "Source" };
const DRAG_TYPE = "text/x-clip-id";

export function Notebook() {
  const { folders, clips, addFolder, addClip } = useStore();
  const [openId, setOpenId] = useState(INBOX);
  const [newName, setNewName] = useState("");
  const folder = folders.find((f) => f.id === openId) ?? folders[0]!;
  const inFolder = clips.filter((c) => c.folder === folder.id);

  return (
    <div className="stack">
      <div className="page-head">
        <h1>Notebook</h1>
        <p className="hint">Keep notes on what you want to follow up, and file the articles and sources you saved. Drag an item onto a folder to move it. Saved in this browser only.</p>
      </div>
      <div className="notebook">
        <aside className="folders" aria-label="Folders">
          <ul>
            {folders.map((f) => (
              <FolderRow key={f.id} f={f} count={clips.filter((c) => c.folder === f.id).length} open={f.id === folder.id} onOpen={() => setOpenId(f.id)} />
            ))}
          </ul>
          <form className="row" onSubmit={(e) => { e.preventDefault(); const v = newName.trim(); if (v) { addFolder(v); setNewName(""); } }}>
            <input id="newFolder" aria-label="New folder name" placeholder="New folder" value={newName} onChange={(e) => setNewName(e.target.value)} />
            <button className="btn ghost small" type="submit">Add</button>
          </form>
        </aside>
        <section className="folder-view">
          <FolderHead f={folder} onRemoved={() => setOpenId(INBOX)} />
          <div className="row">
            <button className="btn small" onClick={() => addClip({ folder: folder.id, kind: "note", title: "", url: null, meta: "", text: "" })}>New note</button>
            {inFolder.length > 0 && <>
              <button className="btn ghost small" onClick={() => downloadWord(folder, inFolder)}>Download for Word</button>
              <button className="btn ghost small" onClick={() => downloadText(folder, inFolder)}>Download as text</button>
            </>}
          </div>
          {inFolder.length === 0 && <p className="hint">{folder.id === INBOX ? "Nothing here yet. Use “Save to notebook” on any article or source, or write a note." : "Empty. Drag items here from another folder, or write a note."}</p>}
          <ul className="clips">{inFolder.map((c) => <ClipRow key={c.id} c={c} folders={folders} />)}</ul>
        </section>
      </div>
    </div>
  );
}

function FolderRow({ f, count, open, onOpen }: { f: Folder; count: number; open: boolean; onOpen: () => void }) {
  const { updateClip } = useStore();
  const [over, setOver] = useState(false);
  return (
    <li className={`${open ? "open" : ""}${over ? " over" : ""}`}
      onDragOver={(e) => { if (e.dataTransfer.types.includes(DRAG_TYPE)) { e.preventDefault(); setOver(true); } }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); updateClip(e.dataTransfer.getData(DRAG_TYPE), { folder: f.id }); }}>
      <button aria-current={open ? "true" : undefined} onClick={onOpen}><span>{f.name}</span><span className="mono">{count}</span></button>
    </li>
  );
}

function FolderHead({ f, onRemoved }: { f: Folder; onRemoved: () => void }) {
  const { renameFolder, removeFolder } = useStore();
  const [confirm, setConfirm] = useState(false);
  if (f.id === INBOX) return <h2>Inbox</h2>;
  return (
    <div className="row folder-head">
      <input className="folder-name" aria-label="Folder name" value={f.name} onChange={(e) => renameFolder(f.id, e.target.value)} />
      {confirm ? (
        <span className="row"><span>Delete the folder and everything in it?</span>
          <button className="btn danger small" onClick={() => { removeFolder(f.id); onRemoved(); }}>Delete</button>
          <button className="btn ghost small" onClick={() => setConfirm(false)}>Keep</button></span>
      ) : <button className="linkbtn" onClick={() => setConfirm(true)}>Delete folder</button>}
    </div>
  );
}

function ClipRow({ c, folders }: { c: Clip; folders: Folder[] }) {
  const { updateClip, removeClip } = useStore();
  return (
    <li className="clip" draggable onDragStart={(e) => { e.dataTransfer.setData(DRAG_TYPE, c.id); e.dataTransfer.effectAllowed = "move"; }}>
      <div className="clip-top">
        <span className="clip-kind">{KIND_LABEL[c.kind]}</span>
        {c.kind === "note"
          ? <input className="grow clip-title" aria-label="Note title" placeholder="Title" value={c.title} onChange={(e) => updateClip(c.id, { title: e.target.value })} />
          : <span className="grow"><a href={c.url ?? undefined} target="_blank" rel="noreferrer">{c.title}</a><br /><span className="hint">{c.meta}</span></span>}
        <select aria-label="Move to folder" value={c.folder} onChange={(e) => updateClip(c.id, { folder: e.target.value })}>
          {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
        <button className="linkbtn" onClick={() => removeClip(c.id)}>Remove</button>
      </div>
      <textarea aria-label="Your note" rows={c.kind === "note" ? 4 : 2} placeholder={c.kind === "note" ? "What do you want to read about or follow up?" : "Why you saved this (optional)"} value={c.text} onChange={(e) => updateClip(c.id, { text: e.target.value })} />
      <span className="hint">Added {new Date(c.added).toLocaleDateString(document.documentElement.lang, { day: "numeric", month: "short" })}</span>
    </li>
  );
}
