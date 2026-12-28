"use client";
/**
 * Signed-in student, cart and the API - shared by every page.
 * Accounts are the same Firebase accounts as the app.
 */
import { initializeApp, getApps } from "firebase/app";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail,
  EmailAuthProvider, reauthenticateWithCredential, updatePassword, verifyBeforeUpdateEmail,
  signInWithPopup, signInWithRedirect, getRedirectResult, GoogleAuthProvider, updateProfile, signOut, type User,
} from "firebase/auth";
import { getFirestore, doc, getDoc, setDoc } from "firebase/firestore/lite";
export { updateProfile };
export const profileRef = (uid: string) => doc(fs, "users", uid);
export { setDoc };
export const readProfile = async (uid: string) => (await getDoc(profileRef(uid))).data() as Record<string, string | null | undefined> | undefined;
/** Changing a login needs the password again. */
const prove = (password: string) => reauthenticateWithCredential(auth.currentUser!, EmailAuthProvider.credential(auth.currentUser!.email!, password));
export async function changePassword(old: string, next: string) {
  await prove(old);
  await updatePassword(auth.currentUser!, next);
}
/** The email only changes once the student opens the link sent to it. */
export async function changeEmail(email: string, password: string) {
  await prove(password);
  await verifyBeforeUpdateEmail(auth.currentUser!, email);
}
/** Files the API hosts, through this domain: its own address is blocked on some networks. */
export const fileUrl = (url: string) => url.replace(/^https?:\/\/(?:[a-z0-9-]+\.onrender\.com|(?:[a-z0-9-]+\.)?excelacademyonline\.com)(?=\/api\/)/i, "");
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { API, type Course } from "./catalogue";
import { dashUrl, forgetStudent, onWebsite, rememberStudent, rememberedStudent } from "./hosts";

const app = getApps()[0] || initializeApp({
  apiKey: "AIzaSyD_b49nKGyE6FrKyJ0X0GipuiTn9nwZOnI",
  authDomain: "excel-academy-online.firebaseapp.com",
  projectId: "excel-academy-online",
  appId: "1:1027112230279:web:7356d98f35a5b54df9c722",
});
export const auth = getAuth(app);
const fs = getFirestore(app);

/** This browser, for the one-browser-per-account rule. Empty when nothing can be stored. */
function browserId() {
  try {
    let id = localStorage.getItem("ea-browser");
    if (!id) localStorage.setItem("ea-browser", (id = `web-${Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("")}`));
    return id;
  } catch {
    return "";
  }
}
function browserName() {
  const u = navigator.userAgent;
  const b = /Edg/.test(u) ? "Edge" : /OPR|Opera/.test(u) ? "Opera" : /SamsungBrowser/.test(u) ? "Samsung Internet" : /Firefox|FxiOS/.test(u) ? "Firefox" : /Chrome|CriOS/.test(u) ? "Chrome" : /Safari/.test(u) ? "Safari" : "A browser";
  const on = /Android/.test(u) ? "Android" : /iPhone|iPad/.test(u) ? "iPhone or iPad" : /Windows/.test(u) ? "Windows" : /Mac/.test(u) ? "Mac" : /Linux/.test(u) ? "Linux" : "";
  return on ? `${b} on ${on}` : b;
}
/** Holds the account for this browser. [takeover] stops it in the one that has it. */
const claimBrowser = (takeover = false) =>
  api("/students/session/claim", { method: "POST", body: JSON.stringify({ deviceId: browserId(), deviceName: browserName(), platform: "web", takeover }) });

/** Calls the Excel Academy API as the signed-in student. */
export async function api<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  // Old purchases come back before courses are listed or paid for, so nobody pays twice.
  if (auth.currentUser && /^\/(students\/my-courses|payment\/initialize-payment)/.test(path)) await restoreOldPurchases(auth.currentUser.uid);
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (auth.currentUser) headers.Authorization = "Bearer " + (await auth.currentUser.getIdToken());
  const browser = auth.currentUser ? browserId() : "";
  if (browser) headers["X-Device-Id"] = browser;
  let res: Response;
  try {
    res = await fetch(API + path, { ...init, headers });
  } catch {
    throw new Error("No internet connection - check your network and try again.");
  }
  const body = await res.json().catch(() => ({}));
  if (res.status === 409 && body.code === "device_in_use") dispatchEvent(new CustomEvent("ea-elsewhere", { detail: body.data?.deviceName || "" }));
  if (!res.ok || body.status === "fail" || body.status === "error") throw Object.assign(new Error(body.message || `Something went wrong (${res.status})`), { status: res.status });
  return body as T;
}

/** Who invited this visitor (from /invite/{id}), kept until they have an account. */
const INVITE = "ea-invite";
async function claimInvite() {
  try {
    const link = localStorage.getItem(INVITE);
    if (!link) return;
    try {
      await api("/referrals/claim", { method: "POST", body: JSON.stringify({ referrerUid: link }) });
    } catch (e) {
      // Not a new account, already used, or not a real link: nothing to try again.
      if (![400, 404, 409].includes((e as { status?: number }).status || 0)) return;
    }
    localStorage.removeItem(INVITE);
  } catch {
    /* no storage */
  }
}

export const authError = (e: unknown) =>
  (({
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/wrong-password": "Incorrect email or password.",
    "auth/user-not-found": "No account with that email - create one instead.",
    "auth/email-already-in-use": "That email already has an account - log in instead.",
    "auth/weak-password": "Use at least 6 characters for the password.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/too-many-requests": "Too many attempts. Wait a moment and try again.",
    "auth/network-request-failed": "No internet connection.",
    "auth/popup-closed-by-user": "",
    "auth/cancelled-popup-request": "",
    "auth/unauthorized-domain": "Google sign-in isn't enabled for this web address yet. Use email and password, or try again later.",
    "auth/account-exists-with-different-credential": "This email already has an account - log in with your password instead.",
    "auth/user-disabled": "This account has been deactivated. Contact Excel Academy for help.",
    "auth/operation-not-allowed": "This sign-in method isn't available. Use email and password.",
  }) as Record<string, string>)[(e as { code?: string }).code || ""] ?? `Something went wrong (${(e as { code?: string }).code || "unknown"}). Please try again.`;

const claims = new Map<string, Promise<void>>();
/**
 * Gives back courses bought on the old website, matched by email. The app does
 * the same at sign-in. Runs once per visit; claiming again is harmless, and a
 * failed try is repeated the next time the course list loads.
 */
function restoreOldPurchases(uid: string) {
  let p = claims.get(uid);
  if (!p) {
    p = api("/students/recovery/claim", { method: "POST" }).then(
      () => {},
      (e) => {
        // "Nothing to restore" is the normal answer for new students.
        if (!/No previous purchases|no longer exist|another account|no email/i.test((e as Error).message)) claims.delete(uid);
      },
    );
    claims.set(uid, p);
  }
  return p;
}

/** The same profile document the app creates at sign-up. */
async function ensureProfile(user: User, name?: string) {
  const ref = doc(fs, "users", user.uid);
  const snap = await getDoc(ref).catch(() => null);
  if (snap && snap.exists()) return;
  await setDoc(ref, {
    name: name || user.displayName || "", username: name || user.displayName || "", phoneNumber: "",
    datecreated: new Date().toString(), dp: user.photoURL || null, email: user.email || "",
  }).catch(() => {});
}

type Ctx = {
  user: User | null;
  /** First name of whoever is logged in, also known on the website address. */
  student: string | null;
  ready: boolean;
  /** The other browser using this account, or null when it is this one's. */
  elsewhere: string | null;
  /** Moves the account to this browser. */
  useHere: () => Promise<void>;
  owned: Set<string>;
  refreshOwned: () => Promise<void>;
  cart: Course[];
  addToCart: (c: Course) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  /** Opens the sign-in dialog; `then` runs once signed in. */
  requireLogin: (reason?: string, then?: () => void) => void;
  authPrompt: { reason: string; then?: () => void } | null;
  closeAuth: () => void;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  google: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
};
const StoreContext = createContext<Ctx | null>(null);
export const useStore = () => useContext(StoreContext)!;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null),
    [ready, setReady] = useState(false),
    [elsewhere, setElsewhere] = useState<string | null>(null),
    [student, setStudent] = useState<string | null>(null),
    [owned, setOwned] = useState<Set<string>>(new Set()),
    [cart, setCart] = useState<Course[]>([]),
    [cartOpen, setCartOpen] = useState(false),
    [authPrompt, setAuthPrompt] = useState<Ctx["authPrompt"]>(null);

  const refreshOwned = useCallback(async () => {
    if (!auth.currentUser) return setOwned(new Set());
    try {
      const r = await api<{ AllCourses?: { _id?: string; id?: string }[] }>("/students/my-courses");
      setOwned(new Set((r.AllCourses || []).map((c) => String(c.id || c._id))));
    } catch {
      /* keeps the last known list */
    }
  }, []);

  useEffect(() => {
    // The claim names the other browser; later refusals don't, so keep the name.
    const on = (e: Event) => setElsewhere((was) => (e as CustomEvent<string>).detail || was || "another browser");
    addEventListener("ea-elsewhere", on);
    return () => removeEventListener("ea-elsewhere", on);
  }, []);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("ea-cart") || "[]");
      if (Array.isArray(saved)) setCart(saved);
    } catch {}
    const invite = new URLSearchParams(location.search).get("invite");
    if (invite && /^[A-Za-z0-9_-]{6,128}$/.test(invite)) {
      try {
        localStorage.setItem(INVITE, invite);
      } catch {}
    }
    // Back from a Google redirect sign-in: make sure the profile exists.
    getRedirectResult(auth).then((r) => r && ensureProfile(r.user)).catch(() => {});
    setStudent(rememberedStudent());
    // Courses carried over from the website's cart at login.
    const carried = new URLSearchParams(location.search).get("cart");
    if (carried) {
      const ids = carried.split(",");
      fetch(`${API}/all-courses`).then((r) => r.json()).then((b) => {
        const found = ((b.AllCourses || []) as Course[]).filter((c) => ids.includes(String(c.id)));
        setCart((list) => [...list, ...found.filter((c) => !list.some((x) => x.id === c.id))]);
        if (found.length) setCartOpen(true);
      }).catch(() => {});
    }
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setReady(true);
      if (u) {
        if (browserId()) claimBrowser().catch(() => {});
        claimInvite();
        const first = (u.displayName || u.email || "Student").split(/[\s@]/)[0];
        rememberStudent(first);
        setStudent(first);
      } else if (!onWebsite()) {
        // The website has no login of its own, so only the dashboard can say someone left.
        forgetStudent();
        setStudent(null);
      }
      refreshOwned();
    });
  }, [refreshOwned]);

  useEffect(() => {
    try {
      localStorage.setItem("ea-cart", JSON.stringify(cart));
    } catch {}
  }, [cart]);

  const after = useCallback(async () => {
    const then = authPrompt?.then;
    setAuthPrompt(null);
    await refreshOwned();
    then?.();
  }, [authPrompt, refreshOwned]);

  const value = useMemo<Ctx>(
    () => ({
      user, student, ready, elsewhere, owned, refreshOwned, cart, cartOpen, setCartOpen, authPrompt,
      addToCart: (c) => setCart((cs) => (cs.some((x) => x.id === c.id) ? cs : [...cs, c])),
      removeFromCart: (id) => setCart((cs) => cs.filter((c) => c.id !== id)),
      clearCart: () => setCart([]),
      requireLogin: (reason, then) => {
        // The website has no login of its own: send them to the dashboard and bring them back to this course.
        if (onWebsite()) {
          const course = location.pathname.match(/^\/course\/([^/]+)/);
          const ids = cart.map((c) => c.id).join(",");
          const next = course ? `/dashboard/explore/${course[1]}` : `/dashboard${ids ? `/explore?cart=${ids}` : ""}`;
          location.href = dashUrl(`/login?next=${encodeURIComponent(next)}`);
          return;
        }
        setAuthPrompt({ reason: reason || "Use the same account as the Excel Academy app.", then });
      },
      useHere: async () => {
        await claimBrowser(true);
        location.reload();
      },
      closeAuth: () => setAuthPrompt(null),
      login: async (email, password) => {
        await signInWithEmailAndPassword(auth, email, password);
        await after();
      },
      signup: async (name, email, password) => {
        const { user: u } = await createUserWithEmailAndPassword(auth, email, password);
        if (name) await updateProfile(u, { displayName: name });
        await ensureProfile(u, name);
        await after();
      },
      google: async () => {
        try {
          const { user: u } = await signInWithPopup(auth, new GoogleAuthProvider());
          await ensureProfile(u);
          await after();
        } catch (e) {
          // Pop-ups blocked (common on phones): sign in by redirect instead.
          if ((e as { code?: string }).code === "auth/popup-blocked" || (e as { code?: string }).code === "auth/operation-not-supported-in-this-environment") {
            await signInWithRedirect(auth, new GoogleAuthProvider());
            return;
          }
          throw e;
        }
      },
      resetPassword: (email) => sendPasswordResetEmail(auth, email),
      logout: async () => {
        // Frees the account for another browser. Logging out works without it too.
        await Promise.race([api("/students/session/release", { method: "POST", body: JSON.stringify({ deviceId: browserId() }) }).catch(() => {}), new Promise((r) => setTimeout(r, 2500))]);
        await signOut(auth);
        setElsewhere(null);
        forgetStudent();
        setStudent(null);
        setOwned(new Set());
      },
    }),
    [user, student, ready, elsewhere, owned, refreshOwned, cart, cartOpen, authPrompt, after],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
