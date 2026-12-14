"use client";
import { useEffect } from "react";
import { AuthForm } from "./Shell";
import { useStore } from "@/lib/client";
import { Wave } from "./site/Wave";
import { siteHome } from "@/lib/site";
import { TESTIMONIALS } from "@/lib/content";

/** Split-screen log in / sign up: photo and a real student quote on the left, the form on the right. */
export function AuthPage({ mode }: { mode: "in" | "up" }) {
  const { user, ready } = useStore();
  const next = () => {
    const to = new URLSearchParams(location.search).get("next") || "/dashboard";
    location.href = to.startsWith("/") && !to.startsWith("//") ? to : "/dashboard";
  };
  useEffect(() => {
    if (ready && user) next();
  }, [ready, user]);
  const t = TESTIMONIALS[0];
  const qs = typeof window === "undefined" ? "" : location.search;
  return (
    <main className="auth2">
      <aside className="auth2__side" aria-hidden="true">
        <a href={siteHome} className="nv__logo auth2__logo"><img src="/img/logo.webp" alt="" width={44} height={32} />Excel Academy</a>
        <Wave className="auth2__wave" />
        <img className="auth2__photo" src="/img/auth-side.webp" alt="" />
        <figure className="auth2__quote">
          <blockquote>“{t.quote}”</blockquote>
          <figcaption>{t.name} · {t.batch}</figcaption>
        </figure>
      </aside>
      <div className="auth2__main">
        <a href={siteHome} className="nv__logo auth2__logo auth2__logo--m"><img src="/img/logo.webp" alt="" width={44} height={32} />Excel Academy</a>
        <div className="auth2__card">
          <div className="auth2__tabs" role="tablist">
            <a href={`/login${qs}`} role="tab" aria-selected={mode === "in"}>Log in</a>
            <a href={`/signup${qs}`} role="tab" aria-selected={mode === "up"}>Create account</a>
          </div>
          <h1>{mode === "in" ? "Welcome back" : "Create your account"}</h1>
          <p>{mode === "in" ? "Log in to continue your preparation." : "Start learning today. The same account works in the app."}</p>
          <AuthForm key={mode} initialMode={mode} onDone={next} />
        </div>
      </div>
    </main>
  );
}
