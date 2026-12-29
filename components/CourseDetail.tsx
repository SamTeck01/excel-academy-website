import { API, type Course, levelKey, levelLabel, naira, packageOf, programmeOf, thumb } from "@/lib/catalogue";
import { BuyButtons } from "@/components/BuyBox";
import { SaveCourse } from "@/components/app/SaveCourse";
import { Materials, type CourseFile } from "@/components/Materials";
import { CourseTabs, type Lesson, type Review } from "@/components/CourseTabs";
import { Icon } from "@/components/Icon";
import { CourseImage } from "@/components/site/CourseCard";

export type Detail = Course & { lessons: Lesson[]; materials?: CourseFile[]; previewVideo?: string };

export async function loadCourse(id: string) {
  const [d, r] = await Promise.all([
    fetch(`${API}/get-course-details/${encodeURIComponent(id)}`, { next: { revalidate: 300 } }).then((x) => (x.ok ? x.json() : null)).catch(() => null),
    fetch(`${API}/course/${encodeURIComponent(id)}/reviews`, { next: { revalidate: 300 } }).then((x) => (x.ok ? x.json() : null)).catch(() => null),
  ]);
  const c = d?.courseDetails as Detail | undefined;
  if (!c) return null;
  const reviews = ((r?.data?.reviews || r?.data || []) as Review[]).filter((x) => x && x.rating);
  return { c: { ...c, id: c.id || (c as { _id?: string })._id || id }, reviews };
}


/** Figma "Courses/ full package" (course details). */
export function CourseDetail({ c, reviews, inApp }: { c: Detail; reviews: Review[]; inApp?: boolean }) {
  const lessons = c.lessons || [];
  const videos = lessons.reduce((n, l) => n + l.modules.length, 0);
  const prog = programmeOf(c);
  const progLabel = prog === "PD" ? "Professional Development" : prog;
  const tutor = c.creator && c.creator !== "wordpress-import" ? c.creator : "Ahmed Suluka ACA, ACCA";
  const oldPrice = !c.isFree && Number(c.cancelPrice) > Number(c.price) ? Number(c.cancelPrice) : 0;
  const paragraphs = (c.description || "").split(/\n{1,}/).map((s) => s.trim()).filter(Boolean);

  const includes: [Parameters<typeof Icon>[0]["name"], string][] = [
    ["play", `${videos} video lessons`],
    ["file", "Detailed study notes"],
    ["note", "Exam-standard questions with explanations"],
    ["library", "Solved past questions on each topic"],
    ["chart", "Past questions trend"],
  ];

  return (
    <main className={`cd2${inApp ? " cd2--app" : ""}`}>
      <section className={inApp ? "cd2__hero cd2__hero--app" : "lp-hero cd2__hero"}>
        <div className={inApp ? "cd2__wrap" : "ds-container cd2__wrap"}>
          <nav className="crumbs" aria-label="Breadcrumb">
            {inApp ? <a href="/dashboard/explore">Explore</a> : <><a href="/courses">Courses</a><Icon name="right" size={14} /><a href={`/courses/${prog.toLowerCase()}`}>{progLabel}</a></>}
            {c.level && <><Icon name="right" size={14} /><span>{levelLabel(levelKey(c.level))}</span></>}
          </nav>
          <span className="cd2__pkg">{packageOf(c.title)}</span>
          <h1 className="cd2__title">{c.title}</h1>
          <p className="cd2__meta">
            <span><Icon name="play" size={16} /> {videos} lessons</span>
            {c.reviewCount > 0 && <span><Icon name="star" size={16} /> {Number(c.rating).toFixed(1)} ({c.reviewCount} review{c.reviewCount === 1 ? "" : "s"})</span>}
            <span><Icon name="user" size={16} /> {tutor}</span>
          </p>
        </div>
      </section>

      <div className={inApp ? "cd2__wrap cd2__grid" : "ds-container cd2__grid"}>
        <div className="cd2__main">
          {c.previewVideo && (
            <section className="cd2__card">
              <h2>Watch a free preview</h2>
              <video className="cd2__preview" src={c.previewVideo} controls playsInline preload="metadata" controlsList="nodownload" aria-label={`Preview of ${c.title}`} />
            </section>
          )}
          <section className="cd2__card">
            <h2>What&apos;s included</h2>
            <ul className="cd2__inc">{includes.map(([i, t]) => <li key={t}><span><Icon name={i} size={18} /></span>{t}</li>)}</ul>
          </section>
          <section className="cd2__card">
            <h2>About this course</h2>
            {paragraphs.length ? paragraphs.map((p, i) => <p key={i}>{p}</p>) : (
              <>
                <p>The lessons in this course are designed for {prog === "PD" ? "professionals" : `${c.level ? levelLabel(levelKey(c.level)) + " " : ""}${progLabel} students`} preparing for their examinations.</p>
                <p>To get the most from this course, watch the video lectures in order. The study notes, standard questions and answers and past question trends are there to broaden your understanding.</p>
              </>
            )}
          </section>
          {!!c.materials?.length && <section className="cd2__card"><Materials files={c.materials} /></section>}
          <section className="cd2__card">
            <CourseTabs lessons={lessons} reviews={reviews} title={c.title} />
          </section>
        </div>

        <aside className="cd2__buy">
          <div className="cd2__buycard">
            <div className="cd2__img"><CourseImage c={c} /></div>
            <div className="cd2__price">
              <strong>{c.isFree ? "Free" : naira(c.price)}</strong>
              {oldPrice > 0 && <s>{naira(oldPrice)}</s>}
            </div>
            <BuyButtons course={c} />
            {inApp && <SaveCourse id={c.id} />}
            <p className="cd2__fine"><Icon name="secure" size={14} /> Secure payment with Paystack. Works on the website and the app.</p>
          </div>
        </aside>
      </div>
    </main>
  );
}
