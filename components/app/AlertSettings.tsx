"use client";
import { useState } from "react";
import { api } from "@/lib/client";
import { useApi } from "@/lib/useApi";

const KINDS = [["tutor", "Tutor replies"], ["groups", "Study groups"], ["challenges", "Challenges"], ["news", "New courses and offers"]] as const;

/** What may alert the student's phone; the app has the same switches. */
export function AlertSettings() {
  const saved = useApi<Record<string, boolean>>("/notifications/settings", (b) => b.data || {});
  const [now, setNow] = useState<Record<string, boolean>>({}), [error, setError] = useState("");
  const set = async (k: string, v: boolean) => {
    setNow((n) => ({ ...n, [k]: v }));
    setError("");
    try {
      await api("/notifications/settings", { method: "PUT", body: JSON.stringify({ [k]: v }) });
    } catch (e) {
      setNow((n) => ({ ...n, [k]: !v }));
      setError((e as Error).message);
    }
  };
  if (!saved.data) return null;
  return (
    <details className="rf-card al">
      <summary>Phone alerts</summary>
      <p className="rf-note">Choose what the app can alert you about. Everything still shows on this page. Payment and account alerts are always on.</p>
      {KINDS.map(([k, l]) => <label key={k}><span>{l}</span><input type="checkbox" role="switch" checked={now[k] ?? saved.data![k] !== false} onChange={(e) => set(k, e.target.checked)} /></label>)}
      {error && <p className="rf-error" role="alert">{error}</p>}
    </details>
  );
}
