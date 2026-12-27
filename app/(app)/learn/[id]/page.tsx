"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, auth, useStore } from "@/lib/client";
import { clock, keepPlace, lastWatched, placeIn, sendPlace } from "@/lib/resume";
import { Icon } from "@/components/Icon";
import { CourseNotes } from "@/components/app/CourseNotes";
import { CourseReviews } from "@/components/app/CourseReviews";
import { Materials, type CourseFile } from "@/components/Materials";
import { VideoNotice } from "@/components/VideoNotice";

type Module = { _id: string; module_name: string; firebase_id: string; hasVideo?: boolean };
type Lesson = { _id: string; lesson_name: string; modules: Module[] };
type Detail = { title: string; lessons: Lesson[]; completedModules?: string[]; progress?: number; owned?: boolean; materials?: CourseFile[] };

/**
 * Figma "Courses/ LMS": the lesson player. Video on the left, the course
 * contents on the right with ticks for finished lessons; progress is saved to
 * the same record the app uses, so students can switch between web and app.
 */
export default function LearnPage({ params }: { params: { id: string } }) {
  const { user, ready, requireLogin } = useStore();
  const [course, setCourse] = useState<Detail | null>(null),
    [error, setError] = useState(""),
    [current, setCurrent] = useState<Module | null>(null),
    [done, setDone] = useState<Set<string>>(new Set()),
    [menuOpen, setMenuOpen] = useState(false),
    [broken, setBroken] = useState(""),
    [from, setFrom] = useState(0),
    [tab, setTab] = useState<"notes" | "reviews">("notes");
  const kept = useRef(0);
  const video = useRef<HTMLVideoElement>(null);

  const all = useMemo(() => (course?.lessons || []).flatMap((l) => l.modules), [course]);
  const playable = all.filter((m) => m.firebase_id);
  const idx = current ? playable.findIndex((m) => m._id === current._id) : -1;

  const load = useCallback(async () => {
    setError("");
    try {
      const r = await api<{ courseDetails: Detail }>(`/get-course-details/${encodeURIComponent(params.id)}`);
      const d = r.courseDetails;
      setCourse(d);
      const finished = new Set(d.completedModules || []);
      setDone(finished);
      const mods = (d.lessons || []).flatMap((l) => l.modules).filter((m) => m.firebase_id);
      // Carry on with the last video, or the one after it when it was finished.
      const uid = auth.currentUser?.uid, last = uid && mods.length ? await lastWatched(uid, params.id) : null;
      const at = mods.findIndex((m) => m._id === last);
      const finishedLast = at >= 0 && finished.has(mods[at]._id) && !placeIn(uid!, mods[at]._id);
      setCurrent((at >= 0 ? mods[finishedLast ? at + 1 : at] : null) || mods.find((m) => !finished.has(m._id)) || mods[0] || null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [params.id]);

  useEffect(() => {
    if (!ready) return;
    if (!user) return requireLogin("Log in to watch your course", load);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, user]);

  const markDone = async (m: Module) => {
    if (done.has(m._id)) return;
    setDone((s) => new Set(s).add(m._id));
    api("/students/progress", { method: "POST", body: JSON.stringify({ courseId: params.id, moduleId: m._id }) }).catch(() => {});
  };
  /** Remembers the place: here every few seconds, on the account every minute and on the way out. */
  const keep = (v: HTMLVideoElement | null, leaving = false) => {
    if (!v || !user || !current || !v.duration || v.readyState < 1) return;
    if (!leaving && Math.abs(v.currentTime - kept.current) < 5) return;
    kept.current = v.currentTime;
    keepPlace(user.uid, params.id, current._id, v.currentTime, v.duration);
    sendPlace(params.id, current._id, v.currentTime, leaving);
  };
  const keepRef = useRef(keep);
  keepRef.current = keep;
  useEffect(() => {
    const away = () => document.visibilityState === "hidden" && keepRef.current(video.current, true);
    document.addEventListener("visibilitychange", away);
    return () => document.removeEventListener("visibilitychange", away);
  }, []);
  const open = (m: Module) => {
    if (m._id === current?._id) return;
    keep(video.current, true);
    setFrom(0);
    kept.current = 0;
    setCurrent(m);
    setBroken("");
  };
  useEffect(() => { if (location.hash === "#reviews") setTab("reviews"); }, []);
  const askAbout = () => {
    if (!current || !course) return;
    keep(video.current, true);
    const q = new URLSearchParams({ to: "ai", course: params.id, title: course.title, lesson: current.module_name });
    const at = Math.floor(video.current?.currentTime || 0);
    if (at > 0) q.set("at", String(at));
    location.href = `/dashboard/chat?${q}`;
  };
  const go = (step: number) => {
    const next = playable[idx + step];
    if (next) open(next);
  };

  if (ready && !user) return <main className="container section"><p className="store-empty">Log in to watch this course.</p></main>;
  if (error) {
    return (
      <main className="container section store-error">
        <p>{error}</p>
        <button className="btn btn--primary" onClick={load}>Try again</button>
      </main>
    );
  }
  if (!course) return <main className="container section"><div className="sk" style={{ height: 420 }} /></main>;
  if (!playable.length) {
    return (
      <main className="container section store-empty">
        <h1>{course.title}</h1>
        {course.owned ? (
          <>
            <p>The videos for this course are still being uploaded.</p>
            <Materials files={course.materials} />
          </>
        ) : (
          <>
            <p>You haven&apos;t enrolled in this course yet.</p>
            <a className="btn btn--primary" href={`/course/${params.id}`}>See the course</a>
          </>
        )}
      </main>
    );
  }

  const doneCount = all.filter((m) => done.has(m._id)).length;
  const percent = all.length ? Math.round((doneCount / all.length) * 100) : 0;
  const section = course.lessons.find((l) => l.modules.some((m) => m._id === current?._id));
  const isDone = !!current && done.has(current._id);

  return (
    <main className="lp2">
      <header className="lp2__top">
        <a href="/dashboard/courses" className="lp2__back"><Icon name="left" size={16} /> My courses</a>
        <span className="lp2__course">{course.title}</span>
        <span className="lp2__prog" aria-label={`${percent}% complete`}><span><i style={{ width: `${percent}%` }} /></span>{percent}%</span>
        <button className="lp2__next" disabled={idx >= playable.length - 1} onClick={() => go(1)}>Next lesson <Icon name="right" size={16} /></button>
      </header>

      <div className="lp2__body">
        <div className="lp2__main">
          {current && (
            <>
              {broken === current._id ? <VideoNotice lesson={`${course.title} - ${current.module_name}`} onRetry={() => setBroken("")} /> : (
                <video
                  key={current._id}
                  ref={video}
                  className="lp2__video"
                  src={current.firebase_id}
                  controls
                  playsInline
                  preload="metadata"
                  controlsList="nodownload"
                  onContextMenu={(e) => e.preventDefault()}
                  onError={() => setBroken(current._id)}
                  onLoadedMetadata={(e) => {
                    const v = e.currentTarget, at = user ? placeIn(user.uid, current._id) : 0;
                    if (at >= 5 && v.duration - at > 15) { v.currentTime = at; kept.current = at; setFrom(at); }
                  }}
                  onPause={(e) => keep(e.currentTarget, true)}
                  onEnded={(e) => { markDone(current); keep(e.currentTarget, true); go(1); }}
                  onTimeUpdate={(e) => {
                    const v = e.currentTarget;
                    keep(v);
                    if (v.duration && v.currentTime / v.duration > 0.9) markDone(current);
                  }}
                />
              )}
              {from > 0 && broken !== current._id && (
                <p className="lp2__resume" role="status">Carrying on from {clock(from)}.
                  <button type="button" onClick={() => { if (video.current) video.current.currentTime = 0; setFrom(0); }}>Start from the beginning</button>
                </p>
              )}
              <div className="lp2__head">
                <div>
                  {section && <span className="lp2__eyebrow">{section.lesson_name} · Lesson {idx + 1} of {playable.length}</span>}
                  <h1>{current.module_name}</h1>
                </div>
                <button className={`lp2__done${isDone ? " is-done" : ""}`} onClick={() => markDone(current)} disabled={isDone}>
                  <Icon name="tick" size={16} /> {isDone ? "Completed" : "Mark as complete"}
                </button>
              </div>
              <div className="lp2__nav">
                <button className="pill pill--line" disabled={idx <= 0} onClick={() => go(-1)}><Icon name="left" size={14} /> Previous</button>
                <button className="pill pill--dark" disabled={idx >= playable.length - 1} onClick={() => go(1)}>Next lesson <Icon name="right" size={14} /></button>
                <button className="pill pill--line" onClick={askAbout}><Icon name="help" size={16} /> Ask about this video</button>
              </div>
            </>
          )}
          <Materials files={course.materials} />
          <section className="cn" id="notes">
            <div className="p-tabs" role="tablist" aria-label="Notes and reviews">
              <button role="tab" aria-selected={tab === "notes"} className={tab === "notes" ? "is-active" : undefined} onClick={() => setTab("notes")}>My notes</button>
              <button role="tab" aria-selected={tab === "reviews"} className={tab === "reviews" ? "is-active" : undefined} onClick={() => setTab("reviews")}>Reviews</button>
            </div>
            {tab === "notes"
              ? <CourseNotes courseId={params.id} title={course.title} position={() => (video.current && !broken ? video.current.currentTime : null)}
                  onSeek={(s) => { const v = video.current; if (v) { v.currentTime = s; v.scrollIntoView({ behavior: "smooth", block: "center" }); v.play().catch(() => {}); } }} />
              : <CourseReviews courseId={params.id} />}
          </section>
          <a className="lp2__mock" href={`/dashboard/mock-exams/${params.id}`}>
            <span><Icon name="exam" size={20} /></span>
            <span><strong>Ready to test yourself?</strong><small>Take this course&apos;s timed mock exam.</small></span>
            <Icon name="arrow" size={18} />
          </a>
        </div>

        <aside className={`lp2__side${menuOpen ? " is-open" : ""}`} aria-label="Course content">
          <button className="lp2__sidehead" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen}>
            <span>Course content</span><small>{doneCount} of {all.length} done</small><Icon name="down" size={16} />
          </button>
          <div className="lp2__list">
            {course.lessons.map((l, i) => (
              <details key={l._id || i} open={l.modules.some((m) => m._id === current?._id)}>
                <summary>{l.lesson_name || `Section ${i + 1}`}<small>{l.modules.filter((m) => done.has(m._id)).length}/{l.modules.length}</small></summary>
                {l.modules.map((m) => {
                  const st = done.has(m._id) ? "done" : m._id === current?._id ? "now" : "todo";
                  return (
                    <button key={m._id} className={`lp2__item is-${st}`} disabled={!m.firebase_id} onClick={() => { open(m); setMenuOpen(false); }}>
                      <span className="lp2__dot"><Icon name={st === "done" ? "tick" : m.firebase_id ? "play" : "file"} size={12} /></span>
                      <span>{m.module_name}{!m.firebase_id && <small style={{ display: "block", color: "var(--muted)" }}>Coming soon</small>}</span>
                    </button>
                  );
                })}
              </details>
            ))}
          </div>
        </aside>
      </div>
    </main>
  );
}
