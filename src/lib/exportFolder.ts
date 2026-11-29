import type { Clip, Folder } from "./store";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

function download(name: string, type: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}

const fileName = (f: Folder, ext: string) => `${f.name.replace(/[^\p{L}\d -]/gu, "").trim() || "notebook"}.${ext}`;

/** Plain text, for pasting anywhere. */
export function downloadText(f: Folder, clips: Clip[]) {
  const body = clips.map((c) => [c.title || "(untitled note)", c.url, c.meta, c.text && `Note: ${c.text}`, `Added ${day(c.added)}`].filter(Boolean).join("\n"));
  download(fileName(f, "txt"), "text/plain;charset=utf-8", [`${f.name.toUpperCase()}`, `Exported from Early Warning Brief on ${day(new Date().toISOString())}`, "", body.join("\n\n")].join("\n"));
}

/** A .doc file: Word, Pages and Google Docs open HTML saved this way. */
export function downloadWord(f: Folder, clips: Clip[]) {
  const items = clips.map((c) => `<h2>${c.url ? `<a href="${esc(c.url)}">${esc(c.title)}</a>` : esc(c.title || "Untitled note")}</h2>${c.meta ? `<p><i>${esc(c.meta)}</i></p>` : ""}${c.text ? c.text.split("\n").map((l) => `<p>${esc(l)}</p>`).join("") : ""}<p style="color:#666">Added ${day(c.added)}</p>`).join("");
  const html = `<html><head><meta charset="utf-8"><title>${esc(f.name)}</title></head><body style="font-family:Georgia,serif"><h1>${esc(f.name)}</h1><p style="color:#666">Exported from Early Warning Brief on ${day(new Date().toISOString())}</p>${items}</body></html>`;
  download(fileName(f, "doc"), "application/msword", html);
}
