"use client";
import { useRef, useState } from "react";

type Exam = { code: string; name: string; count: number };

/** "Explore by exam": a row of cards that turn dark on hover, with dot pagination. */
export function ExamCarousel({ exams }: { exams: Exam[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(exams.length / 4));
  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: (el.scrollWidth / pages) * i, behavior: "smooth" });
    setPage(i);
  };
  return (
    <>
      <div className="xc" ref={track} onScroll={(e) => {
        const el = e.currentTarget;
        setPage(Math.round((el.scrollLeft / Math.max(1, el.scrollWidth - el.clientWidth)) * (pages - 1)));
      }}>
        {exams.map((x) => (
          <article key={x.code} className="xc__card">
            <h3>{x.name}</h3>
            <p>{x.count ? `${x.count} course${x.count === 1 ? "" : "s"}` : "Coming soon"}</p>
            <div className="xc__btns">
              <a href={`/courses/${x.code.toLowerCase()}`} className="pill pill--dark">View courses</a>
              <a href={`/courses/${x.code.toLowerCase()}`} className="pill pill--line">Learn more</a>
            </div>
          </article>
        ))}
      </div>
      {pages > 1 && (
        <div className="dots" role="tablist" aria-label="Pages">
          {Array.from({ length: pages }, (_, i) => (
            <button key={i} type="button" role="tab" aria-selected={page === i} aria-label={`Page ${i + 1}`} onClick={() => go(i)} />
          ))}
        </div>
      )}
    </>
  );
}
