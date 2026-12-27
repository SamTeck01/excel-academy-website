"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, fileUrl, useStore } from "@/lib/client";
import { useApi, useMyCourses } from "@/lib/useApi";
import { Attached, Box, FileLine, PickFile, aboutText, day, timeOf, useStick, type About, type Ready } from "@/components/app/chatkit";
import { AnswerText } from "@/components/app/AnswerText";
import { ErrorBox, PageHead, Skeleton } from "@/components/app/ui";
import { Icon } from "@/components/Icon";

type Msg = { id: string; body: string; senderRole: string; sentAt: number; attachment?: { url: string; kind: string; name?: string } | null; context?: About | null };
type Ai = { id: string; role: string; text: string; source?: string | null; unsure?: boolean; helpful?: boolean | null; context?: About | null };
type Thread = { withUid: string; withName: string; groupId?: string | null; groupTitle?: string | null; unread: number };
type AiStatus = { on: boolean; allowed: boolean; limit: number; left: number; messages: Ai[] };

const WHATSAPP = "https://wa.me/2348094579949?text=Hello%20Excel%20Academy%2C%20I%20need%20help%20with%20a%20topic.";

/** Chat with the tutors, and with the AI tutor when it is switched on. */
export default function ChatPage() {
  const [tab, setTab] = useState("team"),
    [about, setAbout] = useState<About | null>(null),
    [draft, setDraft] = useState("");
  const ai = useApi<AiStatus>("/ai-tutor", (b) => b.data);
  const talks = useApi<Thread[]>("/admin-chat/threads", (b) => b.data?.threads || []);
  // Someone who runs a study group, opened from that group.
  const [asked, setAsked] = useState<Thread | null>(null);
  const people = [...(talks.data || [])];
  if (asked && !people.some((t) => t.withUid === asked.withUid)) people.unshift(asked);
  const person = people.find((t) => t.withUid === tab);
  const wantsAi = useRef(false);

  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const a: About = { courseId: p.get("course") || undefined, courseTitle: p.get("title") || undefined, lesson: p.get("lesson") || undefined, at: Number(p.get("at")) || undefined };
    if (a.courseId) setAbout(a);
    wantsAi.current = p.get("to") === "ai";
    const uid = p.get("with");
    if (uid) {
      setAsked({ withUid: uid, withName: p.get("name") || "Group admin", groupId: p.get("group"), groupTitle: p.get("groupTitle"), unread: 0 });
      setTab(uid);
    }
  }, []);
  const hasAi = !!ai.data?.on;
  useEffect(() => { if (hasAi && wantsAi.current) setTab("ai"); }, [hasAi]);

  return (
    <div className="tc-page">
      <PageHead title="Ask a tutor" sub="Questions about a topic, a video, a payment or your account." />
      {(hasAi || people.length > 0) && (
        <div className="p-tabs" role="tablist" aria-label="Who to ask">
          <button role="tab" aria-selected={tab === "team"} className={tab === "team" ? "is-active" : undefined} onClick={() => setTab("team")}>Tutors and support</button>
          {hasAi && <button role="tab" aria-selected={tab === "ai"} className={tab === "ai" ? "is-active" : undefined} onClick={() => setTab("ai")}>AI tutor</button>}
          {people.map((t) => <button key={t.withUid} role="tab" aria-selected={tab === t.withUid} className={tab === t.withUid ? "is-active" : undefined} onClick={() => setTab(t.withUid)}>{t.withName}{t.unread > 0 && tab !== t.withUid && <span>{t.unread}</span>}</button>)}
        </div>
      )}
      {tab === "ai" && ai.data
        ? <AiChat key="ai" status={ai.data} about={about} clearAbout={() => setAbout(null)} toTeam={(q) => { setDraft(q); setTab("team"); }} />
        : person ? <DirectChat key={person.withUid} to={person} />
        : <TeamChat key="team" about={about} clearAbout={() => setAbout(null)} draft={draft} />}
    </div>
  );
}

function TeamChat({ about, clearAbout, draft }: { about: About | null; clearAbout: () => void; draft: string }) {
  const { user } = useStore();
  const [msgs, setMsgs] = useState<Msg[] | null>(null),
    [more, setMore] = useState(false),
    [text, setText] = useState(draft),
    [file, setFile] = useState<Ready | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [failed, setFailed] = useState("");
  const first = useRef(true), readTo = useRef("");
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
                  {m.attachment && <Attached url={fileUrl(m.attachment.url)} kind={m.attachment.kind} name={m.attachment.name} />}
                  {m.body && <p>{m.body}</p>}
                  <time>{timeOf(m.sentAt)}</time>
                </div>
              </div>
            ))}
            {msgs[msgs.length - 1].senderRole !== "admin" && <p className="tc-day">We will notify you when we reply</p>}
          </>
        )}
      </div>
      {error && <p className="rf-error" role="alert">{error}</p>}
      <Box value={text} onChange={setText} onSend={send} busy={busy} hint="Write a message" max={4000} about={about} clearAbout={clearAbout} canSend={!!file}
        preview={file && <FileLine file={file} onDrop={() => setFile(null)} />}
        extra={<PickFile onFile={setFile} onError={setError} />} />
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

/** A private chat with the member of staff who runs a study group. */
function DirectChat({ to }: { to: Thread }) {
  type Line = { id: string; body: string; mine: boolean; sentAt: number };
  const [msgs, setMsgs] = useState<Line[] | null>(null), [text, setText] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState(""), [failed, setFailed] = useState("");
  const stick = useStick(msgs?.[msgs.length - 1]?.id), read = useRef("");
  const base = `/admin-chat/threads/${encodeURIComponent(to.withUid)}`;
  const load = useCallback(async () => {
    try {
      const { data } = await api<{ data: { messages: Line[] } }>(`${base}/messages`);
      setMsgs(data.messages);
      setFailed("");
      const last = [...data.messages].reverse().find((m) => !m.mine);
      if (last && read.current !== last.id) {
        read.current = last.id;
        api(`${base}/read`, { method: "PATCH" }).catch(() => {});
      }
    } catch (e) {
      setFailed((e as Error).message);
    }
  }, [base]);
  useEffect(() => {
    load();
    const t = setInterval(() => document.visibilityState === "visible" && load(), 6000);
    return () => clearInterval(t);
  }, [load]);
  const send = async () => {
    setBusy(true);
    setError("");
    try {
      await api(`${base}/messages`, { method: "POST", body: JSON.stringify({ body: text.trim(), ...(to.groupId ? { groupId: to.groupId } : {}) }) });
      stick.follow();
      setText("");
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };
  if (failed && !msgs) return <ErrorBox message={failed} onRetry={load} />;
  return (
    <section className="tc" aria-label={`Chat with ${to.withName}`}>
      <div className="tc-list" ref={stick.box} onScroll={stick.onScroll} aria-live="polite">
        {!msgs ? <Skeleton h={56} n={4} /> : !msgs.length ? (
          <div className="tc-empty"><h2>Message {to.withName}</h2><p>{to.groupTitle ? `They run ${to.groupTitle}. ` : ""}Only the two of you see this chat.</p></div>
        ) : msgs.map((m, i) => (
          <div key={m.id} className="tc-item">
            {(!i || day(msgs[i - 1].sentAt) !== day(m.sentAt)) && <p className="tc-day">{day(m.sentAt)}</p>}
            <div className={`tc-msg${m.mine ? " is-mine" : ""}`}><p>{m.body}</p><time>{timeOf(m.sentAt)}</time></div>
          </div>
        ))}
      </div>
      {error && <p className="rf-error" role="alert">{error}</p>}
      <Box value={text} onChange={setText} onSend={send} busy={busy} hint="Write a message" max={4000} />
    </section>
  );
}
