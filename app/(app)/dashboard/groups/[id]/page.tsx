"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, fileUrl, useStore } from "@/lib/client";
import { type Group, groupLine, TERMS } from "@/lib/groups";
import { useApi } from "@/lib/useApi";
import { Attached, Box, FileLine, PickFile, day, timeOf, useStick, type Ready } from "@/components/app/chatkit";
import { ErrorBox, Skeleton } from "@/components/app/ui";
import { Icon } from "@/components/Icon";

type Msg = { id: string; text: string; senderId: string; name: string; staff: boolean; mine: boolean; media: string[]; mediaTypes: string[]; mediaNames: string[]; replyTo: { id: string; name: string; text: string; hasMedia: boolean } | null; createdAt: string };
type Member = { uid: string; name: string; photo: string | null; staff: boolean; me: boolean };

/** One study group: its messages, members and rules. */
export default function GroupPage({ params }: { params: { id: string } }) {
  const { user } = useStore();
  const base = `/community/groups/${encodeURIComponent(params.id)}`;
  const [group, setGroup] = useState<Group | null>(null), [msgs, setMsgs] = useState<Msg[]>([]), [failed, setFailed] = useState("");
  const [tab, setTab] = useState<"chat" | "about" | "members" | "rules">("chat");
  const [text, setText] = useState(""), [file, setFile] = useState<Ready | null>(null), [reply, setReply] = useState<Msg | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [said, setSaid] = useState("");
  /** The message being deleted or reported, or "leave". */
  const [sure, setSure] = useState("");
  const stick = useStick(`${tab} ${msgs[msgs.length - 1]?.id}`), turn = useRef(0);

  const load = useCallback(async () => {
    const mine = ++turn.current;
    try {
      const { data } = await api<{ data: { group: Group; messages: Msg[] } }>(`${base}/messages`);
      if (mine !== turn.current) return;
      setGroup(data.group);
      setMsgs(data.messages);
      setFailed("");
    } catch (e) {
      if (mine === turn.current) setFailed((e as Error).message);
    }
  }, [base]);
  useEffect(() => {
    if (!user) return;
    load();
    const t = setInterval(() => document.visibilityState === "visible" && load(), 10000);
    return () => clearInterval(t);
  }, [load, user]);

  const run = async (job: () => Promise<unknown>, done?: () => void) => {
    setBusy(true);
    setError("");
    setSaid("");
    try {
      await job();
      setSure("");
      done?.();
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };
  const send = () => run(
    () => api(`${base}/messages`, { method: "POST", body: JSON.stringify({ text: text.trim(), ...(reply ? { replyTo: reply.id } : {}), ...(file ? { attachment: file.data, fileName: file.name } : {}) }) }),
    () => { stick.follow(); setText(""); setFile(null); setReply(null); },
  );
  if (failed && !group) return <ErrorBox message={failed} onRetry={load} />;
  if (!group) return <Skeleton h={480} />;
  const canPost = group.joined && group.allowReplies && !group.removed;

  return (
    <div className="gr">
      <p className="gr-back"><a href="/dashboard/groups"><Icon name="left" size={14} /> Study groups</a></p>
      <div className="p-head"><div><h1>{group.title}</h1><p>{groupLine(group)}</p></div></div>
      <div className="p-tabs" role="tablist" aria-label="Group">
        {([["chat", "Messages"], ["about", "About"], ["members", "Members"], ["rules", "Instructions"]] as const).map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "is-active" : undefined} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === "chat" && (
        <section className="tc" aria-label="Messages">
          <div className="tc-list" ref={stick.box} onScroll={stick.onScroll} aria-live="polite">
            {!msgs.length && <div className="tc-empty"><h2>No messages yet</h2><p>{group.allowReplies ? "Ask the first question." : "New messages will show here."}</p></div>}
            {msgs.map((m, i) => (
              <div key={m.id} className="tc-item">
                {(!i || day(Date.parse(msgs[i - 1].createdAt)) !== day(Date.parse(m.createdAt))) && <p className="tc-day">{day(Date.parse(m.createdAt))}</p>}
                <div className={`tc-msg${m.mine ? " is-mine" : ""}`}>
                  {!m.mine && <strong className="gr-name">{m.name}{m.staff && <span>Excel Academy</span>}</strong>}
                  {m.replyTo && <small className="tc-ctx">{m.replyTo.name}: {m.replyTo.text || (m.replyTo.hasMedia ? "a file" : "")}</small>}
                  {m.media.map((u, k) => <Attached key={u} url={fileUrl(u)} kind={m.mediaTypes[k] || (/\.pdf($|\?)/i.test(u) ? "pdf" : "image")} name={m.mediaNames[k]} />)}
                  {m.text && <p>{m.text}</p>}
                  <time>{timeOf(m.createdAt)}</time>
                </div>
                {sure === m.id ? (
                  <div className={`gr-sure${m.mine ? " is-mine" : ""}`} role="alert">
                    <p>{m.mine ? "Delete your message?" : `Report this message? Our team will look at it. ${m.name} will not know you reported it.`}</p>
                    <button type="button" className="pill-btn pill-btn--solid" disabled={busy} onClick={() => (m.mine
                      ? run(() => api(`${base}/messages/${m.id}`, { method: "DELETE" }))
                      : run(() => api(`${base}/messages/${m.id}/report`, { method: "POST", body: "{}" }), () => setSaid("Thank you. Our team will look at it.")))}>{m.mine ? "Delete" : "Report message"}</button>
                    <button type="button" className="pill-btn" onClick={() => setSure("")}>Cancel</button>
                  </div>
                ) : (
                  <p className={`gr-do${m.mine ? " is-mine" : ""}`}>
                    {canPost && <button type="button" onClick={() => setReply(m)} aria-label={`Reply to ${m.mine ? "yourself" : m.name}`}>Reply</button>}
                    <button type="button" onClick={() => setSure(m.id)}>{m.mine ? "Delete" : "Report"}</button>
                  </p>
                )}
              </div>
            ))}
          </div>
          {said && <p className="rf-good" role="status">{said}</p>}
          {error && <p className="rf-error" role="alert">{error}</p>}
          {group.removed ? <p className="tc-small">You were removed from this group.</p>
            : !group.joined ? <div className="gr-join"><button type="button" className="pill-btn pill-btn--solid" disabled={busy} onClick={() => run(() => api(`${base}/join`, { method: "POST" }))}>{busy ? "Joining…" : "Join group"}</button></div>
            : !group.allowReplies ? <p className="tc-small">Only staff can post in this group.</p> : (
              <Box value={text} onChange={setText} onSend={send} busy={busy} hint="Write a message" max={2000} canSend={!!file}
                preview={<>
                  {reply && <p className="tc-about"><span>Replying to {reply.mine ? "yourself" : reply.name}: {reply.text || "a file"}</span><button type="button" onClick={() => setReply(null)} aria-label="Cancel reply"><Icon name="close" size={14} /></button></p>}
                  {file && <FileLine file={file} onDrop={() => setFile(null)} />}
                </>}
                extra={<PickFile onFile={setFile} onError={setError} />} />
            )}
        </section>
      )}
      {tab === "about" && (
        <section className="rf-card">
          {group.description && <p className="gr-text">{group.description}</p>}
          <div className="rf-bank"><span><strong>{group.admin.name}</strong><small>{group.admin.title || "Runs this group"}</small></span>
            {group.admin.uid && group.admin.uid !== user?.uid && <a className="pill-btn" href={`/dashboard/chat?${new URLSearchParams({ with: group.admin.uid, name: group.admin.name, group: group.id, groupTitle: group.title })}`}>Message</a>}</div>
          {error && <p className="rf-error" role="alert">{error}</p>}
          {group.joined && (sure === "leave" ? (
            <div className="rf-ask"><p>Leave this group? You will stop getting its messages. You can join again later.</p><div>
              <button type="button" className="pill-btn pill-btn--solid" disabled={busy} onClick={() => run(() => api(`${base}/leave`, { method: "POST" }), () => { location.href = "/dashboard/groups"; })}>Leave group</button>
              <button type="button" className="pill-btn" onClick={() => setSure("")}>Stay</button></div></div>
          ) : <button type="button" className="pill-btn" onClick={() => setSure("leave")}>Leave group</button>)}
        </section>
      )}
      {tab === "members" && <Members path={`${base}/members/public`} />}
      {tab === "rules" && (
        <section className="gr-rules">
          {group.instructions.map((r, i) => <article key={i} className="rf-card"><h2>{r.title}</h2><p>{r.body}</p></article>)}
          <details className="rf-card"><summary>Community terms</summary><p>By joining or posting in a group you agree to these terms.</p>{TERMS.map(([t, b]) => <div key={t}><h3>{t}</h3><p>{b}</p></div>)}</details>
        </section>
      )}
    </div>
  );
}

function Members({ path }: { path: string }) {
  const all = useApi<Member[]>(path, (b) => b.data || []);
  if (all.error) return <ErrorBox message={all.error} onRetry={all.reload} />;
  if (!all.data) return <Skeleton h={56} n={5} />;
  if (!all.data.length) return <p className="p-close">Nobody has joined yet.</p>;
  return (
    <ul className="rf-card gr-members">
      {all.data.map((m) => <li key={m.uid}><span className="lb-face" aria-hidden="true">{m.photo ? <img src={fileUrl(m.photo)} alt="" /> : m.name.trim()[0]?.toUpperCase()}</span><strong>{m.name}{m.me && " (you)"}</strong>{m.staff && <small>Excel Academy</small>}</li>)}
    </ul>
  );
}
