/** The exam a student is counting down to, kept with their account (the app shows the same one). */
export type Exam = { program: string; courseId?: string; name?: string; date: string };
export const examTitle = (e: Pick<Exam, "program" | "name">) => (e.name ? `${e.program} ${e.name}`.trim() : e.program);
/** Whole calendar days: tomorrow is 1, today 0, past is below 0. */
export const daysTo = (date: string) => {
  const [y, m, d] = date.slice(0, 10).split("-").map(Number), n = new Date();
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5);
};
export const dayText = (date: string) => new Date(`${date.slice(0, 10)}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
/** "ICAN Prof - Financial Reporting (Premium)" -> "Financial Reporting" */
export const paperOf = (title: string) => {
  const t = title.replace(/^[A-Z]{2,6}\b[^-–:]*\s[-–:]\s*/, "").replace(/\s*\((premium|full package)\)\s*$/i, "").trim();
  return t || title;
};
