"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, auth, authError, changeEmail, changePassword, fileUrl, profileRef, readProfile, setDoc, updateProfile, useStore } from "@/lib/client";
import { naira } from "@/lib/catalogue";
import { siteUrl } from "@/lib/hosts";
import { ThemePick } from "@/components/Theme";
import { useApi } from "@/lib/useApi";
import { ErrorBox, PageHead, Skeleton } from "@/components/app/ui";

type Order = { reference: string; amount: number; paidAt?: string; courses?: { title?: string }[]; courseIds?: string[] };
type Form = { name: string; username: string; phone: string; birthday: string; gender: string };

/** A square photo of at most 400px, small enough for the server. */
async function shrink(file: File): Promise<string> {
  const pic = await createImageBitmap(file).catch(() => { throw new Error("This picture can't be opened. Choose a JPG or PNG."); });
  const side = Math.min(pic.width, pic.height), out = Math.min(400, side);
  const c = Object.assign(document.createElement("canvas"), { width: out, height: out }), g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, out, out);
  g.drawImage(pic, (pic.width - side) / 2, (pic.height - side) / 2, side, side, 0, 0, out, out);
  return c.toDataURL("image/jpeg", 0.82);
}
const wrong = (e: unknown) => {
  const code = (e as { code?: string }).code || "";
  if (/wrong-password|invalid-credential/.test(code)) return "That password is not correct.";
  if (/email-already-in-use/.test(code)) return "Another account already uses that email.";
  return code.startsWith("auth/") ? authError(e) : (e as Error).message;
};

/** The student's account: profile, login, payments with receipts, log out. */
export default function AccountPage() {
  const { user, logout, resetPassword } = useStore();
  const orders = useApi<Order[]>("/students/orders", (b) => b.data || []);
  const [form, setForm] = useState<Form | null>(null), [failed, setFailed] = useState("");
  const [photo, setPhoto] = useState<string | null>(null), [busy, setBusy] = useState(""), [msg, setMsg] = useState(""), [error, setError] = useState("");
  const [open, setOpen] = useState<"" | "password" | "email">("");
  const pick = useRef<HTMLInputElement>(null);

  const load = () => {
    const u = auth.currentUser;
    if (!u) return;
    setFailed("");
    readProfile(u.uid).then((p) => {
      setForm({ name: p?.name || u.displayName || "", username: p?.username || "", phone: p?.phoneNumber || "", birthday: (p?.dateOfBirth || "").slice(0, 10), gender: p?.gender || "" });
      setPhoto(p?.dp || u.photoURL);
    }, () => setFailed("We could not load your profile. Check your connection."));
  };
  useEffect(load, [user?.uid]);
  if (!user) return <Skeleton h={300} />;
  const hasPassword = user.providerData.some((p) => p.providerId === "password");
  const set = (k: keyof Form) => (e: { target: { value: string } }) => setForm((f) => f && { ...f, [k]: e.target.value });
  const run = async (what: string, job: () => Promise<string>) => {
    setBusy(what);
    setMsg("");
    setError("");
    try { setMsg(await job()); } catch (e) { setError(wrong(e)); }
    setBusy("");
  };
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!form!.name.trim()) return setError("Enter your name.");
    run("save", async () => {
      const f = form!, name = f.name.trim();
      // The same profile the app shows (merge: only these fields change).
      await setDoc(profileRef(user.uid), { name, username: f.username.trim(), phoneNumber: f.phone.trim(), gender: f.gender || null, dateOfBirth: f.birthday ? `${f.birthday}T00:00:00.000` : null }, { merge: true });
      if (user.displayName !== name) await updateProfile(user, { displayName: name });
      return "Saved.";
    });
  };
  const note = <>{error && <p className="rf-error" role="alert">{error}</p>}{msg && <p className="rf-good" role="status">{msg}</p>}</>;
  const last = new Date(), limit = `${last.getFullYear() - 13}-${String(last.getMonth() + 1).padStart(2, "0")}-${String(last.getDate()).padStart(2, "0")}`;

  return (
    <>
      <PageHead title="Account" />
      <div className="rf">
        {failed ? <ErrorBox message={failed} onRetry={load} /> : !form ? <Skeleton h={480} /> : (
          <form className="rf-card rf-form" onSubmit={save}>
            <div className="ac-photo">
              <span className="lb-face">{photo ? <img src={fileUrl(photo)} alt="Your photo" /> : form.name.trim()[0]?.toUpperCase() || "?"}</span>
              <button type="button" className="pill-btn" disabled={!!busy} onClick={() => pick.current?.click()}>{busy === "photo" ? "Saving…" : photo ? "Change photo" : "Add a photo"}</button>
              <input ref={pick} type="file" accept="image/*" hidden onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) run("photo", async () => {
                  const r = await api<{ data: { url: string } }>("/students/photo", { method: "POST", body: JSON.stringify({ image: await shrink(f) }) });
                  setPhoto(r.data.url);
                  await user.reload().catch(() => {});
                  return "Photo saved.";
                });
              }} />
            </div>
            <label>Full name<input value={form.name} onChange={set("name")} autoComplete="name" required /><small>It is printed on your certificates.</small></label>
            <label>Username<input value={form.username} onChange={set("username")} autoComplete="username" /></label>
            <label>Phone number<input type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" /></label>
            <label>Date of birth (optional)<input type="date" max={limit} min="1930-01-01" value={form.birthday} onChange={set("birthday")} /></label>
            <label>Gender (optional)<select value={form.gender} onChange={set("gender")}><option value="">Choose</option>{["Female", "Male", "Prefer not to say"].map((g) => <option key={g}>{g}</option>)}</select></label>
            {!open && note}
            <div><button className="pill-btn pill-btn--solid" disabled={!!busy}>{busy === "save" ? "Saving…" : "Save"}</button></div>
          </form>
        )}

        <div className="ac-side">
          <section className="rf-card">
            <h2 className="ex-left">Login</h2>
            <div className="rf-bank"><span><small>Email</small><strong>{user.email}</strong></span>{hasPassword && <button type="button" onClick={() => { setOpen("email"); setMsg(""); setError(""); }}>Change</button>}</div>
            {hasPassword ? <div className="rf-bank"><span><small>Password</small><strong>••••••••</strong></span><button type="button" onClick={() => { setOpen("password"); setMsg(""); setError(""); }}>Change</button></div>
              : <p className="rf-note">You log in with Google, so there is no password to change here.</p>}
            {open && (
              <form className="rf-form rf-ask" key={open} onSubmit={(e) => {
                e.preventDefault();
                const d = new FormData(e.currentTarget), now = String(d.get("now")), next = String(d.get("next")).trim();
                if (open === "password" && next.length < 8) return setError("Use at least 8 characters for the new password.");
                run("login", async () => {
                  if (open === "password") await changePassword(now, next); else await changeEmail(next, now);
                  setOpen("");
                  return open === "password" ? "Password changed." : `Open the link we sent to ${next} to finish changing your email.`;
                });
              }}>
                {open === "email" && <label>New email<input name="next" type="email" required autoComplete="email" /></label>}
                <label>{open === "email" ? "Your password" : "Password now"}<input name="now" type="password" required autoComplete="current-password" /></label>
                {open === "password" && <label>New password<input name="next" type="password" required autoComplete="new-password" /><small>At least 8 characters.</small></label>}
                {note}
                <div><button className="pill-btn pill-btn--solid" disabled={!!busy}>{busy === "login" ? "Saving…" : open === "email" ? "Send the link" : "Change password"}</button><button type="button" className="pill-btn" onClick={() => { setOpen(""); setError(""); }}>Cancel</button></div>
                <button type="button" className="cn-copy" disabled={!!busy} onClick={() => run("login", async () => { await resetPassword(user.email || ""); return "We sent a reset link to your email."; })}>Forgot your password?</button>
              </form>
            )}
            <p className="rf-note">An account can be used on one phone and in one browser at a time.</p>
            <button type="button" className="pill-btn" onClick={async () => { await logout(); location.href = siteUrl("/"); }}>Log out</button>
            <p className="rf-note"><a href="/delete-account">Delete my account</a></p>
          </section>

          <section className="rf-card">
            <h2 className="ex-left">Appearance</h2>
            <ThemePick />
          </section>

          <section className="rf-card" id="payments">
            <h2 className="ex-left">Payments and receipts</h2>
            {orders.error ? <ErrorBox message={orders.error} onRetry={orders.reload} /> : !orders.data ? <Skeleton h={60} n={2} /> : !orders.data.length ? <p className="rf-note">No payments yet. <a href="/dashboard/explore">See courses</a></p> : (
              <ul className="ac-orders">
                {orders.data.map((o) => (
                  <li key={o.reference}>
                    <span><strong>{(o.courses || []).map((c) => c.title).filter(Boolean).join(", ") || `${(o.courseIds || []).length} course(s)`}</strong>
                      <small>{[naira(o.amount), o.paidAt && new Date(o.paidAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })].filter(Boolean).join(" · ")}</small></span>
                    <a href={`/dashboard/account/receipt/${encodeURIComponent(o.reference)}`}>Receipt</a>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
