"use client";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import { PROGRAMMES, fetchProgrammes } from "@/lib/catalogue";
import { dayText, daysTo, examTitle, paperOf, type Exam } from "@/lib/exam";
import { useApi, useMyCourses } from "@/lib/useApi";
import { ErrorBox, PageHead, Skeleton } from "@/components/app/ui";

/** Days to the exam, and what is left to watch before it. */
export default function ExamPage() {
  const saved = useApi<Exam | null>("/students/exam", (b) => (b.data?.date ? b.data : null));
  const mine = useMyCourses();
  const [change, setChange] = useState(false);
  if (saved.error) return <><PageHead title="Exam date" /><ErrorBox message={saved.error} onRetry={saved.reload} /></>;
  if (saved.loading || mine.loading) return <><PageHead title="Exam date" /><Skeleton h={320} /></>;
  const exam = saved.data, days = exam ? daysTo(exam.date) : -1;
  if (!exam || days < 0 || change) return <SetExam had={exam || null} courses={mine.data || []} onDone={() => { setChange(false); saved.reload(); }} onCancel={exam && days >= 0 ? () => setChange(false) : undefined} />;

  const left = (c: { progress?: { total_lessons?: number; lessons_completed?: number } }) => (c.progress?.total_lessons || 0) - (c.progress?.lessons_completed || 0);
  const open = (mine.data || []).filter((c) => left(c) > 0).sort((a, b) => (b.progress?.percentage || 0) - (a.progress?.percentage || 0));
  // The paper picked, else the course of that exam body closest to its end.
  const course = open.find((c) => c.id === exam.courseId) || (exam.courseId ? undefined : open.find((c) => c.program === exam.program));
  const perDay = course && days > 0 ? Math.ceil(left(course) / days) : 0;
  return (
    <>
      <PageHead title="Exam date" />
      <div className="rf">
        <section className="rf-hero ex-hero">
          <strong>{days}</strong>
          <h2>{days === 0 ? "days left. Your exam is today" : days === 1 ? "day to your exam" : "days to your exam"}</h2>
          <p>{examTitle(exam)}, {dayText(exam.date)}.</p>
          <button type="button" className="pill-btn pill-btn--solid" onClick={() => setChange(true)}>Change exam or date</button>
        </section>
        {course && (
          <section className="rf-card">
            <h2 className="ex-left">{left(course) === 1 ? "1 video" : `${left(course)} videos`} left in {paperOf(course.title)}</h2>
            {perDay > 0 && <p className="rf-note">{perDay === 1 ? "One a day and you finish in time." : `Watch ${perDay} a day to finish in time.`}</p>}
            <a className="pill-btn pill-btn--solid" href={`/learn/${course.id}`}>Watch today&apos;s video</a>
          </section>
        )}
      </div>
      <p className="ex-foot">Check your exam body for the official timetable.</p>
    </>
  );
}

function SetExam({ had, courses, onDone, onCancel }: { had: Exam | null; courses: { id: string; title: string; program?: string }[]; onDone: () => void; onCancel?: () => void }) {
  const [codes, setCodes] = useState(PROGRAMMES.map((p) => p.code));
  useEffect(() => { fetchProgrammes().then(() => setCodes(PROGRAMMES.map((p) => p.code))); }, []);
  const papers = useMemo(() => courses.filter((c) => c.program).map((c) => ({ program: c.program!, courseId: c.id, name: paperOf(c.title) })), [courses]);
  const [pick, setPick] = useState(had ? (had.courseId ? `c:${had.courseId}` : had.name ? "had" : `p:${had.program}`) : ""),
    [date, setDate] = useState(had && daysTo(had.date) >= 0 ? had.date.slice(0, 10) : ""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const t = new Date(), today = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
  // An exam saved earlier may no longer be in the list, but it must stay chosen.
  const gone = had && !(papers.some((p) => `c:${p.courseId}` === pick) || pick.startsWith("p:")) && pick ? had : null;
  const send = async (body: object) => {
    setBusy(true);
    setError("");
    try {
      await api("/students/exam", { method: "PUT", body: JSON.stringify(body) });
      onDone();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <>
      <PageHead title="When is your exam?" sub="We count the days and show how much to watch each day." />
      <form className="rf-card rf-form ex-form" onSubmit={(e) => {
        e.preventDefault();
        if (date < today) return setError("Choose a day that has not passed.");
        const paper = papers.find((p) => `c:${p.courseId}` === pick);
        send({ ...(paper || (gone ? { program: gone.program, courseId: gone.courseId, name: gone.name } : { program: pick.slice(2) })), date });
      }}>
        <label>Exam
          <select required value={pick} onChange={(e) => setPick(e.target.value)}>
            <option value="" disabled>Choose your exam</option>
            {gone && <option value={pick}>{examTitle(gone)}</option>}
            {papers.length > 0 && <optgroup label="My courses">{papers.map((p) => <option key={p.courseId} value={`c:${p.courseId}`}>{examTitle(p)}</option>)}</optgroup>}
            <optgroup label="Exam bodies">{codes.filter((c) => c !== "PD").map((c) => <option key={c} value={`p:${c}`}>{c}</option>)}</optgroup>
          </select>
        </label>
        <label>Day<input type="date" required min={today} value={date} onChange={(e) => setDate(e.target.value)} /></label>
        {error && <p className="rf-error" role="alert">{error}</p>}
        <div>
          <button className="pill-btn pill-btn--solid" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
          {onCancel && <button type="button" className="pill-btn" disabled={busy} onClick={onCancel}>Cancel</button>}
          {onCancel && <button type="button" className="pill-btn" disabled={busy} onClick={() => send({ date: null })}>Remove the date</button>}
        </div>
        <p className="rf-note">Check your exam body for the official timetable.</p>
      </form>
    </>
  );
}
