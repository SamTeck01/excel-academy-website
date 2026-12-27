"use client";
import { useMemo } from "react";
import { useStore } from "@/lib/client";
import { useApi, useMyCourses, useNotifications } from "@/lib/useApi";
import { type Course, naira, programmeOf, NO_COVER, smallThumb } from "@/lib/catalogue";
import { Empty, ErrorBox, Progress, Skeleton } from "@/components/app/ui";
import { daysTo, examTitle, type Exam } from "@/lib/exam";
import { NewsPopup } from "@/components/app/NewsPopup";
import { Icon } from "@/components/Icon";
import type { ExamSummary } from "./mock-exams/page";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};
const ago = (iso?: string | null) => {
  if (!iso) return "";
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (m < 60) return `${Math.max(1, m)}m ago`;
  if (m < 1440) return `${Math.round(m / 60)}h ago`;
  if (m < 2880) return "Yesterday";
  return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short" });
};
const pctOf = (c: { progress?: { percentage?: number } }) => Math.round(c.progress?.percentage || 0);

/** The student's home: progress at a glance, continue learning, mocks, courses, picks and updates. Real data only. */
export default function DashboardHome() {
  const { user } = useStore();
  const mine = useMyCourses();
  const notes = useNotifications();
  const mocks = useApi<ExamSummary[]>("/mock-exams", (b) => b.data || []);
  const stats = useApi<{ totalPoints: number; rank: number | null }>("/quiz/me", (b) => b.data || { totalPoints: 0, rank: null });
  const exam = useApi<Exam | null>("/students/exam", (b) => (b.data?.date ? b.data : null));
  const days = exam.data ? daysTo(exam.data.date) : -1;
  const bonus = useApi<number>("/payment/bonus", (b) => Number(b.data?.balance) || 0);
  const catalogue = useApi<Course[]>("/all-courses", (b) => ((b.AllCourses || []) as Course[]).filter((c) => Number((c as { status?: number }).status ?? 1) === 1));

  const courses = mine.data || [];
  const current = useMemo(() => {
    const going = courses.filter((c) => pctOf(c) < 100);
    return [...going].sort((a, b) => pctOf(b) - pctOf(a))[0] || courses[0];
  }, [courses]);
  const lessonsDone = courses.reduce((n, c) => n + (c.progress?.lessons_completed || 0), 0);
  const avg = courses.length ? Math.round(courses.reduce((n, c) => n + pctOf(c), 0) / courses.length) : 0;
  const tried = (mocks.data || []).filter((m) => m.attempts > 0 || m.inProgress).sort((a, b) => Date.parse(b.lastAt || "0") - Date.parse(a.lastAt || "0"));

  const picks = useMemo(() => {
    const owned = new Set(courses.map((c) => c.id));
    const progs = new Set(courses.map((c) => c.program).filter(Boolean));
    const all = (catalogue.data || []).filter((c) => !owned.has(c.id) && !c.owned);
    const near = all.filter((c) => progs.has(programmeOf(c)));
    return (near.length >= 3 ? near : all).slice(0, 4);
  }, [catalogue.data, courses]);

  const first = (user?.displayName || "").split(" ")[0] || "there";
  const dash = (v: string | number, loading: boolean) => (loading ? "–" : v);

  return (
    <div className="db">
      <NewsPopup courses={catalogue.data} />
      <section className="db__hello">
        <div>
          <h1>{greeting()}, {first}</h1>
          <p>{current ? <>Keep going with <strong>{current.title}</strong>.</> : "Pick a course and start learning today."}</p>
        </div>
        <a className="pill pill--dark" href="/dashboard/explore"><Icon name="search" size={16} /> Explore courses</a>
      </section>

      {!exam.loading && !exam.error && (
        <a className="db-exam" href="/dashboard/exam">
          <Icon name="calendar" size={22} />
          {exam.data && days >= 0
            ? <span><strong>{days === 0 ? "Your exam is today" : days === 1 ? "1 day to your exam" : `${days} days to your exam`}</strong><small>{examTitle(exam.data)}</small></span>
            : <span><strong>When is your exam?</strong><small>Set the date and see how much to watch each day.</small></span>}
          <Icon name="right" size={18} />
        </a>
      )}

      <section className="db__stats" aria-label="Your progress">
        <div className="db-stat">
          <span>Enrolled courses</span>
          <strong>{dash(courses.length, mine.loading)}</strong>
          <Progress value={avg} />
          <small>{avg}% average progress</small>
        </div>
        <div className="db-stat"><span>Lessons completed</span><strong>{dash(lessonsDone, mine.loading)}</strong><small>Across all your courses</small></div>
        <div className="db-stat"><span>Challenge points</span><strong>{dash((stats.data?.totalPoints || 0).toLocaleString(), stats.loading)}</strong><small>{stats.data?.rank ? `Rank #${stats.data.rank} on the leaderboard` : "Play challenges to earn points"}</small></div>
        <div className="db-stat"><span>Gift-box credit</span><strong>{dash(naira(bonus.data || 0), bonus.loading)}</strong><small>Use it at checkout</small></div>
      </section>

      <div className="db__row">
        {mine.error ? (
          <ErrorBox message={mine.error} onRetry={mine.reload} />
        ) : mine.loading ? (
          <Skeleton h={260} />
        ) : current ? (
          <a className="db-continue" href={`/learn/${current.id}`}>
            <img src={smallThumb(current)} alt="" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = NO_COVER; }} />
            <div className="db-continue__body">
              <span className="db-eyebrow">{pctOf(current) > 0 ? "Continue learning" : "Start learning"}</span>
              <h2>{current.title}</h2>
              <p>{current.progress?.lessons_completed || 0} of {current.progress?.total_lessons || current.lessonCount || 0} lessons · {pctOf(current)}% complete</p>
              <Progress value={pctOf(current)} />
              <span className="pill pill--light">{pctOf(current) > 0 ? "Resume lesson" : "Start course"} <Icon name="play" size={14} /></span>
            </div>
          </a>
        ) : (
          <Empty title="You haven't enrolled in a course yet" action={<a className="pill pill--dark" href="/dashboard/explore">Find your first course</a>}>
            Pick your programme and start learning. Courses you buy show up here and in the app.
          </Empty>
        )}

        <section className="db-card">
          <div className="db-card__head"><h2>Mock exams</h2><a href="/dashboard/mock-exams">See all</a></div>
          {mocks.loading ? <Skeleton h={48} n={3} /> : tried.length ? (
            <ul className="db-mocks">
              {tried.slice(0, 4).map((m) => (
                <li key={m.courseId}>
                  <a href={`/dashboard/mock-exams/${m.courseId}`}>
                    <span><strong>{m.title}</strong><small>{m.inProgress ? "In progress" : ago(m.lastAt)}</small></span>
                    {m.inProgress ? <em className="db-tag db-tag--now">Continue</em> : m.lastScore != null && <em className={`db-tag ${m.lastScore >= 50 ? "db-tag--pass" : "db-tag--retry"}`}>{Math.round(m.lastScore)}%</em>}
                  </a>
                </li>
              ))}
            </ul>
          ) : (mocks.data || []).length ? (
            <div className="db-card__empty"><p>You have {mocks.data!.length} mock exam{mocks.data!.length === 1 ? "" : "s"} ready. Try one in real exam conditions.</p><a className="pill pill--line" href="/dashboard/mock-exams">Take a mock</a></div>
          ) : (
            <p className="db-muted">Mock exams for your courses show up here.</p>
          )}
        </section>
      </div>

      {courses.length > 0 && (
        <section className="db-card">
          <div className="db-card__head"><h2>My courses</h2><a href="/dashboard/courses">See all ({courses.length})</a></div>
          <div className="db-table" role="table">
            {courses.slice(0, 5).map((c) => (
              <a key={c.id} href={`/learn/${c.id}`} className="db-tr" role="row">
                <span className="db-tr__name" role="cell"><strong>{c.title}</strong><small>{[c.program, c.level].filter(Boolean).join(" · ")}</small></span>
                <span className="db-tr__prog" role="cell"><Progress value={pctOf(c)} /><b>{pctOf(c)}%</b></span>
                <span className="db-tr__go" role="cell">{pctOf(c) >= 100 ? "Review" : pctOf(c) ? "Resume" : "Start"} <Icon name="right" size={14} /></span>
              </a>
            ))}
          </div>
        </section>
      )}

      <div className="db__split">
        <section className="db-card">
          <div className="db-card__head"><h2>{courses.length ? "Recommended for you" : "Popular courses"}</h2><a href="/dashboard/explore">Explore</a></div>
          {catalogue.loading ? <Skeleton h={72} n={3} /> : (
            <div className="db-picks">
              {picks.map((c) => (
                <a key={c.id} href={`/dashboard/explore/${c.id}`} className="db-pick">
                  <img src={smallThumb(c)} alt="" loading="lazy" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = NO_COVER; }} />
                  <span><small>{programmeOf(c) === "PD" ? "Professional development" : programmeOf(c)}</small><strong>{c.title}</strong><em>{c.isFree ? "Free" : naira(c.price)}</em></span>
                </a>
              ))}
            </div>
          )}
        </section>
        <section className="db-card">
          <div className="db-card__head"><h2>Updates</h2><a href="/dashboard/notifications">View all</a></div>
          {notes.loading ? <Skeleton h={56} n={3} /> : (notes.data?.items || []).length ? (
            <ul className="db-feed">
              {(notes.data?.items || []).slice(0, 4).map((n, i) => (
                <li key={n.id || i} className={n.read ? undefined : "is-unread"}>
                  <strong>{n.title}</strong><p>{n.body}</p><small>{ago(n.createdAt)}</small>
                </li>
              ))}
            </ul>
          ) : <p className="db-muted">No updates yet. Announcements and replies show up here.</p>}
        </section>
      </div>
    </div>
  );
}
