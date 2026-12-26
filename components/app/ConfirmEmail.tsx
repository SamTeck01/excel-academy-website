"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { sendEmailVerification } from "firebase/auth";
import { api, auth, useStore } from "@/lib/client";

type Sent = { data: { verified?: boolean; method?: "code" | "link"; resendAfterSec?: number } };

/**
 * Shown on the dashboard until the student confirms their email. Courses bought
 * on the old website are only given back to someone who owns the address.
 */
export function ConfirmEmail() {
  const { user, refreshOwned } = useStore();
  const [verified, setVerified] = useState(true),
    [waiting, setWaiting] = useState(false),
    [step, setStep] = useState<"ask" | "code" | "link">("ask"),
    [code, setCode] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [left, setLeft] = useState(0);

  useEffect(() => {
    if (!user) return;
    api<{ data: { verified: boolean } }>("/students/email").then((r) => {
      setVerified(r.data.verified);
      if (r.data.verified) return;
      api<{ data: { needsEmailCheck?: boolean; claimed?: boolean } }>("/students/recovery")
        .then((x) => setWaiting(!!x.data.needsEmailCheck && !x.data.claimed))
        .catch(() => {});
    }).catch(() => {});
  }, [user]);

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  const done = useCallback(async () => {
    await auth.currentUser?.getIdToken(true);
    await refreshOwned();
    // The course lists on the page were loaded before the old courses came back.
    location.reload();
  }, [refreshOwned]);

  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await job();
    } catch (e) {
      const c = (e as { code?: string }).code;
      setError(c === "auth/too-many-requests" ? "Too many emails sent. Wait a few minutes and try again." : (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const send = () => run(async () => {
    const r = await api<Sent>("/students/email/send", { method: "POST" });
    if (r.data.verified) return done();
    if (r.data.method === "link") {
      if (auth.currentUser) await sendEmailVerification(auth.currentUser);
      setStep("link");
    } else setStep("code");
    setCode("");
    setLeft(r.data.resendAfterSec || 30);
  });

  const check = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      await api("/students/email/verify", { method: "POST", body: JSON.stringify({ code }) });
      await done();
    });
  };

  const opened = () => run(async () => {
    const r = await api<{ data: { verified: boolean } }>("/students/email");
    if (!r.data.verified) throw new Error("Not confirmed yet. Open the link in the email first.");
    await done();
  });

  if (!user || verified) return null;
  const again = <button type="button" className="pill-btn" disabled={busy || left > 0} onClick={send}>{left > 0 ? `Send again in ${left}s` : "Send again"}</button>;

  return (
    <section className="db-card confirm-email" aria-label="Confirm your email">
      <h2>{waiting ? "You have courses waiting" : "Confirm your email"}</h2>
      {step === "ask" && (
        <>
          <p>{waiting ? "This email bought courses on our old website. Confirm it is yours to get them back. You will not pay again." : `Confirm that ${user.email} is yours, so you never lose the courses you buy.`}</p>
          <div className="confirm-email__row"><button type="button" className="pill-btn pill-btn--solid" disabled={busy} onClick={send}>{busy ? "Sending…" : "Confirm my email"}</button></div>
        </>
      )}
      {step === "code" && (
        <form onSubmit={check}>
          <label htmlFor="email-code">Type the 6-digit code we sent to {user.email}. Check spam too.</label>
          <div className="confirm-email__row">
            <input id="email-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="000000" />
            <button className="pill-btn pill-btn--solid" disabled={busy || code.length !== 6}>{busy ? "Checking…" : "Confirm"}</button>
            {again}
          </div>
        </form>
      )}
      {step === "link" && (
        <>
          <p>We sent a link to {user.email}. Open it, then come back here. Check spam too.</p>
          <div className="confirm-email__row">
            <button type="button" className="pill-btn pill-btn--solid" disabled={busy} onClick={opened}>{busy ? "Checking…" : "I have opened it"}</button>
            {again}
          </div>
        </>
      )}
      {error && <p className="auth-error" role="alert">{error}</p>}
    </section>
  );
}
