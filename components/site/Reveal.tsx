"use client";
import { useEffect } from "react";

/**
 * Fades [data-reveal] blocks up once as they scroll into view.
 * Only blocks still below the fold are hidden, and only by this script,
 * so nothing is ever invisible if it fails.
 */
export function Reveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const show = (el: Element) => el.classList.add("is-in");
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target as HTMLElement;
        const sibs = el.parentElement ? [...el.parentElement.children].filter((n) => n.classList.contains("rv")) : [];
        el.style.transitionDelay = `${Math.min(Math.max(sibs.indexOf(el), 0), 5) * 60}ms`;
        show(el);
        io.unobserve(el);
      }),
      { rootMargin: "0px 0px -6% 0px" },
    );
    const watch = () =>
      document.querySelectorAll("[data-reveal]:not(.is-in)").forEach((el) => {
        el.classList.add("rv");
        if (el.getBoundingClientRect().top < window.innerHeight) show(el);
        else io.observe(el);
      });
    watch();
    const mo = new MutationObserver(watch);
    mo.observe(document.body, { childList: true, subtree: true });
    // Safety net: never leave anything hidden.
    const t = setTimeout(() => document.querySelectorAll(".rv:not(.is-in)").forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight * 1.2) show(el);
    }), 2500);
    return () => { io.disconnect(); mo.disconnect(); clearTimeout(t); };
  }, []);
  return null;
}
