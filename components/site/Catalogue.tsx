"use client";
import { useEffect, useMemo, useState } from "react";
import { type Course, levelKey, levelLabel, packageOf, programmeOf } from "@/lib/catalogue";
import { searchCourses } from "@/lib/search";
import { Icon } from "@/components/Icon";
import { CourseCard } from "./CourseCard";

type Sort = "popular" | "price-low" | "price-high" | "az";
const BODY_LABEL = (k: string) => (k === "PD" ? "Professional development" : k);

/** Course browser: filter sidebar (a bottom sheet on phones), sort, search and a card grid. */
export function Catalogue({ courses, initialBody, levelsOrder = [] }: { courses: Course[]; initialBody?: string; levelsOrder?: string[] }) {
  const [q, setQ] = useState("");
  const [bodies, setBodies] = useState<string[]>(initialBody ? [initialBody] : []);
  const [levels, setLevels] = useState<string[]>([]);
  const [pkg, setPkg] = useState<string[]>([]);
  const [price, setPrice] = useState<"all" | "free" | "paid">("all");
  const [readyOnly, setReadyOnly] = useState(false);
  const [sort, setSort] = useState<Sort>("popular");
  const [sheet, setSheet] = useState(false);
  const [shown, setShown] = useState(12);

  const count = (pred: (c: Course) => boolean) => courses.filter(pred).length;
  const bodyList = useMemo(() => [...new Set(courses.map(programmeOf))].sort((a, b) => count((c) => programmeOf(c) === b) - count((c) => programmeOf(c) === a)), [courses]); // eslint-disable-line react-hooks/exhaustive-deps
  const levelList = useMemo(() => {
    const scope = bodies.length ? courses.filter((c) => bodies.includes(programmeOf(c))) : courses;
    const ls = [...new Set(scope.map((c) => levelKey(c.level)).filter(Boolean))];
    return ls.sort((a, b) => (levelsOrder.indexOf(a) + 1 || 99) - (levelsOrder.indexOf(b) + 1 || 99) || a.localeCompare(b));
  }, [courses, bodies, levelsOrder]);
  const hasPackages = courses.some((c) => /revision/i.test(c.title));

  const list = useMemo(() => {
    const term = q.trim();
    const out = (term ? searchCourses(courses, term).found : [...courses]).filter((c) =>
      (!bodies.length || bodies.includes(programmeOf(c))) &&
      (!levels.length || levels.includes(levelKey(c.level))) &&
      (!pkg.length || pkg.includes(packageOf(c.title))) &&
      (price === "all" || (price === "free" ? c.isFree : !c.isFree)) &&
      (!readyOnly || c.lessonCount > 0),
    );
    const by: Record<Sort, (a: Course, b: Course) => number> = {
      popular: (a, b) => (b.lessonCount > 0 ? 1 : 0) - (a.lessonCount > 0 ? 1 : 0) || (b.reviewCount || 0) - (a.reviewCount || 0) || b.lessonCount - a.lessonCount,
      "price-low": (a, b) => a.price - b.price,
      "price-high": (a, b) => b.price - a.price,
      az: (a, b) => a.title.localeCompare(b.title),
    };
    // A search keeps its best matches first unless another order is chosen.
    return term && sort === "popular" ? out : out.sort(by[sort]);
  }, [courses, q, bodies, levels, pkg, price, readyOnly, sort]);

  useEffect(() => setShown(12), [q, bodies, levels, pkg, price, readyOnly, sort]);
  useEffect(() => { document.body.style.overflow = sheet ? "hidden" : ""; }, [sheet]);

  const toggle = (arr: string[], set: (v: string[]) => void, v: string) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const active = bodies.length + levels.length + pkg.length + (price !== "all" ? 1 : 0) + (readyOnly ? 1 : 0);
  const clear = () => { setBodies([]); setLevels([]); setPkg([]); setPrice("all"); setReadyOnly(false); setQ(""); };

  const filters = (
    <div className="flt">
      <div className="flt__top">
        <strong>Filters</strong>
        {active > 0 && <button type="button" className="ds-btn ds-btn--ghost" onClick={clear}>Clear all</button>}
      </div>
      {!initialBody && (
        <fieldset className="flt__group">
          <legend>Exam body</legend>
          {bodyList.map((b) => (
            <label key={b} className="chk">
              <input type="checkbox" checked={bodies.includes(b)} onChange={() => { toggle(bodies, setBodies, b); setLevels([]); }} />
              <span>{BODY_LABEL(b)}</span><small>{count((c) => programmeOf(c) === b)}</small>
            </label>
          ))}
        </fieldset>
      )}
      {levelList.length > 0 && (
        <fieldset className="flt__group">
          <legend>Level</legend>
          {levelList.map((l) => (
            <label key={l} className="chk">
              <input type="checkbox" checked={levels.includes(l)} onChange={() => toggle(levels, setLevels, l)} />
              <span>{levelLabel(l)}</span>
            </label>
          ))}
        </fieldset>
      )}
      {hasPackages && (
        <fieldset className="flt__group">
          <legend>Package</legend>
          {["Full package", "Revision package"].map((p) => (
            <label key={p} className="chk">
              <input type="checkbox" checked={pkg.includes(p)} onChange={() => toggle(pkg, setPkg, p)} />
              <span>{p}</span>
            </label>
          ))}
          <p className="flt__note">Full package: lectures that explain every topic, plus practice and past questions. Revision: practice and past questions only.</p>
        </fieldset>
      )}
      <fieldset className="flt__group">
        <legend>Price</legend>
        {(["all", "paid", "free"] as const).map((p) => (
          <label key={p} className="chk chk--radio">
            <input type="radio" name="price" checked={price === p} onChange={() => setPrice(p)} />
            <span>{p === "all" ? "Any price" : p === "free" ? "Free" : "Paid"}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className="flt__group">
        <legend>Availability</legend>
        <label className="chk">
          <input type="checkbox" checked={readyOnly} onChange={() => setReadyOnly(!readyOnly)} />
          <span>Lessons available now</span>
        </label>
      </fieldset>
    </div>
  );

  return (
    <div className="cat">
      <aside className="cat__side">{filters}</aside>

      <div className="cat__main">
        <div className="cat__bar">
          <label className="cat__search">
            <Icon name="search" size={18} />
            <input className="ds-input" type="search" placeholder="Search courses, papers or levels" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search courses" />
          </label>
          <button type="button" className="ds-btn ds-btn--secondary cat__filter-btn" onClick={() => setSheet(true)}>
            <Icon name="filter" size={18} /> Filters{active ? ` (${active})` : ""}
          </button>
          <select className="ds-select cat__sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort courses">
            <option value="popular">Most popular</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
            <option value="az">Name: A to Z</option>
          </select>
        </div>

        <div className="cat__meta">
          <span><b className="tabular">{list.length}</b> course{list.length === 1 ? "" : "s"}</span>
          <div className="cat__pills">
            {[...bodies.map((b) => [b, () => toggle(bodies, setBodies, b)] as const).filter(() => !initialBody),
              ...levels.map((l) => [levelLabel(l), () => toggle(levels, setLevels, l)] as const),
              ...pkg.map((p) => [p, () => toggle(pkg, setPkg, p)] as const),
              ...(price !== "all" ? [[price === "free" ? "Free" : "Paid", () => setPrice("all")] as const] : []),
              ...(readyOnly ? [["Available now", () => setReadyOnly(false)] as const] : []),
            ].map(([label, off]) => (
              <button key={label} type="button" className="ds-pill cat__pill" onClick={off}>{label} <Icon name="close" size={14} /></button>
            ))}
          </div>
        </div>

        {list.length ? (
          <>
            <div className="grid3 grid--stack">
              {list.slice(0, shown).map((c) => <CourseCard key={c.id} c={c} />)}
            </div>
            {shown < list.length && (
              <div style={{ textAlign: "center", marginTop: 32 }}>
                <button type="button" className="ds-btn ds-btn--secondary ds-btn--lg" onClick={() => setShown(shown + 12)}>Show more courses</button>
              </div>
            )}
          </>
        ) : (
          <div className="empty">
            <Icon name="search" size={40} />
            <h3 className="ds-h3">No courses match those filters</h3>
            <p>Try fewer filters, or ask us on WhatsApp if the course you need is coming.</p>
            <button type="button" className="ds-btn ds-btn--primary" onClick={clear}>Clear filters</button>
          </div>
        )}
      </div>

      <div className={`sheet${sheet ? " is-open" : ""}`} aria-hidden={!sheet}>
        <div className="sheet__scrim" onClick={() => setSheet(false)} />
        <div className="sheet__panel" role="dialog" aria-label="Filters">
          <div className="sheet__body">{filters}</div>
          <div className="sheet__foot">
            <button type="button" className="ds-btn ds-btn--primary ds-btn--lg ds-btn--block" onClick={() => setSheet(false)}>Show {list.length} courses</button>
          </div>
        </div>
      </div>
    </div>
  );
}
