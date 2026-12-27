"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, useStore } from "@/lib/client";
import { Icon } from "@/components/Icon";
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
    [broken, setBroken] = useState("");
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
      setCurrent(mods.find((m) => !finished.has(m._id)) || mods[0] || null);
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
  const go = (step: number) => {
    const next = playable[idx + step];
    if (next) { setCurrent(next); setBroken(""); }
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
                  onEnded={() => { markDone(current); go(1); }}
                  onTimeUpdate={(e) => {
                    const v = e.currentTarget;
                    if (v.duration && v.currentTime / v.duration > 0.9) markDone(current);
                  }}
                />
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
              </div>
            </>
          )}
          <Materials files={course.materials} />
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
                    <button key={m._id} className={`lp2__item is-${st}`} disabled={!m.firebase_id} onClick={() => { setCurrent(m); setBroken(""); setMenuOpen(false); }}>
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
