"use client";
import { useState } from "react";
import { AuthForm } from "./Shell";
import { api, useStore } from "@/lib/client";

/** Public account-deletion page (Google Play requirement). Works for app and website accounts. */
export function DeleteAccount() {
  const { user, ready, logout } = useStore();
  const [confirm, setConfirm] = useState(""),
    [busy, setBusy] = useState(false),
    [msg, setMsg] = useState(""),
    [done, setDone] = useState(false);

  const remove = async () => {
    setBusy(true);
    setMsg("");
    try {
      await api("/auth/account", { method: "DELETE" });
      await logout().catch(() => {});
      setDone(true);
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-page__card">
        <h1>Delete your account</h1>
        {done ? (
          <p>Your Excel Academy account and personal data have been deleted. You can close this page.</p>
        ) : (
          <>
            <p>This permanently deletes your Excel Academy account (website and app) and cannot be undone.</p>
            <ul style={{ color: "var(--muted)", margin: "0 0 20px", paddingLeft: 20, lineHeight: 1.6, listStyle: "disc" }}>
              <li>Deleted: your login, profile, photo, course access and progress, and notifications.</li>
              <li>Kept: payment records, which the law requires us to keep.</li>
            </ul>
            {!ready ? null : !user ? (
              <>
                <p><strong>First, confirm it's you.</strong> Log in with the account you use in the app.</p>
                <AuthForm initialMode="in" />
              </>
            ) : (
              <>
                <p>Signed in as <strong>{user.email}</strong>. Type <strong>DELETE</strong> to confirm.</p>
                <input
                  className="input"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="DELETE"
                  aria-label="Type DELETE to confirm"
                  style={{ width: "100%", padding: 12, borderRadius: 10, border: "1px solid #ddd", marginBottom: 12 }}
                />
                {msg && <p style={{ color: "#c0392b" }}>{msg}</p>}
                <button
                  type="button"
                  className="btn btn--primary"
                  style={{ width: "100%", background: "#c0392b", borderColor: "#c0392b" }}
                  disabled={busy || confirm.trim().toUpperCase() !== "DELETE"}
                  onClick={remove}
                >
                  {busy ? "Deleting..." : "Delete my account"}
                </button>
              </>
            )}
            <p style={{ marginTop: 20, fontSize: 14 }}>
              Can't log in? Email <a href="mailto:info@excelacademyonline.com">info@excelacademyonline.com</a> from your account's email address and we'll delete it within 7 days.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
