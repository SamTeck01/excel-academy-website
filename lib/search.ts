import { type Course, programme, programmeOf } from "./catalogue";

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();
const SMALL = new Set(["and", "of", "the", "in", "for", "to", "a"]);

/** Whether two words are the same but for a slip of the finger. */
function near(a: string, b: string) {
  const most = a.length >= 8 ? 2 : a.length >= 4 ? 1 : 0;
  if (!most || Math.abs(a.length - b.length) > most) return a === b;
  let prev2: number[] = [], prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + same);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], prev2[j - 2] + 1);
    }
    prev2 = prev;
    prev = row;
  }
  return prev[b.length] <= most;
}

/**
 * Courses matching what was typed, best first. Words may come in any order.
 * Each looser way of matching is tried only when the stricter ones find
 * nothing: the course's name, its initials ("sfm"), the exam's full name, then
 * the same with small spelling mistakes (`close` is true for those).
 */
export function searchCourses<T extends Course>(all: T[], query: string): { found: T[]; close: boolean } {
  const words = plain(query).split(" ").filter((w) => w && !SMALL.has(w));
  if (!words.length) return { found: [], close: false };
  const whole = words.join(" ");
  const cards = all.map((c) => {
    const title = plain(c.title), code = programmeOf(c);
    const own = `${title} ${plain(c.level || "")} ${code.toLowerCase()}`;
    const names = title.split(" ").filter((w) => !SMALL.has(w));
    return { c, title, own, initials: names.map((w) => w[0]).join(""), full: `${own} ${plain(programme(code)?.name || "")}` };
  });
  const rank = (x: (typeof cards)[number]) => (x.title.startsWith(whole) ? 0 : x.title.includes(whole) ? 1 : 2) + (x.c.lessonCount > 0 ? 0 : 10);
  const sorted = (list: typeof cards) => list.sort((a, b) => rank(a) - rank(b) || a.c.title.localeCompare(b.c.title)).map((x) => x.c);

  const ways: ((x: (typeof cards)[number]) => boolean)[] = [
    (x) => words.every((w) => x.own.includes(w)),
    (x) => words.every((w) => x.own.includes(w) || (w.length >= 2 && x.initials.startsWith(w)) || (w.length >= 3 && x.initials.includes(w))),
    (x) => words.every((w) => x.full.includes(w)),
  ];
  for (const way of ways) {
    const hit = cards.filter(way);
    if (hit.length) return { found: sorted(hit), close: false };
  }
  const loose = (text: string, w: string) => text.includes(w) || text.split(" ").some((t) => near(w, t) || (t.length > w.length && w.length >= 5 && near(w, t.slice(0, w.length))));
  const own = cards.filter((x) => words.every((w) => loose(x.own, w)));
  return { found: sorted(own.length ? own : cards.filter((x) => words.every((w) => loose(x.full, w)))), close: true };
}
