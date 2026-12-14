"use client";
import { useEffect, useRef, type ElementType } from "react";

/**
 * Heading whose words fade in one by one (light to dark) when it scrolls into view.
 * Server HTML has the full text, so it reads fine without JS.
 */
export function WordReveal({ text, as: Tag = "h2", className, accentFrom }: { text: string; as?: ElementType; className?: string; accentFrom?: number }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.classList.add("wr--armed");
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { el.classList.add("wr--in"); io.disconnect(); }
    }, { rootMargin: "0px 0px -10% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const words = text.split(" ");
  return (
    <Tag ref={ref} className={`wr ${className || ""}`}>
      {words.map((w, i) => (
        <span key={i} className={`wr__w${accentFrom !== undefined && i >= accentFrom ? " wr__w--accent" : ""}`} style={{ transitionDelay: `${i * 70}ms` }}>
          {w}{i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </Tag>
  );
}
