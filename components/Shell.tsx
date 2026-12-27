"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { api, authError, useStore } from "@/lib/client";
import { dashUrl } from "@/lib/hosts";
import { naira, NO_COVER, smallThumb } from "@/lib/catalogue";

const NAV = [
  ["/", "Home"],
  ["/courses", "Courses"],
  ["/about", "About"],
  ["/contact", "Contact"],
] as const;
const TUTOR = "https://wa.me/2348094579949?text=Hello%20Excel%20Academy%2C%20I%27d%20like%20to%20become%20a%20tutor.";

export { Navbar } from "./site/Navbar";

/** Sign in / create account (same Firebase account as the app). */
export function AuthForm({ initialMode = "in", onDone }: { initialMode?: "in" | "up"; onDone?: () => void }) {
  const { login, signup, google, resetPassword } = useStore();
  const [mode, setMode] = useState(initialMode),
    [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [msg, setMsg] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      if (mode === "in") await login(email.trim(), password);
      else await signup(name.trim(), email.trim(), password);
      onDone?.();
    } catch (err) {
      setMsg(authError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <button type="button" className="auth-google" onClick={async () => {
        setMsg("");
        try { await google(); onDone?.(); } catch (err) { setMsg(authError(err)); }
      }}>
        <img src="/img/google.svg" alt="" width={18} height={18} /> Continue with Google
      </button>
      <div className="auth-or"><span>or</span></div>
      {mode === "up" && <label className="auth-field">Full name<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Your full name" required /></label>}
      <label className="auth-field">Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" required /></label>
      <label className="auth-field">
        <span className="auth-field__top">Password{mode === "in" && (
          <button type="button" className="auth-link" onClick={async () => {
            if (!email.trim()) return setMsg("Type your email first, then tap Forgot password.");
            try { await resetPassword(email.trim()); setMsg("Check your email for a link to reset your password."); } catch (err) { setMsg(authError(err)); }
          }}>Forgot password?</button>
        )}</span>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
          autoComplete={mode === "in" ? "current-password" : "new-password"} placeholder={mode === "in" ? "Your password" : "At least 6 characters"} required minLength={6} />
      </label>
      <div className="auth-error" role="alert">{msg}</div>
      <button type="submit" className="btn btn--primary" disabled={busy}>
        {busy ? "Please wait…" : mode === "in" ? "Log in" : "Create account"}
      </button>
      <button type="button" className="auth-switch" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(""); }}>
        {mode === "in" ? "New here? Create an account" : "Have an account? Log in"}
      </button>
    </form>
  );
}

/** Pops up when something needs a signed-in student. */
export function AuthDialog() {
  const { authPrompt, closeAuth } = useStore();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (authPrompt && !d.open) d.showModal();
    if (!authPrompt && d.open) d.close();
  }, [authPrompt]);
  return (
    <dialog ref={ref} className="auth-dialog" onClose={closeAuth} aria-label="Log in">
      <button type="button" className="auth-close" onClick={closeAuth} aria-label="Close">×</button>
      <div className="auth-dialog__body">
        <h2>Log in</h2>
        <p>{authPrompt?.reason}</p>
        {authPrompt && <AuthForm />}
      </div>
    </dialog>
  );
}

/** Slide-in cart; one Paystack checkout for everything in it (same as the app). */
export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, removeFromCart, clearCart, user, requireLogin, owned } = useStore();
  const [busy, setBusy] = useState(false),
    [err, setErr] = useState(""),
    [code, setCode] = useState(""),
    [coupon, setCoupon] = useState<{ code: string; discount: number } | null>(null),
    [couponMsg, setCouponMsg] = useState("");
  const items = cart.filter((c) => !owned.has(c.id));
  const total = items.reduce((s, c) => s + (Number(c.price) || 0), 0);

  const applyCoupon = async () => {
    setCouponMsg("");
    setCoupon(null);
    if (!user) return requireLogin("Log in to use a coupon");
    try {
      const r = await api<{ data: { code: string; discount: number } }>("/coupons/check", { method: "POST", body: JSON.stringify({ code, total }) });
      setCoupon(r.data);
      setCouponMsg(`Coupon applied: ${naira(r.data.discount)} off`);
    } catch (e) {
      setCouponMsg((e as Error).message);
    }
  };

  const checkout = async () => {
    if (!user) return requireLogin("Log in to complete your purchase", checkout);
    setBusy(true);
    setErr("");
    try {
      const r = await api<{ data: { authorization_url: string } }>("/payment/initialize-payment", {
        method: "POST",
        body: JSON.stringify({ courseIds: items.map((c) => c.id), coupon: coupon?.code, returnTo: `${location.origin}/dashboard/payment` }),
      });
      location.href = r.data.authorization_url;
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <>
      <div className={`drawer-backdrop${cartOpen ? " is-open" : ""}`} onClick={() => setCartOpen(false)} />
      <aside className={`drawer${cartOpen ? " is-open" : ""}`} aria-label="Cart" aria-hidden={!cartOpen}>
        <div className="drawer__head">
          <h2>Your cart</h2>
          <button type="button" className="auth-close" onClick={() => setCartOpen(false)} aria-label="Close cart">×</button>
        </div>
        {items.length === 0 ? (
          <p className="drawer__empty">Your cart is empty. <a href={user ? "/dashboard/explore" : "/courses"}>Browse courses</a></p>
        ) : (
          <>
            <ul className="drawer__list">
              {items.map((c) => (
                <li key={c.id}>
                  <img src={smallThumb(c)} alt="" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = NO_COVER; }} />
                  <div>
                    <strong>{c.title}</strong>
                    <span>{naira(c.price)}</span>
                  </div>
                  <button type="button" onClick={() => removeFromCart(c.id)} aria-label={`Remove ${c.title}`}>Remove</button>
                </li>
              ))}
            </ul>
            <div className="drawer__foot">
              {total >= 100000 && <p className="drawer__bonus">This order earns ₦3,500 off your next purchase.</p>}
              <form className="drawer__coupon" onSubmit={(e) => { e.preventDefault(); applyCoupon(); }}>
                <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Coupon code" aria-label="Coupon code" />
                <button type="submit" className="pill-btn" disabled={!code.trim()}>Apply</button>
              </form>
              {couponMsg && <p className={coupon ? "drawer__note" : "auth-error"} role="status">{couponMsg}</p>}
              <div className="drawer__total"><span>Total</span><strong>{naira(total - (coupon?.discount || 0))}</strong></div>
              <p className="drawer__note">Any gift-box credit you have comes off at checkout.</p>
              {err && <p className="auth-error">{err}</p>}
              <button type="button" className="btn btn--primary" disabled={busy} onClick={checkout}>
                {busy ? "Opening Paystack…" : "Checkout"}
              </button>
              <button type="button" className="auth-switch" onClick={clearCart}>Clear cart</button>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
