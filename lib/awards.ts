export type Award = { courseId: string; title: string; program: string; category: string; finishedAt: string | null; certificateNo: string };
export type Win = { program: string; points: number; opponentPoints: number; at: string };
export type Awards = { courses: Award[]; challenges: Win[] };
export const shortDay = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
