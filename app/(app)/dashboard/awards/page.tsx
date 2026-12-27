"use client";
import { type Awards, shortDay } from "@/lib/awards";
import { paperOf } from "@/lib/exam";
import { useApi } from "@/lib/useApi";
import { ErrorBox, PageHead, Skeleton } from "@/components/app/ui";
import { Icon } from "@/components/Icon";

/** Certificates for finished courses, and challenges won. */
export default function AwardsPage() {
  const a = useApi<Awards>("/students/achievements", (b) => b.data);
  return (
    <>
      <PageHead title="Achievements" />
      {a.error ? <ErrorBox message={a.error} onRetry={a.reload} /> : !a.data ? <Skeleton h={150} n={3} /> : (
        <>
          <h2 className="gm-h2">Certificates</h2>
          {!a.data.courses.length ? <div className="rf-card"><p className="aw-none"><strong>None yet</strong>Watch every video in a course and your certificate shows here.</p></div> : (
            <div className="aw-grid">
              {a.data.courses.map((c) => (
                <a key={c.courseId} href={`/dashboard/awards/${c.courseId}`} className="aw-card">
                  <Icon name="certificate" size={34} />
                  <strong>{paperOf(c.title)}</strong>
                  <small>{[c.program, c.finishedAt && `Finished ${shortDay(c.finishedAt)}`].filter(Boolean).join(". ")}</small>
                  <span className="pill-btn pill-btn--solid">See my certificate</span>
                </a>
              ))}
            </div>
          )}
          <h2 className="gm-h2">Challenges won</h2>
          <div className="rf-card">
            {!a.data.challenges.length ? <p className="aw-none"><strong>None yet</strong>Win a challenge and it shows here.</p> : (
              <ul className="aw-wins">{a.data.challenges.map((w, i) => <li key={i}><Icon name="award" size={22} /><span><strong>{w.program} challenge</strong><small>{shortDay(w.at)}, you {w.points}, them {w.opponentPoints}</small></span><em>Won</em></li>)}</ul>
            )}
            <a className="pill-btn pill-btn--solid" href="/dashboard/challenges">Play a challenge</a>
          </div>
        </>
      )}
    </>
  );
}
