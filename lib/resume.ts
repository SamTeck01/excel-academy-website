/**
 * Where the student stopped in each video. Kept in this browser, and the last
 * video of each course is also kept with their account, so the app and other
 * computers carry on from it (the app does the same: pages/video/resume.dart).
 */
import { api } from "./client";

const KEEP = 200;
const key = (uid: string) => `ea-watch-${uid}`;
type Saved = { at: Record<string, number>; last: Record<string, { id: string; when: string }> };

function read(uid: string): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(key(uid)) || "{}");
    return { at: s.at || {}, last: s.last || {} };
  } catch {
    return { at: {}, last: {} };
  }
}
function write(uid: string, s: Saved) {
  try {
    localStorage.setItem(key(uid), JSON.stringify(s));
  } catch {
    /* no storage: the account still has it */
  }
}

/** Seconds into a video, or 0. */
export const placeIn = (uid: string, moduleId: string) => read(uid).at[moduleId] || 0;

/** The start and the end of a video are not worth coming back to. */
export function keepPlace(uid: string, courseId: string, moduleId: string, at: number, length: number) {
  const s = read(uid);
  delete s.at[moduleId];
  if (at >= 5 && length - at > 15) s.at[moduleId] = Math.floor(at);
  const ids = Object.keys(s.at);
  for (const id of ids.slice(0, Math.max(0, ids.length - KEEP))) delete s.at[id];
  if (at >= 5) s.last[courseId] = { id: moduleId, when: new Date().toISOString() };
  write(uid, s);
}

const sent: Record<string, number> = {};
/** Tells the account, at most once a minute unless the student is leaving. */
export function sendPlace(courseId: string, moduleId: string, at: number, leaving = false) {
  if (at < 5 || (!leaving && Date.now() - (sent[courseId] || 0) < 60000)) return;
  sent[courseId] = Date.now();
  api("/students/positions", { method: "PUT", keepalive: true, body: JSON.stringify({ courseId, moduleId, positionMs: Math.round(at * 1000) }) }).catch(() => {});
}

/** The video to carry on with: from here, or a newer place on another device. */
export async function lastWatched(uid: string, courseId: string): Promise<string | null> {
  const here = read(uid).last[courseId];
  const slow = new Promise<null>((r) => setTimeout(() => r(null), 4000));
  const there = await Promise.race([
    api<{ data: { moduleId: string; positionMs: number; at: string } | null }>(`/students/positions?courseId=${encodeURIComponent(courseId)}`).then((r) => r.data, () => null),
    slow,
  ]);
  if (!there || (here && Date.parse(there.at) <= Date.parse(here.when) + 60000)) return here?.id || null;
  const s = read(uid);
  s.at[there.moduleId] = Math.floor((there.positionMs || 0) / 1000);
  write(uid, s);
  return there.moduleId;
}

export const clock = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = Math.floor(s) % 60;
  return `${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(x).padStart(2, "0")}`;
};
