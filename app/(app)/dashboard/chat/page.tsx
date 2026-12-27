"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { api, useStore } from "@/lib/client";
import { clock } from "@/lib/resume";
import { useApi, useMyCourses } from "@/lib/useApi";
import { AnswerText } from "@/components/app/AnswerText";
import { ErrorBox, PageHead, Skeleton } from "@/components/app/ui";
import { Icon } from "@/components/Icon";

/** What the student was looking at when they asked. */
type About = { courseId?: string; courseTitle?: string; lesson?: string; at?: number; exam?: string; question?: number };
type Msg = { id: string; body: string; senderRole: string; sentAt: number; attachment?: { url: string; kind: string; name?: string } | null; context?: About | null };
type Ai = { id: string; role: string; text: string; source?: string | null; unsure?: boolean; helpful?: boolean | null; context?: About | null };
type AiStatus = { on: boolean; allowed: boolean; limit: number; left: number; messages: Ai[] };

const WHATSAPP = "https://wa.me/2348094579949?text=Hello%20Excel%20Academy%2C%20I%20need%20help%20with%20a%20topic.";
const aboutText = (a: About) => [a.lesson || a.exam || a.courseTitle, a.at ? `at ${clock(a.at)}` : a.question ? `question ${a.question}` : ""].filter(Boolean).join(", ");

/** Chat with the tutors, and with the AI tutor when it is switched on. */
export default function ChatPage() {
  const [tab, setTab] = useState<"team" | "ai">("team"),
    [about, setAbout] = useState<About | null>(null),
    [draft, setDraft] = useState("");
  const ai = useApi<AiStatus>("/ai-tutor", (b) => b.data);
  const wantsAi = useRef(false);

  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const a: About = { courseId: p.get("course") || undefined, courseTitle: p.get("title") || undefined, lesson: p.get("lesson") || undefined, at: Number(p.get("at")) || undefined };
    if (a.courseId) setAbout(a);
    wantsAi.current = p.get("to") === "ai";
  }, []);
  const hasAi = !!ai.data?.on;
  useEffect(() => { if (hasAi && wantsAi.current) setTab("ai"); }, [hasAi]);

  return (
    <div className="tc-page">
      <PageHead title="Ask a tutor" sub="Questions about a topic, a video, a payment or your account." />
      {hasAi && (
        <div className="p-tabs" role="tablist" aria-label="Who to ask">
          <button role="tab" aria-selected={tab === "team"} className={tab === "team" ? "is-active" : undefined} onClick={() => setTab("team")}>Tutors and support</button>
          <button role="tab" aria-selected={tab === "ai"} className={tab === "ai" ? "is-active" : undefined} onClick={() => setTab("ai")}>AI tutor</button>
        </div>
      )}
      {tab === "ai" && ai.data
        ? <AiChat key="ai" status={ai.data} about={about} clearAbout={() => setAbout(null)} toTeam={(q) => { setDraft(q); setTab("team"); }} />
        : <TeamChat key="team" about={about} clearAbout={() => setAbout(null)} draft={draft} />}
    </div>
  );
}

/** Keeps the newest message in view unless the student has scrolled up. */
function useStick(dep: unknown) {
  const box = useRef<HTMLDivElement>(null), low = useRef(true);
  useLayoutEffect(() => { if (low.current && box.current) box.current.scrollTop = box.current.scrollHeight; }, [dep]);
  const onScroll = () => { const b = box.current; if (b) low.current = b.scrollHeight - b.scrollTop - b.clientHeight < 80; };
  return { box, onScroll, follow: () => { low.current = true; } };
}

function Box({ value, onChange, onSend, busy, hint, max, about, clearAbout, extra, preview, canSend }: {
  value: string; onChange: (v: string) => void; onSend: () => void; busy: boolean; hint: string; max: number;
  about: About | null; clearAbout: () => void; extra?: ReactNode; preview?: ReactNode; canSend?: boolean;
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
async function prepare(file: File): Promise<{ data: string; name: string; url: string }> {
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

const day = (t: number) => {
  const d = new Date(t), today = new Date(), y = new Date(Date.now() - 864e5);
  return d.toDateString() === today.toDateString() ? "Today" : d.toDateString() === y.toDateString() ? "Yesterday" : d.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
};

function TeamChat({ about, clearAbout, draft }: { about: About | null; clearAbout: () => void; draft: string }) {
  const { user } = useStore();
  const [msgs, setMsgs] = useState<Msg[] | null>(null),
    [more, setMore] = useState(false),
    [text, setText] = useState(draft),
    [file, setFile] = useState<Awaited<ReturnType<typeof prepare>> | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [failed, setFailed] = useState("");
  const pick = useRef<HTMLInputElement>(null), first = useRef(true), readTo = useRef("");
  const stick = useStick(msgs?.[msgs.length - 1]?.id);
  const base = `/chat/conversations/${user?.uid}`;

  const add = (list: Msg[]) => setMsgs((old) => {
    const by = new Map((old || []).map((m) => [m.id, m]));
    for (const m of list) by.set(m.id, m);
    return [...by.values()].sort((a, b) => a.sentAt - b.sentAt);
  });
  const load = useCallback(async () => {
    try {
      const { data } = await api<{ data: { messages: Msg[]; hasMore: boolean } }>(`${base}/messages?limit=50`);
      add(data.messages);
      if (first.current) setMore(data.hasMore);
      first.current = false;
      setFailed("");
      const last = [...data.messages].reverse().find((m) => m.senderRole === "admin");
      if (last && readTo.current !== last.id) {
        readTo.current = last.id;
        api(`${base}/read`, { method: "PATCH" }).catch(() => {});
      }
    } catch (e) {
      // A missed refresh is tried again shortly; only a chat that never opened needs a message.
      if (first.current) setFailed((e as Error).message);
    }
  }, [base]);

  useEffect(() => {
    load();
    const t = setInterval(() => document.visibilityState === "visible" && load(), 6000);
    return () => clearInterval(t);
  }, [load]);

  const older = async () => {
    try {
      const { data } = await api<{ data: { messages: Msg[]; hasMore: boolean } }>(`${base}/messages?limit=50&before=${encodeURIComponent(msgs![0].id)}`);
      add(data.messages);
      setMore(data.hasMore);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const send = async () => {
    setBusy(true);
    setError("");
    try {
      const { data } = await api<{ data: Msg }>(`${base}/messages`, { method: "POST", body: JSON.stringify({ body: text.trim(), ...(file ? { attachment: file.data, fileName: file.name } : {}), ...(about ? { context: about } : {}) }) });
      stick.follow();
      add([data]);
      setText("");
      setFile(null);
      clearAbout();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };

  if (failed && !msgs) return <ErrorBox message={failed} onRetry={load} />;
  return (
    <section className="tc" aria-label="Chat with Excel Academy">
      <div className="tc-list" ref={stick.box} onScroll={stick.onScroll} aria-live="polite">
        {!msgs ? <Skeleton h={56} n={4} /> : !msgs.length ? (
          <div className="tc-empty">
            <h2>Ask us anything</h2>
            <p>Send your question, a photo or a PDF. We will notify you when we reply.</p>
            <p><a href={WHATSAPP} target="_blank" rel="noopener noreferrer">Chat on WhatsApp instead</a></p>
          </div>
        ) : (
          <>
            {more && <button type="button" className="pill-btn tc-more" onClick={older}>Show earlier messages</button>}
            {msgs.map((m, i) => (
              <div key={m.id} className="tc-item">
                {(!i || day(msgs[i - 1].sentAt) !== day(m.sentAt)) && <p className="tc-day">{day(m.sentAt)}</p>}
                <div className={`tc-msg${m.senderRole === "admin" ? "" : " is-mine"}`}>
                  {m.context && aboutText(m.context) && <small className="tc-ctx">{aboutText(m.context)}</small>}
                  {m.attachment && (m.attachment.kind === "image"
                    ? <a className="tc-pic" href={m.attachment.url} target="_blank" rel="noopener noreferrer"><img src={m.attachment.url} alt={m.attachment.name || "Photo"} loading="lazy" /></a>
                    : <a className="tc-file" href={m.attachment.url} target="_blank" rel="noopener noreferrer"><Icon name="file" size={18} /> {m.attachment.name || "PDF"}</a>)}
                  {m.body && <p>{m.body}</p>}
                  <time>{new Date(m.sentAt).toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" })}</time>
                </div>
              </div>
            ))}
            {msgs[msgs.length - 1].senderRole !== "admin" && <p className="tc-day">We will notify you when we reply</p>}
          </>
        )}
      </div>
      {error && <p className="rf-error" role="alert">{error}</p>}
      <Box value={text} onChange={setText} onSend={send} busy={busy} hint="Write a message" max={4000} about={about} clearAbout={clearAbout} canSend={!!file}
        preview={file && <p className="tc-about">{file.url ? <img src={file.url} alt="" /> : <Icon name="file" size={18} />}<span>{file.name}</span><button type="button" onClick={() => setFile(null)} aria-label="Remove file"><Icon name="close" size={14} /></button></p>}
        extra={
          <>
            <button type="button" className="tc-add" aria-label="Add a photo or PDF" onClick={() => pick.current?.click()}><Icon name="add" size={20} /></button>
            <input ref={pick} type="file" accept="image/*,application/pdf" hidden onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              setError("");
              try { setFile(await prepare(f)); } catch (err) { setError((err as Error).message); }
            }} />
          </>
        } />
    </section>
  );
}

function AiChat({ status, about, clearAbout, toTeam }: { status: AiStatus; about: About | null; clearAbout: () => void; toTeam: (question: string) => void }) {
  const mine = useMyCourses();
  const [msgs, setMsgs] = useState(status.messages),
    [left, setLeft] = useState(status.left),
    [text, setText] = useState(""),
    [asking, setAsking] = useState(""),
    [failed, setFailed] = useState({ q: "", why: "" }),
    [course, setCourse] = useState("");
  const stick = useStick(`${msgs.length} ${asking} ${failed.q}`);
  const courses = mine.data || [];
  const chosen = courses.find((c) => c.id === course) || (courses.length === 1 ? courses[0] : undefined);
  const ctx: About | null = about || (chosen ? { courseId: chosen.id, courseTitle: chosen.title } : null);

  const ask = async (q: string) => {
    stick.follow();
    setAsking(q);
    setText("");
    setFailed({ q: "", why: "" });
    try {
      const { data } = await api<{ data: { question: Ai; answer: Ai; left: number } }>("/ai-tutor/ask", { method: "POST", body: JSON.stringify({ question: q, ...(ctx ? { context: ctx } : {}) }) });
      setMsgs((m) => [...m, data.question, data.answer]);
      setLeft(data.left);
    } catch (e) {
      const why = (e as Error).message;
      if (why.startsWith("You have used today's")) setLeft(0);
      setFailed({ q, why });
    }
    setAsking("");
  };
  const rate = (id: string, helpful: boolean) => {
    const was = msgs.find((m) => m.id === id)?.helpful;
    const set = (h?: boolean | null) => setMsgs((l) => l.map((m) => (m.id === id ? { ...m, helpful: h } : m)));
    set(helpful);
    api(`/ai-tutor/messages/${id}/helpful`, { method: "POST", body: JSON.stringify({ helpful }) }).catch(() => set(was));
  };

  if (!status.allowed) {
    return (
      <div className="tc-empty tc-empty--card">
        <h2>AI tutor comes with any course you buy</h2>
        <p>You can still message our team for free.</p>
        <p><a className="pill-btn pill-btn--solid" href="/dashboard/explore">See courses</a> <button type="button" className="pill-btn" onClick={() => toTeam("")}>Message the team</button></p>
      </div>
    );
  }
  const ideas = about?.lesson
    ? [`Explain ${about.lesson} in simple words`, "Give me a short example with figures", "What do examiners ask about this?"]
    : ["How do I plan my revision?", "How should I answer theory questions?"];
  return (
    <section className="tc" aria-label="AI tutor">
      <div className="tc-list" ref={stick.box} onScroll={stick.onScroll} aria-live="polite">
        {!msgs.length && !asking && !failed.q && (
          <div className="tc-empty">
            <h2>What do you want to understand?</h2>
            <div className="tc-ideas">{ideas.map((i) => <button type="button" key={i} onClick={() => ask(i)} disabled={left <= 0}>{i}</button>)}</div>
          </div>
        )}
        {msgs.map((m, i) => (m.role === "user" ? (
          <div key={m.id} className="tc-msg is-mine">{m.context && aboutText(m.context) && <small className="tc-ctx">{aboutText(m.context)}</small>}<p>{m.text}</p></div>
        ) : (
          <div key={m.id} className="tc-msg tc-msg--ai">
            <AnswerText text={m.text} />
            {m.source && <p className="tc-source"><Icon name="book" size={16} /> From the notes: {m.source}</p>}
            {m.unsure ? <button type="button" className="pill-btn" onClick={() => toTeam(msgs[i - 1]?.text || "")}>Talk to a real tutor</button> : (
              <p className="tc-rate"><span>{m.helpful == null ? "Was this helpful?" : "Thank you"}</span>
                <button type="button" aria-pressed={m.helpful === true} onClick={() => rate(m.id, true)}>Yes</button>
                <button type="button" aria-pressed={m.helpful === false} onClick={() => rate(m.id, false)}>No</button></p>
            )}
          </div>
        )))}
        {asking && <><div className="tc-msg is-mine"><p>{asking}</p></div><p className="tc-day">Working on your answer…</p></>}
        {failed.q && left > 0 && (
          <><div className="tc-msg is-mine"><p>{failed.q}</p></div>
            <div className="tc-msg"><p>{failed.why}</p><button type="button" className="pill-btn" onClick={() => ask(failed.q)}>Try again</button></div></>
        )}
      </div>
      {left <= 0 ? (
        <div className="tc-out"><p><strong>You have used today&apos;s questions.</strong> You can ask again tomorrow. A real tutor can still help you today.</p>
          <button type="button" className="pill-btn pill-btn--solid" onClick={() => toTeam(failed.q)}>Talk to a real tutor</button></div>
      ) : (
        <>
          {!about && courses.length > 1 && (
            <label className="tc-course">Course
              <select value={course} onChange={(e) => setCourse(e.target.value)}>
                <option value="">Any course</option>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </label>
          )}
          <Box value={text} onChange={setText} onSend={() => ask(text.trim())} busy={!!asking} hint={about?.lesson ? "Ask about this video" : "Ask about your course"} max={1500} about={about} clearAbout={clearAbout} />
          <p className="tc-small">AI can make mistakes. Check with a tutor if you are not sure. {left} question{left === 1 ? "" : "s"} left today.</p>
        </>
      )}
    </section>
  );
}
