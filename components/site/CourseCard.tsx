"use client";
import { useEffect, useRef, useState } from "react";
import { type Course, levelLabel, naira, programmeOf, thumb } from "@/lib/catalogue";
import { useStore } from "@/lib/client";
import { CartButton } from "./CartButton";
import { Icon } from "@/components/Icon";

/** One colour per exam body, so a grid of covers reads at a glance. */
const TONE: Record<string, [string, string]> = {
  ICAN: ["#1f1a16", "#f7883a"],
  ACCA: ["#3b1d4a", "#f0b3ff"],
  CITN: ["#0f3b2e", "#7be0b0"],
  CIS: ["#132a4f", "#8db7ff"],
  CIBN: ["#4a1d1d", "#ffb3a7"],
  ANAN: ["#2d2a12", "#f2dc6b"],
  CIMA: ["#123b3f", "#7fe3e8"],
  CFA: ["#1a2240", "#b4c2ff"],
  ICSAN: ["#3a2a12", "#ffd08a"],
  PD: ["#f5efe8", "#b85514"],
};
const short = (t: string) => t.replace(/\s*\((full|revision)[^)]*\)/i, "").trim();

/** A designed cover: exam body, level and the paper's name. No dependence on image hosting. */
export function CourseCover({ c, size = "md" }: { c: Pick<Course, "title" | "program" | "level">; size?: "md" | "lg" }) {
  const code = programmeOf(c);
  const [bg, fg] = TONE[code] || TONE.ICAN;
  const light = code === "PD";
  return (
    <div className={`cc cc--${size}`} style={{ background: bg, color: light ? "var(--ink)" : "#fff" }}>
      <span className="cc__code" style={{ color: fg }}>{code === "PD" ? "Professional development" : code}</span>
      <span className="cc__title">{short(c.title)}</span>
      {c.level && <span className="cc__level">{levelLabel(c.level)}</span>}
      <svg className="cc__mark" viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="58" fill="none" stroke={fg} strokeOpacity=".35" />
        <circle cx="60" cy="60" r="38" fill="none" stroke={fg} strokeOpacity=".25" />
        <circle cx="60" cy="60" r="18" fill={fg} fillOpacity=".9" />
      </svg>
    </div>
  );
}

/** The course's own image; the designed cover only if the image is missing or fails to load. */
export function CourseImage({ c }: { c: Course }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  const src = thumb(c);
  // An image that failed before React hydrated never fires onError: check once on mount.
  useEffect(() => {
    const el = ref.current;
    if (el && el.complete && !el.naturalWidth) setFailed(true);
  }, []);
  if (failed || src === "/img/hero.webp") return <CourseCover c={c} />;
  return <img ref={ref} className="crd__img" src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />;
}

export function CourseCard({ c }: { c: Course }) {
  const { owned } = useStore();
  const mine = owned.has(c.id) || c.owned;
  const href = mine ? `/learn/${c.id}` : `/course/${c.id}`;
  const soon = !c.lessonCount;
  return (
    <article className="crd" data-reveal>
      <a href={href} className="crd__cover" aria-label={c.title}>
        <CourseImage c={c} />
        {soon ? <span className="ds-pill ds-pill--muted crd__badge">Coming soon</span> : mine ? <span className="ds-pill ds-pill--success crd__badge">Enrolled</span> : null}
      </a>
      <div className="crd__body">
        {c.level && <span className="crd__level">{levelLabel(c.level)}</span>}
        <h3 className="crd__title"><a href={href}>{c.title}</a></h3>
        <div className="crd__meta">
          {c.lessonCount > 0 && <span><Icon name="play" size={16} /> {c.lessonCount} lesson{c.lessonCount === 1 ? "" : "s"}</span>}
          <span><Icon name="star" size={16} /> {c.reviewCount ? `${Number(c.rating).toFixed(1)} (${c.reviewCount})` : "New"}</span>
        </div>
        <div className="crd__foot">
          <span className="crd__price tabular">
            {c.isFree ? "Free" : naira(c.price)}
            {!!c.cancelPrice && c.cancelPrice > c.price && <s>{naira(c.cancelPrice)}</s>}
          </span>
          <span className="crd__acts">
            <CartButton c={c} />
            <a href={href} className="crd__go" aria-label={mine ? "Continue learning" : "View course"}><Icon name="arrow" size={18} /></a>
          </span>
        </div>
      </div>
    </article>
  );
}

/** Landing-page card (reference style): photo with a tag, title, price, outlined pill. */
export function PhotoCard({ c }: { c: Course }) {
  const { owned } = useStore();
  const mine = owned.has(c.id) || c.owned;
  const href = mine ? `/learn/${c.id}` : `/course/${c.id}`;
  return (
    <article className="pcard" data-reveal>
      <a href={href} className="pcard__img" aria-label={c.title}>
        <CourseImage c={c} />
        <span className="pcard__tag">{/revision/i.test(c.title) ? "Revision package" : "Full package"}</span>
      </a>
      <h3 className="pcard__title"><a href={href}>{c.title}</a></h3>
      <p className="pcard__price tabular">{c.isFree ? "Free" : naira(c.price)}</p>
      <div className="pcard__acts">
        <a href={href} className="pill pill--line">{mine ? "Continue learning" : "View course"}</a>
        <CartButton c={c} />
      </div>
    </article>
  );
}
