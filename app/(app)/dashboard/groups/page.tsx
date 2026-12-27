"use client";
import { useState } from "react";
import { api } from "@/lib/client";
import { type Group, groupLine } from "@/lib/groups";
import { useApi } from "@/lib/useApi";
import { Empty, ErrorBox, PageHead, Skeleton } from "@/components/app/ui";

/** Study groups: the student's own first, then the ones they can join. */
export default function GroupsPage() {
  const all = useApi<Group[]>("/community/groups", (b) => b.data || []);
  const [q, setQ] = useState(""), [busy, setBusy] = useState(""), [error, setError] = useState("");
  const words = q.trim().toLowerCase();
  const list = (all.data || []).filter((g) => !words || `${g.title} ${g.category} ${g.description}`.toLowerCase().includes(words));
  const mine = list.filter((g) => g.joined).sort((a, b) => Date.parse(b.lastActivity || "0") - Date.parse(a.lastActivity || "0")), rest = list.filter((g) => !g.joined && !g.removed);
  const join = async (g: Group) => {
    setBusy(g.id);
    setError("");
    try {
      await api(`/community/groups/${g.id}/join`, { method: "POST" });
      location.href = `/dashboard/groups/${g.id}`;
    } catch (e) {
      setError((e as Error).message);
      setBusy("");
    }
  };
  return (
    <>
      <PageHead title="Study groups" sub="Ask questions, share notes and study with other students." />
      {all.error ? <ErrorBox message={all.error} onRetry={all.reload} /> : !all.data ? <Skeleton h={84} n={4} /> : !all.data.length ? <Empty title="There are no study groups yet">New groups will show here.</Empty> : (
        <>
          <input className="p-searchbar" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a group" aria-label="Find a group" />
          {error && <p className="rf-error" role="alert">{error}</p>}
          {!list.length && <p className="p-close">No group matches “{q.trim()}”.</p>}
          {mine.length > 0 && <h2 className="gm-h2">My groups</h2>}
          <ul className="gr-list">
            {mine.map((g) => (
              <li key={g.id}><a href={`/dashboard/groups/${g.id}`}>
                <span><strong>{g.title}</strong><small>{groupLine(g)}</small>{g.lastMessage && <em>{g.lastMessage.mine ? "You" : g.lastMessage.name}: {g.lastMessage.text}</em>}</span>
                {g.unread > 0 && <b aria-label={`${g.unread} new messages`}>{g.unread > 99 ? "99+" : g.unread}</b>}
              </a></li>
            ))}
          </ul>
          {rest.length > 0 && <h2 className="gm-h2">Groups you can join</h2>}
          <ul className="gr-list">
            {rest.map((g) => (
              <li key={g.id}>
                <a href={`/dashboard/groups/${g.id}`}><span><strong>{g.title}</strong><small>{groupLine(g)}</small>{g.description && <em>{g.description}</em>}</span></a>
                <button type="button" className="pill-btn pill-btn--solid" disabled={!!busy} onClick={() => join(g)} aria-label={`Join ${g.title}`}>{busy === g.id ? "Joining…" : "Join"}</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
