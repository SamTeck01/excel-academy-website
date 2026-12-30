import type { Metadata } from "next";
import { getCatalogue, programmeOf } from "@/lib/catalogue";
import { FAQS, HOME_REVIEWS } from "@/lib/content";
import { Icon, type IconName } from "@/components/Icon";
import { CtaLink } from "@/components/CtaLink";
import { Faq } from "@/components/site/Faq";
import { WordReveal } from "@/components/site/WordReveal";
import { Wave } from "@/components/site/Wave";
import { ExamCarousel } from "@/components/site/ExamCarousel";
import { PhotoCard } from "@/components/site/CourseCard";

export const metadata: Metadata = {
  title: "Excel Academy | Pass your professional exams",
  description: "Online tuition for ICAN, ACCA, CITN, CIS and more: video lectures, summary notes, past questions and timed mock exams from prize-winning tutors.",
};
export const revalidate = 300;

const WHY: [IconName, string][] = [
  ["users", "2,000+ alumni across Nigeria"],
  ["medal", "Lectures from prize-winning tutors"],
  ["notes", "Summary notes and solved past questions"],
  ["exam", "Timed mock exams modelled on the real thing"],
  ["mobile", "Learn on the website or the app, at your pace"],
  ["support", "Friendly tutor support when you get stuck"],
];

const EXAMS: [string, string][] = [
  ["ICAN", "ICAN: Chartered Accountants"],
  ["ACCA", "ACCA: Certified Accountants"],
  ["CITN", "CITN: Chartered Taxation"],
  ["CIS", "CIS: Stockbrokers"],
  ["ICSAN", "ICSAN: Chartered Governance"],
  ["CIBN", "CIBN: Chartered Bankers"],
  ["ANAN", "ANAN: National Accountants"],
  ["CIMA", "CIMA: Management Accountants"],
  ["PD", "Professional development"],
];

export default async function Page() {
  const courses = await getCatalogue();
  const ready = courses.filter((c) => c.lessonCount > 0).sort((a, b) => b.lessonCount - a.lessonCount);
  // One standout course from each of the three biggest exam bodies.
  const popular = ["ICAN", "ACCA", "CITN"].map((k) => ready.find((c) => programmeOf(c) === k)).filter(Boolean) as typeof ready;
  const exams = EXAMS.map(([code, name]) => ({ code, name, count: courses.filter((c) => programmeOf(c) === code).length }));
  const reviews = HOME_REVIEWS;

  return (
    <main className="lp">
      {/* Hero */}
      <section className="lp-hero">
        <div className="ds-container lp-hero__copy">
          <WordReveal as="h1" className="lp-hero__title" text="Pass your professional exams with expert-led courses" />
          <p className="lp-hero__sub">Online lessons, notes and mock exams for ICAN, ACCA, CIMA, CITN and more, designed to help you study well and pass with confidence.</p>
          <CtaLink href="/signup" className="pill pill--dark pill--lg">Get started</CtaLink>
        </div>
        <div className="lp-hero__media">
          <Wave className="lp-hero__wave" />
          <div className="lp-hero__photo">
            <img src="/img/hero.webp" alt="Student studying on her laptop with a headset" width={2048} height={1365} />
          </div>
        </div>
      </section>

      {/* Why */}
      <section className="lp-why">
        <div className="ds-container lp-why__grid">
          <div className="lp-why__head">
            <WordReveal className="lp-h2" text="Why learn with Excel Academy? More than just online lectures" accentFrom={5} />
            <a href="/courses" className="pill pill--soft">Explore all courses</a>
          </div>
          <ul className="lp-why__list">
            {WHY.map(([icon, text]) => (
              <li key={text} data-reveal><span className="lp-dot" aria-hidden="true" /> {text}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Popular + promo + explore, inside one soft panel */}
      <section className="lp-pop">
        <div className="ds-container lp-panel">
          <div className="lp-center">
            <WordReveal className="lp-h2" text="Our most popular courses" />
            <p>Structured preparation trusted by students across Nigeria.</p>
          </div>
          <div className="lp-cards">
            {popular.map((c) => <PhotoCard key={c.id} c={c} />)}
          </div>

          <div className="lp-promo" data-reveal>
            <h3>Not sure which course to pick? Talk to an adviser for free</h3>
            <div className="lp-promo__btns">
              <a href="https://wa.me/2348094579949?text=Hello%20Excel%20Academy%2C%20please%20help%20me%20choose%20a%20course." target="_blank" rel="noopener" className="pill pill--dark">Chat on WhatsApp</a>
              <a href="/courses" className="pill pill--line">Browse courses</a>
            </div>
          </div>

          <div className="lp-promo" data-reveal>
            <h3>Take your lessons with you on the Android app</h3>
            <div className="lp-promo__btns">
              <a href="/app" className="pill pill--dark">Get the app</a>
            </div>
          </div>

          <WordReveal className="lp-h3" text="Prepare for your exam body fast" accentFrom={5} />
          <ExamCarousel exams={exams} />
        </div>
      </section>

      {/* Reviews */}
      <section className="lp-reviews">
        <div className="ds-container">
          <div className="lp-center">
            <WordReveal className="lp-h2" text="Rated excellent by our students" />
            <p>Rated 4.9/5 by students for content quality, flexibility and tutor support.</p>
          </div>
          <div className="lp-rev" data-reveal>
            <div className="lp-rev__score">
              <div className="lp-rev__box">
                <strong>Excellent</strong>
                <span className="lp-rev__stars">{[0, 1, 2, 3, 4].map((i) => <i key={i}><Icon name="star" size={16} /></i>)}</span>
                <small>4.9 out of 5 from our students</small>
              </div>
              <span className="lp-rev__brand"><img src="/img/logo.webp" alt="" width={22} height={16} /> Excel Academy</span>
            </div>
            {reviews.map((t) => (
              <figure key={t.name} className="lp-rev__item">
                <span className="lp-rev__mini">{[0, 1, 2, 3, 4].map((i) => <i key={i}><Icon name="star" size={12} /></i>)}</span>
                <blockquote>{t.quote}</blockquote>
                <figcaption><strong>{t.name}</strong><small>{t.batch}</small></figcaption>
              </figure>
            ))}
          </div>
          <div className="lp-center" style={{ marginTop: 28 }}>
            <a href="/about#stories" className="pill pill--dark">Read more student stories</a>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="lp-faq" id="faq">
        <div className="ds-container lp-faq__grid">
          <div>
            <WordReveal className="lp-h2" text="Frequently asked questions" />
            <p>Answers to common questions about our courses, packages and how learning works.</p>
          </div>
          <Faq items={FAQS} />
        </div>
      </section>

      {/* Closing CTA */}
      <section className="lp-end">
        <Wave className="lp-end__wave" d="M-40 300 C 120 300, 200 150, 360 170 S 600 330, 760 300 S 1000 170, 1160 170 S 1380 240, 1500 160" />
        <div className="ds-container lp-center lp-end__copy">
          <WordReveal className="lp-h2" text="Start your journey" />
          <p>Study for your professional exams with flexible, expert-led online courses.</p>
          <CtaLink href="/signup" className="pill pill--light pill--lg">Get started</CtaLink>
        </div>
      </section>
    </main>
  );
}
