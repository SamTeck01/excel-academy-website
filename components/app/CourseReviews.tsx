"use client";
import { useState } from "react";
import { api } from "@/lib/client";
import { useApi } from "@/lib/useApi";
import { ErrorBox, Skeleton } from "@/components/app/ui";
import { Icon } from "@/components/Icon";

type Review = { id: string; name: string; rating: number; text: string; createdAt: string };
const ago = (iso: string) => {
  const m = (Date.now() - Date.parse(iso)) / 6e4, say = (v: number, u: string) => `${Math.floor(v)} ${u}${Math.floor(v) === 1 ? "" : "s"} ago`;
  return m < 1 ? "Just now" : m < 60 ? say(m, "minute") : m < 1440 ? say(m / 60, "hour") : m < 43200 ? say(m / 1440, "day") : m < 525600 ? say(m / 43200, "month") : say(m / 525600, "year");
};
const Stars = ({ v }: { v: number }) => <span className="cr-stars" role="img" aria-label={`${v} out of 5`}>{[1, 2, 3, 4, 5].map((i) => <Icon key={i} name="star" size={16} className={i <= Math.round(v) ? "is-on" : undefined} />)}</span>;

/** What students say about a course. Only those who own it can write (the server checks). */
export function CourseReviews({ courseId }: { courseId: string }) {
  const path = `/course/${encodeURIComponent(courseId)}/reviews`;
  const r = useApi<{ reviews: Review[]; average: number | null; mine: Review | null }>(path, (b) => b.data);
  // Not five by default: the student must choose.
  const [open, setOpen] = useState(false), [rating, setRating] = useState(0), [text, setText] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const post = async () => {
    if (!rating) return setError("Pick your stars first.");
    if (!text.trim()) return setError("Write a few words about the course.");
    setBusy(true);
    setError("");
    try {
      await api(path, { method: "POST", body: JSON.stringify({ rating, text: text.trim() }) });
      setOpen(false);
      r.reload();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };
  if (r.error) return <ErrorBox message={r.error} onRetry={r.reload} />;
  if (!r.data) return <Skeleton h={90} n={2} />;
  const { reviews, average, mine } = r.data;
  return (
    <div className="cn-list">
      {average != null && <p className="cr-avg"><strong>{average.toFixed(1)}</strong><Stars v={average} /> {reviews.length} review{reviews.length === 1 ? "" : "s"}</p>}
      {open ? (
        <form className="cn-form" onSubmit={(e) => { e.preventDefault(); post(); }}>
          <fieldset><legend>Rate this course</legend>
            {[1, 2, 3, 4, 5].map((i) => <button key={i} type="button" className={i <= rating ? "is-on" : undefined} aria-label={`${i} star${i === 1 ? "" : "s"}`} aria-pressed={rating === i} onClick={() => { setRating(i); setError(""); }}><Icon name="star" size={32} /></button>)}
          </fieldset>
          <label>Your review<textarea rows={4} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder="What did you think of it?" /></label>
          <p className="rf-note">Everyone can see your review and your name.</p>
          {error && <p className="rf-error" role="alert">{error}</p>}
          <div><button className="pill-btn pill-btn--solid" disabled={busy}>{busy ? "Posting…" : "Post review"}</button><button type="button" className="pill-btn" onClick={() => setOpen(false)}>Cancel</button></div>
        </form>
      ) : (
        <button type="button" className="pill-btn cn-add" onClick={() => { setRating(mine?.rating || 0); setText(mine?.text || ""); setError(""); setOpen(true); }}><Icon name="star" size={16} /> {mine ? "Change your review" : "Write a review"}</button>
      )}
      {!reviews.length && !open && <p className="cn-none">No reviews yet. Yours would be the first.</p>}
      {reviews.map((x) => (
        <article key={x.id} className="cn-note"><header><strong>{x.name}</strong><small>{ago(x.createdAt)}</small></header><Stars v={x.rating} />{x.text && <p>{x.text}</p>}</article>
      ))}
    </div>
  );
}
