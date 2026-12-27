"use client";
import { useEffect, useRef, useState } from "react";
import type { Course } from "@/lib/catalogue";
import { fileUrl } from "@/lib/client";
import { useApi } from "@/lib/useApi";
import { Icon } from "@/components/Icon";

type News = { id: string; title: string; body: string; image: string | null; buttonLabel: string; courseId: string };

/** An announcement the team chose to pop up, shown once in this browser. */
export function NewsPopup({ courses }: { courses?: Course[] }) {
  const news = useApi<News | null>("/announcements/popup", (b) => b.data || null);
  const box = useRef<HTMLDialogElement>(null), [shown, setShown] = useState(false);
  const n = news.data;
  useEffect(() => {
    if (!n || shown || (n.courseId && !courses)) return;
    try {
      if (localStorage.getItem("ea-news") === n.id) return;
      localStorage.setItem("ea-news", n.id);
    } catch {
      return;
    }
    setShown(true);
    box.current?.showModal();
  }, [n, courses, shown]);
  if (!n) return null;
  // The button only shows when the course it opens is still there.
  const course = n.courseId && courses?.find((c) => c.id === n.courseId);
  const close = () => box.current?.close();
  return (
    <dialog ref={box} className="news" aria-label={n.title} onClick={(e) => e.target === e.currentTarget && close()}>
      <div>
        <button type="button" className="news-x" aria-label="Close" onClick={close}><Icon name="close" size={18} /></button>
        {n.image && <img src={fileUrl(n.image)} alt="" />}
        <h2>{n.title}</h2>
        <p>{n.body}</p>
        {course ? <a className="pill-btn pill-btn--solid" href={`/dashboard/explore/${course.id}`}>{n.buttonLabel || "See the course"}</a> : <button type="button" className="pill-btn" onClick={close}>Close</button>}
      </div>
    </dialog>
  );
}
