"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/client";
import { dashUrl } from "@/lib/hosts";
import { Icon } from "@/components/Icon";
import { ThemeButton } from "@/components/Theme";
import { MENU_BODIES, NAV_LINKS as LINKS, TUTOR_URL } from "@/lib/site";

export function Navbar() {
  const path = usePathname() || "/";
  const { student, cart, setCartOpen, requireLogin } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  const active = (href: string) => path.startsWith(href);
  const cartBtn = (
    <button type="button" className="ds-icon-btn" aria-label={`Cart, ${cart.length} items`} onClick={() => setCartOpen(true)}>
      <Icon name="bag" size={20} />
      {cart.length > 0 && <span className="ds-count">{cart.length}</span>}
    </button>
  );

  return (
    <>
      <div className="promo">Online classes for professional exams: ICAN, ACCA, CITN, CIS, ICSAN and more</div>
      <header className={`nv${scrolled || open ? " is-scrolled" : ""}`}>
        <div className="ds-container nv__inner">
          <a href="/" className="nv__logo" aria-label="Excel Academy home">
            <img src="/img/logo.webp" alt="" width={44} height={32} />
            Excel Academy
          </a>

          <nav className="nv__links" aria-label="Main">
            <div className="nv__mega-wrap">
              <a href="/courses" className={`nv__link${active("/course") ? " is-active" : ""}`}>
                Courses <Icon name="down" size={16} />
              </a>
              <div className="nv__mega" role="menu">
                {MENU_BODIES.map(([code, name]) => (
                  <a key={code} href={`/courses/${code.toLowerCase()}`} className="nv__mega-item" role="menuitem">
                    <b>{code}</b>
                    {name}
                  </a>
                ))}
                <div className="nv__mega-aside">
                  <div style={{ display: "grid", gap: 8 }}>
                    <Icon name="cap" size={26} />
                    <strong>Everything you need to pass</strong>
                    <p>Expert lessons, summary notes, solved past questions, tutor support and mock exams.</p>
                  </div>
                  <a href="/courses" className="ds-btn ds-btn--primary ds-btn--sm">All courses</a>
                </div>
              </div>
            </div>
            {LINKS.map(([href, label]) => (
              <a key={href} href={href} className={`nv__link${active(href) ? " is-active" : ""}`} aria-current={active(href) ? "page" : undefined}>
                {label}
              </a>
            ))}
            <a href={TUTOR_URL} target="_blank" rel="noopener" className="nv__link">Teach with us</a>
          </nav>

          <div className="nv__actions">
            <ThemeButton className="ds-icon-btn" />
            {cartBtn}
            {student ? (
              <a href={dashUrl("/dashboard")} className="nv__pill nv__desk">My dashboard</a>
            ) : (
              <>
                <button type="button" className="nv__login nv__desk" onClick={() => requireLogin()}>Sign in</button>
                <a href="/signup" className="nv__pill nv__desk">Get started</a>
              </>
            )}
            <button type="button" className="ds-icon-btn nv__menu-btn" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
              <Icon name={open ? "close" : "menu"} size={20} />
            </button>
          </div>
        </div>
      </header>

      <div className={`nv__sheet${open ? " is-open" : ""}`} aria-hidden={!open}>
        <details open>
          <summary>Courses <Icon name="down" size={20} /></summary>
          <div className="nv__sheet-grid">
            {MENU_BODIES.map(([code]) => (
              <a key={code} href={`/courses/${code.toLowerCase()}`}>{code === "PD" ? "Prof. development" : code}</a>
            ))}
            <a href="/courses" style={{ gridColumn: "1 / -1", textAlign: "center" }}>All courses</a>
          </div>
        </details>
        {LINKS.map(([href, label]) => (
          <a key={href} href={href} className="nv__sheet-link">{label} <Icon name="right" size={20} /></a>
        ))}
        <a href={TUTOR_URL} target="_blank" rel="noopener" className="nv__sheet-link">Teach with us <Icon name="right" size={20} /></a>
        <div className="nv__sheet-foot">
          {student ? (
            <a href={dashUrl("/dashboard")} className="ds-btn ds-btn--primary ds-btn--lg ds-btn--block">Go to my dashboard</a>
          ) : (
            <>
              <a href="/signup" className="ds-btn ds-btn--primary ds-btn--lg ds-btn--block">Get started free</a>
              <button type="button" className="ds-btn ds-btn--secondary ds-btn--lg ds-btn--block" onClick={() => { setOpen(false); requireLogin(); }}>Log in</button>
            </>
          )}
        </div>
      </div>
    </>
  );
}
