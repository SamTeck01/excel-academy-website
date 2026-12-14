"use client";
import { useState } from "react";
import type { Course } from "@/lib/catalogue";
import { CourseCard } from "./CourseCard";

/** Home: a tab per exam body, up to 8 courses each. */
export function PopularCourses({ groups }: { groups: [string, Course[]][] }) {
  const [tab, setTab] = useState(groups[0]?.[0]);
  const list = groups.find(([k]) => k === tab)?.[1] || [];
  return (
    <>
      <div className="tabs" role="tablist" aria-label="Exam body">
        {groups.map(([k, cs]) => (
          <button key={k} role="tab" aria-selected={tab === k} className="tabs__btn" onClick={() => setTab(k)}>
            {k} <span>{cs.length}</span>
          </button>
        ))}
      </div>
      <div className="grid4">
        {list.slice(0, 8).map((c) => <CourseCard key={c.id} c={c} />)}
      </div>
    </>
  );
}
