"use client";
import { useState } from "react";
import { Icon } from "@/components/Icon";

/** Accordion: one item open at a time. */
export function Faq({ items }: { items: { q: string; a: string[] }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="faq2">
      {items.map((it, i) => (
        <div key={it.q} className={`faq2__item${open === i ? " is-open" : ""}`}>
          <button type="button" className="faq2__q" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
            {it.q}
            <span className="faq2__icon"><Icon name="add" size={18} /></span>
          </button>
          <div className="faq2__a" hidden={open !== i}>
            {it.a.map((p) => <p key={p.slice(0, 30)}>{p}</p>)}
          </div>
        </div>
      ))}
    </div>
  );
}
