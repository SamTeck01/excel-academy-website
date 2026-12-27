"use client";
import { useState } from "react";
import { api } from "@/lib/client";
import { clock } from "@/lib/resume";
import { useApi } from "@/lib/useApi";
import { ErrorBox, Skeleton } from "@/components/app/ui";
import { Icon } from "@/components/Icon";

type Note = { id: string; text: string; positionMs: number | null };

/** The student's own notes on a course, each tied to a moment in the video. The app shows the same ones. */
export function CourseNotes({ courseId, title, position, onSeek }: { courseId: string; title: string; position: () => number | null; onSeek: (sec: number) => void }) {
  const notes = useApi<Note[]>(`/students/notes?courseId=${encodeURIComponent(courseId)}`, (b) => b.data || []);
  const [edit, setEdit] = useState<{ id?: string; at: number | null } | null>(null),
    [text, setText] = useState(""),
    [asking, setAsking] = useState(""),
    [busy, setBusy] = useState(false),
    [copied, setCopied] = useState(false),
    [error, setError] = useState("");
  const list = notes.data || [];
  const at = (x: Note) => (x.positionMs == null ? null : Math.floor(x.positionMs / 1000));

  const run = async (job: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await job();
      setEdit(null);
      setAsking("");
      setText("");
      notes.reload();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };
  const save = () => {
    const t = text.trim();
    if (!t) return setError("Write something first.");
    run(() => (edit?.id
      ? api(`/students/notes/${edit.id}`, { method: "PATCH", body: JSON.stringify({ text: t }) })
      : api("/students/notes", { method: "POST", body: JSON.stringify({ courseId, text: t, positionMs: edit?.at == null ? null : Math.round(edit.at * 1000) }) })));
  };
  const form = (
    <form className="cn-form" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <label>{edit?.at == null ? "Your note" : `Your note at ${clock(edit.at)}`}
        <textarea rows={4} maxLength={5000} value={text} onChange={(e) => setText(e.target.value)} placeholder="What do you want to remember?" autoFocus />
      </label>
      {error && <p className="rf-error" role="alert">{error}</p>}
      <div><button className="pill-btn pill-btn--solid" disabled={busy}>{busy ? "Saving…" : "Save note"}</button><button type="button" className="pill-btn" onClick={() => { setEdit(null); setError(""); }}>Cancel</button></div>
    </form>
  );
  if (notes.error) return <ErrorBox message={notes.error} onRetry={notes.reload} />;
  if (!notes.data) return <Skeleton h={80} n={2} />;
  return (
    <div className="cn-list">
      {edit && !edit.id ? form : (
        <button type="button" className="pill-btn cn-add" onClick={() => { const p = position(); setText(""); setError(""); setAsking(""); setEdit({ at: p == null ? null : Math.floor(p) }); }}><Icon name="add" size={16} /> Add a note</button>
      )}
      {!list.length && !edit && <p className="cn-none">No notes yet. A note remembers the exact moment in the video.</p>}
      {list.map((x) => (edit?.id === x.id ? <div key={x.id}>{form}</div> : (
        <article key={x.id} className="cn-note">
          <header>
            {at(x) == null ? <span>Note</span> : <button type="button" onClick={() => onSeek(at(x)!)}>Go to {clock(at(x)!)}</button>}
            <button type="button" aria-label="Edit note" onClick={() => { setText(x.text); setError(""); setAsking(""); setEdit({ id: x.id, at: at(x) }); }}><Icon name="note" size={18} /></button>
            <button type="button" aria-label="Delete note" onClick={() => { setError(""); setAsking(x.id); }}><Icon name="trash" size={18} /></button>
          </header>
          <p>{x.text}</p>
          {asking === x.id && (
            <div className="cn-ask" role="alert"><span>Delete this note? You cannot get it back.</span>
              <button type="button" className="pill-btn pill-btn--solid" disabled={busy} onClick={() => run(() => api(`/students/notes/${x.id}`, { method: "DELETE" }))}>Delete note</button>
              <button type="button" className="pill-btn" onClick={() => setAsking("")}>Keep it</button>
              {error && <p className="rf-error">{error}</p>}</div>
          )}
        </article>
      )))}
      {list.length > 0 && (
        <button type="button" className="cn-copy" onClick={() => navigator.clipboard?.writeText([title, ...list.map((x) => `${at(x) == null ? "" : `${clock(at(x)!)}  `}${x.text}`)].join("\n\n")).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2500); }, () => {})}>{copied ? "Copied" : "Copy all my notes"}</button>
      )}
    </div>
  );
}
