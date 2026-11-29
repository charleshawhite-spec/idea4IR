import { useState } from "react";
import { KIND_LABEL } from "../components/ui";
import { matchingFocus } from "../lib/relevance";
import { useRankedAlerts } from "../lib/useAlerts";
import { useT } from "../lib/i18n";
import { useProfile, useStore } from "../lib/store";

const CONFIDENCE = ["", "low", "medium", "high"] as const;

export function Note() {
  const profile = useProfile();
  const { focus, saved } = useStore();
  const t = useT();
  const ranked = useRankedAlerts();
  const pinned = ranked.filter((r) => saved.includes(r.alert.id)).map((r) => r.alert);
  const items = [...pinned, ...ranked.filter((r) => r.score > 0 && !saved.includes(r.alert.id)).map((r) => r.alert)];
  const active = focus.filter((f) => f.on).map((f) => f.name);
  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const [copied, setCopied] = useState("");

  const asText = [
    `MORNING BRIEF FOR ${profile.name.toUpperCase()}, ${today.toUpperCase()} (SAMPLE SCENARIOS, NOT REAL EVENTS)`,
    `Focus areas: ${active.join("; ")}`,
    "",
    ...items.map((a, i) =>
      [`${i + 1}. ${a.title} [${a.level}; confidence ${CONFIDENCE[a.confidence]}; ${a.evidence.length} sources]`, a.summary, `For us: ${a.impact}`, `Next: ${a.steps[0]}`, ""].join("\n"),
    ),
  ].join("\n");

  const copy = () =>
    navigator.clipboard.writeText(asText).then(
      () => setCopied("Copied."),
      () => setCopied("Copy was blocked by the browser. Select the text below instead."),
    );

  return (
    <div className="brief">
      <div className="classif"><span>SAMPLE SCENARIOS · NOT REAL EVENTS</span><span>{today}</span></div>
      <div className="label">To: {profile.name} · {KIND_LABEL[profile.kind]}</div>
      <h1>{t("note.title")}</h1>
      <p>{items.length} development{items.length === 1 ? "" : "s"}: {pinned.length} saved by you, the rest matching your focus areas ({active.join("; ") || "none switched on"}).</p>
      <ol>
        {items.map((a) => (
          <li key={a.id}>
            <b>{a.title}</b>
            <p>{a.summary}</p>
            <p><b>For you:</b> {a.impact} <span className="hint">({matchingFocus(a, focus).map((f) => f.name).join("; ")})</span></p>
            <p className="hint"><b>Sources ({a.evidence.length}):</b> {a.evidence.map((e) => e.source).join("; ")} · Confidence {CONFIDENCE[a.confidence]}</p>
            <p className="hint"><b>Next:</b> {a.steps[0]}</p>
          </li>
        ))}
      </ol>
      <div className="row"><button className="btn" onClick={copy}>Copy note as text</button><span className="hint" aria-live="polite">{copied}</span></div>
      {copied.startsWith("Copy was blocked") && <textarea id="noteText" readOnly rows={10} value={asText} />}
    </div>
  );
}
