"use client";
import { useMemo, useState } from "react";
import { type Course, levelKey, levelLabel, naira, packageOf, isNamed, thumb } from "@/lib/catalogue";
import { useStore } from "@/lib/client";
import { CartButton } from "./CartButton";
import { Icon } from "@/components/Icon";
import { CourseImage } from "./CourseCard";

type Pkg = "Full package" | "Revision package";

/** Exam body page: pick Full or Revision, jump to a level, see that level's papers. */
export function ExamBody({ courses, levels, code }: { courses: Course[]; levels: string[]; code: string }) {
  const { owned } = useStore();
  const hasRevision = courses.some((c) => packageOf(c.title) === "Revision package");
  const [pkg, setPkg] = useState<Pkg>("Full package");
  const shown = hasRevision ? courses.filter((c) => packageOf(c.title) === pkg) : courses;
  const groups = useMemo(() => {
    const order = levels.map(levelKey);
    const m = new Map<string, Course[]>();
    for (const c of shown) {
      const k = levelKey(c.level) || "OTHER";
      m.set(k, [...(m.get(k) || []), c]);
    }
    return [...m.entries()].sort((a, b) => (order.indexOf(a[0]) + 1 || 99) - (order.indexOf(b[0]) + 1 || 99));
  }, [shown, levels]);
  const slug = (k: string) => "lvl-" + k.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  return (
    <>
      {hasRevision && (
        <div className="xb-toggle" role="tablist" aria-label="Package">
          {(["Full package", "Revision package"] as Pkg[]).map((p) => (
            <button key={p} role="tab" aria-selected={pkg === p} onClick={() => setPkg(p)}>{p}</button>
          ))}
        </div>
      )}
      {hasRevision && <p className="xb-note">{pkg === "Full package" ? "Full package: complete lectures, notes and past questions for the whole syllabus." : "Revision package: a fast, focused run-through of key topics before your exam."}</p>}
      {groups.length > 1 && (
        <nav className="xb-levels" aria-label="Levels">
          <div className="ds-container">
            {groups.map(([k]) => <a key={k} href={`#${slug(k)}`}>{k === "OTHER" ? "Other" : levelLabel(k)}</a>)}
          </div>
        </nav>
      )}
      <div className="ds-container xb-groups">
        {groups.map(([k, list]) => (
          <section key={k} id={slug(k)} className="xb-group">
            <div className="xb-group__head"><h2>{k === "OTHER" ? "Other courses" : levelLabel(k)}</h2><span>{list.length} course{list.length === 1 ? "" : "s"}</span></div>
            <div className="xb-grid">
              {list.map((c) => {
                const mine = owned.has(c.id) || c.owned;
                const href = mine ? `/learn/${c.id}` : `/course/${c.id}`;
                return (
                  <article key={c.id} className="pcard" data-reveal>
                    <a href={href} className="pcard__img" aria-label={c.title}><CourseImage c={c} />{(mine || !isNamed(thumb(c))) && <span className={`pcard__tag${mine ? " pcard__tag--mine" : ""}`}>{mine ? "Enrolled" : code}</span>}</a>
                    <h3 className="pcard__title"><a href={href}>{c.title.replace(/\s*\((full|revision|premium)[^)]*\)/i, "")}</a></h3>
                    <span className="xb-meta">
                      {c.reviewCount > 0 && <span><Icon name="star" size={14} /> {Number(c.rating).toFixed(1)}</span>}
                      {c.lessonCount > 0 ? <span>{c.lessonCount} lesson{c.lessonCount === 1 ? "" : "s"}</span> : <span>Coming soon</span>}
                    </span>
                    <span className="pcard__price">{c.isFree ? "Free" : naira(c.price)}</span>
                    <div className="pcard__acts">
                      <a href={href} className="pill pill--line">{mine ? "Continue learning" : "View course"}</a>
                      <CartButton c={c} />
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
        {!groups.length && <p className="xb-note">No {pkg.toLowerCase()} courses here yet.</p>}
      </div>
    </>
  );
}
