"use client";
import { useState } from "react";
import { api } from "@/lib/client";
import { useApi } from "@/lib/useApi";
import { Icon } from "@/components/Icon";

/** Keeps a course under My courses, Saved. The app has the same list. */
export function SaveCourse({ id }: { id: string }) {
  const saved = useApi<string[]>("/students/bookmarks", (b) => b.data || []);
  const [now, setNow] = useState<boolean | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState("");
  if (!saved.data) return null;
  const on = now ?? saved.data.includes(id);
  const toggle = async () => {
    setBusy(true);
    setError("");
    try {
      // Read again first: the list is saved whole, and the app may have changed it.
      const ids = (await api<{ data: string[] }>("/students/bookmarks")).data.filter((x) => x !== id);
      await api("/students/bookmarks", { method: "PUT", body: JSON.stringify({ courseIds: on ? ids : [...ids, id] }) });
      setNow(!on);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };
  return (
    <>
      <button type="button" className="save-course" aria-pressed={on} disabled={busy} onClick={toggle}><Icon name={on ? "tick" : "bookmark"} size={18} /> {on ? "Saved" : "Save for later"}</button>
      {error && <p className="rf-error" role="alert">{error}</p>}
    </>
  );
}
