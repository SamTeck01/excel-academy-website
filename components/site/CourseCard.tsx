"use client";
import { useEffect, useRef, useState } from "react";
import { type Course, isNamed, levelLabel, naira, NO_COVER, thumb } from "@/lib/catalogue";
import { useStore } from "@/lib/client";
import { CartButton } from "./CartButton";
import { Icon } from "@/components/Icon";

/** The course's picture (the server picks a designed cover when staff uploaded none). */
export function CourseImage({ c }: { c: Course }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  const src = thumb(c);
  // An image that failed before React hydrated never fires onError: check once on mount.
  useEffect(() => {
    const el = ref.current;
    if (el && el.complete && !el.naturalWidth) setFailed(true);
  }, []);
  return <img ref={ref} className="crd__img" src={failed ? NO_COVER : src} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />;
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
        {!isNamed(thumb(c)) && <span className="pcard__tag">{/revision/i.test(c.title) ? "Revision package" : "Full package"}</span>}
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
