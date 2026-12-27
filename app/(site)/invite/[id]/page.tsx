import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WordReveal } from "@/components/site/WordReveal";
import { CopyInvite } from "@/components/site/CopyInvite";

export const metadata: Metadata = {
  title: "You are invited | Excel Academy",
  description: "A friend invited you to prepare for your professional exams with Excel Academy.",
  robots: { index: false },
};

/** Where a student's invite link lands. Signing up from here tells the server who invited them. */
export default function Page({ params }: { params: { id: string } }) {
  if (!/^[A-Za-z0-9_-]{6,128}$/.test(params.id)) notFound();
  return (
    <main className="lp pg">
      <section className="lp-hero pg-hero">
        <div className="ds-container lp-hero__copy">
          <WordReveal as="h1" className="lp-hero__title pg-hero__title" text="A friend invited you to Excel Academy" />
          <p className="lp-hero__sub">Learn from video lessons, practise with mock exams and get help from a tutor. Create your account to start.</p>
          <div className="pg-invite">
            <a className="ds-btn ds-btn--primary ds-btn--lg" href={`https://dashboard.excelacademyonline.com/signup?invite=${params.id}`}>Create your account</a>
            <Link className="ds-btn ds-btn--secondary ds-btn--lg" href="/courses">See the courses</Link>
          </div>
          <CopyInvite id={params.id} />
        </div>
      </section>
    </main>
  );
}
