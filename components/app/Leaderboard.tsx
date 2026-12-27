"use client";
import { useState } from "react";
import { fileUrl, useStore } from "@/lib/client";
import { useApi } from "@/lib/useApi";
import { ErrorBox, Skeleton } from "@/components/app/ui";
import { Icon } from "@/components/Icon";

type Entry = { rank: number; uid: string; name: string; photo?: string | null; points: number };
const PERIODS = [["daily", "Today"], ["weekly", "This week"], ["monthly", "This month"], ["allTime", "All time"]] as const;
const n = (v: number) => v.toLocaleString("en-NG");
const pts = (v: number) => `${n(v)} point${v === 1 ? "" : "s"}`;
const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

function Face({ e }: { e?: Entry }) {
  const [bad, setBad] = useState(false);
  return (
    <span className="lb-face" aria-hidden="true">
      {!e ? <Icon name="user" size={22} /> : e.photo && !bad ? <img src={fileUrl(e.photo)} alt="" onError={() => setBad(true)} /> : initials(e.name) || <Icon name="user" size={22} />}
    </span>
  );
}

/** How the student stands against the next person: the words, and how full the bar is. */
function standing(me: Entry, all: Entry[]): [string, number] {
  if (me.rank <= 1) {
    const next = all.find((e) => e.uid !== me.uid);
    if (!next) return ["First place. No one else has played yet", 1];
    const gap = me.points - next.points;
    return [gap <= 0 ? `Level with ${next.name}` : `${pts(gap)} ahead of ${next.name}`, 1];
  }
  const ahead = all.find((e) => e.rank === me.rank - 1), to = ahead || all[all.length - 1];
  const gap = to.points - me.points, full = to.points <= 0 ? 1 : Math.min(1, me.points / to.points);
  if (!ahead) return [`${pts(Math.max(gap, 0) + 1)} to reach the top ${all.length}`, full];
  return [gap <= 0 ? `Level with ${ahead.name}` : `${pts(gap)} behind ${ahead.name}`, full];
}

function Mine({ me, all }: { me: Entry; all: Entry[] }) {
  const [words, full] = standing(me, all);
  return (
    <li className="lb-mine">
      <b>{me.rank}</b><Face e={me} />
      <span className="lb-name"><strong>You</strong><small>{words}</small><i aria-hidden="true"><i style={{ width: `${full * 100}%` }} /></i></span>
      <em>{n(me.points)}</em>
    </li>
  );
}

/** Points from challenges by period, the same board as the app. */
export function Leaderboard() {
  const { user } = useStore();
  const [period, setPeriod] = useState<string>("weekly");
  const board = useApi<{ of: string; entries: Entry[]; me: Entry | null }>(`/quiz/leaderboard?period=${period}`, (b) => ({ of: b.data?.period || "", entries: b.data?.entries || [], me: b.data?.me || null }));
  const all = board.data?.entries || [], me = board.data?.me;
  const near = !!me && me.rank > 3 && me.rank <= 10 && all.some((e) => e.uid === me.uid);
  return (
    <section className="lb" aria-label="Leaderboard">
      <div className="lb-top">
        <h2>Leaderboard</h2>
        <div className="lb-periods" role="group" aria-label="Period">
          {PERIODS.map(([k, l]) => <button key={k} type="button" aria-pressed={period === k} onClick={() => setPeriod(k)}>{l}</button>)}
        </div>
        {!board.loading && all.length > 0 && (
          <ol className="lb-podium" key={board.data?.of}>
            <li className="lb-confetti" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <i key={i} />)}</li>
            {[1, 0, 2].map((i) => {
              const e = all[i], name = !e ? "Open spot" : e.uid === user?.uid ? "You" : e.name;
              return (
                <li key={i} className={`lb-step lb-step--${i + 1}${e ? "" : " is-open"}`} aria-label={e ? `Place ${i + 1}, ${name}, ${pts(e.points)}` : `Place ${i + 1} is open`}>
                  {i === 0 && <Icon name="crown" size={32} />}
                  <Face e={e} />
                  <strong>{name}</strong>
                  <small>{e ? `${n(e.points)} pts` : "\u00a0"}</small>
                  <b>{i + 1}</b>
                </li>
              );
            })}
          </ol>
        )}
      </div>
      {board.error ? <ErrorBox message={board.error} onRetry={board.reload} /> : board.loading ? <Skeleton h={60} n={5} className="lb-sk" /> : !all.length ? (
        <p className="lb-none"><strong>No one has played yet</strong>Play a game and take first place.</p>
      ) : (
        <ol className="lb-rows">
          {!me ? <li className="lb-mine"><span className="lb-name">You are not on this board yet. Play one game to join it.</span></li> : !near && <Mine me={me} all={all} />}
          {all.slice(3).map((e) => (near && e.uid === me?.uid ? <Mine key={e.uid} me={me} all={all} /> : (
            <li key={e.uid} className={e.uid === user?.uid ? "is-me" : undefined}><b>{e.rank}</b><Face e={e} /><span className="lb-name"><strong>{e.uid === user?.uid ? "You" : e.name}</strong></span><em>{n(e.points)}</em></li>
          )))}
        </ol>
      )}
    </section>
  );
}
