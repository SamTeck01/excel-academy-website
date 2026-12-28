"use client";
import { useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { clock } from "@/lib/resume";
import { Icon } from "@/components/Icon";

/** What the student was looking at when they asked. */
export type About = { courseId?: string; courseTitle?: string; lesson?: string; at?: number; exam?: string; question?: number };
export const aboutText = (a: About) => [a.lesson || a.exam || a.courseTitle, a.at ? `at ${clock(a.at)}` : a.question ? `question ${a.question}` : ""].filter(Boolean).join(", ");
export const timeOf = (t: number | string) => new Date(t).toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" });

/** A photo or PDF in a message. */
export function Attached({ url, kind, name }: { url: string; kind: string; name?: string }) {
  const [bad, setBad] = useState(false);
  if (bad) return <p className="tc-bad"><span>This photo did not load.</span><button type="button" onClick={() => setBad(false)}>Try again</button></p>;
  return kind === "image"
    ? <a className="tc-pic" href={url} target="_blank" rel="noopener noreferrer"><img src={url} alt={name || "Photo"} loading="lazy" onError={() => setBad(true)} /></a>
    : <a className="tc-file" href={url} target="_blank" rel="noopener noreferrer"><Icon name="file" size={18} /> {name || "PDF"}</a>;
}
export type Ready = { data: string; name: string; url: string };
/** The file about to be sent, and the button that picks one. */
export function FileLine({ file, onDrop }: { file: Ready; onDrop: () => void }) {
  return <p className="tc-about">{file.url ? <img src={file.url} alt="" /> : <Icon name="file" size={18} />}<span>{file.name}</span><button type="button" onClick={onDrop} aria-label="Remove file"><Icon name="close" size={14} /></button></p>;
}
export function PickFile({ onFile, onError }: { onFile: (f: Ready) => void; onError: (m: string) => void }) {
  const pick = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" className="tc-add" aria-label="Add a photo or PDF" onClick={() => pick.current?.click()}><Icon name="add" size={20} /></button>
      <input ref={pick} type="file" accept="image/*,application/pdf" hidden onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        onError("");
        try { onFile(await prepare(f)); } catch (err) { onError((err as Error).message); }
      }} />
    </>
  );
}

/** Keeps the newest message in view unless the student has scrolled up. */
export function useStick(dep: unknown) {
  const box = useRef<HTMLDivElement>(null), low = useRef(true);
  useLayoutEffect(() => { if (low.current && box.current) box.current.scrollTop = box.current.scrollHeight; }, [dep]);
  const onScroll = () => { const b = box.current; if (b) low.current = b.scrollHeight - b.scrollTop - b.clientHeight < 80; };
  return { box, onScroll, follow: () => { low.current = true; } };
}

export function Box({ value, onChange, onSend, busy, hint, max, about, clearAbout, extra, preview, canSend }: {
  value: string; onChange: (v: string) => void; onSend: () => void; busy: boolean; hint: string; max: number;
  about?: About | null; clearAbout?: () => void; extra?: ReactNode; preview?: ReactNode; canSend?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const t = ref.current;
    if (t) { t.style.height = "auto"; t.style.height = `${Math.min(t.scrollHeight, 150)}px`; }
  }, [value]);
  const ready = !busy && (canSend || !!value.trim());
  const key = (e: KeyboardEvent) => {
    // Enter sends where there is a real keyboard; on phones it starts a new line.
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); if (ready) onSend(); }
  };
  return (
    <form className="tc-box" onSubmit={(e: FormEvent) => { e.preventDefault(); if (ready) onSend(); }}>
      {about && aboutText(about) && <p className="tc-about"><span>About: {aboutText(about)}</span><button type="button" onClick={clearAbout} aria-label="Remove what this is about"><Icon name="close" size={14} /></button></p>}
      {preview}
      <div className="tc-row">
        {extra}
        <textarea ref={ref} rows={1} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} onKeyDown={key} placeholder={hint} aria-label={hint} />
        <button className="tc-send" disabled={!ready} aria-label={busy ? "Sending" : "Send"}><Icon name="arrow" size={20} /></button>
      </div>
    </form>
  );
}

const MAX_FILE = 700 * 1024;
const base64 = (f: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = no; r.readAsDataURL(f); });
/** Photos are made smaller to fit; PDFs are sent as they are. */
export async function prepare(file: File): Promise<{ data: string; name: string; url: string }> {
  if (file.type === "application/pdf") {
    if (file.size > MAX_FILE) throw new Error(`This PDF is ${(file.size / 1048576).toFixed(1)} MB. The limit is 700 KB. Send a photo of the page instead.`);
    return { data: await base64(file), name: file.name, url: "" };
  }
  const pic = await createImageBitmap(file).catch(() => { throw new Error("This file can't be sent. Choose a photo or a PDF."); });
  for (const [side, q] of [[1600, 0.82], [1280, 0.7], [960, 0.6]] as const) {
    const k = Math.min(1, side / Math.max(pic.width, pic.height));
    const c = Object.assign(document.createElement("canvas"), { width: Math.round(pic.width * k), height: Math.round(pic.height * k) });
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(pic, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", q));
    if (blob && blob.size <= MAX_FILE) return { data: await base64(blob), name: file.name.replace(/\.\w+$/, "") + ".jpg", url: URL.createObjectURL(blob) };
  }
  throw new Error("This photo is too large. Try another one.");
}

export const day = (t: number) => {
  const d = new Date(t), today = new Date(), y = new Date(Date.now() - 864e5);
  return d.toDateString() === today.toDateString() ? "Today" : d.toDateString() === y.toDateString() ? "Yesterday" : d.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
};

