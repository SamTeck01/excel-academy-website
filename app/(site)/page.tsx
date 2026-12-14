import type { Metadata } from "next";
import { getCatalogue, programmeOf, type Course } from "@/lib/catalogue";
import { FAQS, STATS, TESTIMONIALS } from "@/lib/content";
import { Icon } from "@/components/Icon";
import { CtaLink } from "@/components/CtaLink";
import { PopularCourses } from "@/components/site/PopularCourses";
import { Faq } from "@/components/site/Faq";

export const metadata: Metadata = {
  title: "Excel Academy | Pass your professional exams",
  description: "Online tuition for ICAN, ACCA, CITN, CIS and more: video lectures, summary notes, past questions and timed mock exams from prize-winning tutors.",
};
export const revalidate = 300;

const EXAMS: [string, string, string][] = [
  ["ICAN", "Chartered Accountants", "#f7883a"],
  ["ACCA", "Certified Accountants", "#7b3fa0"],
  ["CITN", "Taxation", "#2fa36b"],
  ["CIS", "Stockbrokers", "#3f7fe0"],
  ["CIBN", "Bankers", "#d9574a"],
  ["ANAN", "National Accountants", "#b8901a"],
  ["CIMA", "Management Accountants", "#2a9ca3"],
  ["PD", "Professional development", "#4a423b"],
];

const STEPS: [string, string][] = [
  ["Pick your paper", "Choose your exam body and level. Every course follows the current syllabus."],
  ["Learn at your pace", "Watch short video lectures and download summary notes on your phone, tablet or laptop."],
  ["Practise until you're ready", "Work through past questions, quizzes and timed mock exams with worked answers."],
];

export default async function Page() {
  const courses = await getCatalogue();
  const ready = courses.filter((c) => c.lessonCount > 0);
  const groups = ["ICAN", "ACCA", "CITN", "CIS"]
    .map((k) => [k, ready.filter((c) => programmeOf(c) === k)] as [string, Course[]])
    .filter(([, cs]) => cs.length);

  return (
    <main className="home">
      <section className="hero2">
        <div className="ds-container hero2__grid">
          <div className="hero2__copy">
            <span className="ds-overline"><Icon name="medal" size={16} /> Taught by prize-winning tutors</span>
            <h1 className="ds-display">Pass your professional exams <span className="ds-accent">with confidence.</span></h1>
            <p className="ds-lead">Video lectures, summary notes, past questions and timed mock exams for ICAN, ACCA, CITN and more. Learn on your phone, at your own pace.</p>
            <div className="hero2__ctas">
              <CtaLink href="/courses" className="ds-btn ds-btn--primary ds-btn--lg">Browse courses</CtaLink>
              <a href="#how" className="ds-btn ds-btn--secondary ds-btn--lg">How it works</a>
            </div>
            <div className="hero2__trust">
              <div className="hero2__faces" aria-hidden="true">
                {["s1", "s3", "s4", "s5"].map((s) => <img key={s} src={`/img/testimonials/${s}.jpg`} alt="" width={40} height={40} />)}
              </div>
              <div>
                <div className="hero2__stars" aria-label="Rated 4.9 out of 5">
                  {[0, 1, 2, 3, 4].map((i) => <Icon key={i} name="star" size={15} />)} <b>4.9</b>
                </div>
                <span className="ds-muted">Loved by 2,000+ alumni</span>
              </div>
            </div>
          </div>

          <div className="hero2__art">
            <div className="hero2__photo">
              <img src="/img/hero.webp" alt="Student studying on her laptop with a headset" width={2048} height={1365} />
            </div>
            {([["ICAN", "#f7883a", "t1"], ["ACCA", "#1c1814", "t2"], ["CITN", "#2fa36b", "t3"], ["CIMA", "#7b3fa0", "t4"]] as const).map(([k, c, cls]) => (
              <span key={k} className={`hero2__tag hero2__tag--${cls}`} style={{ background: c }}>{k}</span>
            ))}
            <div className="hero2__float hero2__float--dark">
              <div><strong className="tabular">2,000+</strong><span>Students graduated</span></div>
              <span className="hero2__arrow"><Icon name="arrow" size={18} /></span>
            </div>
            <div className="hero2__float hero2__float--light">
              <span className="hero2__ic"><Icon name="exam" size={20} /></span>
              <div><strong>Mock exam marked</strong><span>Score 74% · Pass</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="picker">
        <div className="ds-container">
          <p className="picker__q">Which exam are you preparing for?</p>
          <div className="picker__row">
            {EXAMS.map(([code, name, color]) => (
              <a key={code} href={`/courses/${code.toLowerCase()}`} className="picker__chip" data-reveal>
                <b style={{ background: color }}>{code}</b>
                <span><strong>{code === "PD" ? "Prof. development" : code}</strong><small>{name}</small></span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="ds-container">
        <dl className="statband" data-reveal>
          {STATS.map(([n, l]) => (
            <div key={l}><dt className="tabular">{n}</dt><dd>{l}</dd></div>
          ))}
        </dl>
      </section>

      {groups.length > 0 && (
        <section className="ds-section">
          <div className="ds-container">
            <div className="ds-head">
              <div>
                <span className="ds-overline">Courses</span>
                <h2 className="ds-h2">Popular right now</h2>
              </div>
              <a href="/courses" className="ds-btn ds-btn--secondary">View all {courses.length} courses <Icon name="arrow" size={16} className="ds-nudge" /></a>
            </div>
            <PopularCourses groups={groups} />
          </div>
        </section>
      )}

      <section className="ds-section ds-section--white" id="how">
        <div className="ds-container">
          <div className="ds-head ds-head--center">
            <div>
              <span className="ds-overline">How it works</span>
              <h2 className="ds-h2">From first lecture to exam day</h2>
            </div>
          </div>
          <ol className="steps">
            {STEPS.map(([t, d], i) => (
              <li key={t} data-reveal>
                <span className="steps__n">{i + 1}</span>
                <h3 className="ds-h4">{t}</h3>
                <p>{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="ds-section">
        <div className="ds-container feat">
          <div className="feat__row" data-reveal>
            <div className="feat__media feat__media--tint">
              <img src="/img/library-illustration.webp" alt="" loading="lazy" />
            </div>
            <div className="feat__copy">
              <span className="ds-overline">Learn</span>
              <h2 className="ds-h2">A full library, organised by paper</h2>
              <p className="ds-lead">Every topic comes with a video lecture, summary notes and practice questions, so you always know what to study next.</p>
              <ul className="ticks">
                <li><Icon name="tick" size={18} /> On-demand video lectures you can replay</li>
                <li><Icon name="tick" size={18} /> Summary notes and past questions for every topic</li>
                <li><Icon name="tick" size={18} /> Learn on the website or the Excel Academy app</li>
              </ul>
            </div>
          </div>
          <div className="feat__row feat__row--rev" data-reveal>
            <div className="feat__media">
              <img src="/img/ican-photo.webp" alt="Student taking notes at a desk" loading="lazy" />
              <div className="feat__mock" aria-hidden="true">
                <div className="feat__mock-top"><span>Mock exam · Q 12 of 40</span><span className="tabular"><Icon name="timer" size={16} /> 01:24:10</span></div>
                <p>Which of these is a non-current asset?</p>
                {["Trade receivables", "Plant and machinery", "Inventory"].map((o, i) => (
                  <div key={o} className={`feat__opt${i === 1 ? " is-on" : ""}`}>{o}{i === 1 && <Icon name="tick" size={18} />}</div>
                ))}
              </div>
            </div>
            <div className="feat__copy">
              <span className="ds-overline">Practise</span>
              <h2 className="ds-h2">Mock exams that feel like the real thing</h2>
              <p className="ds-lead">Sit timed papers modelled on real exams, get marked instantly, and see where you lost marks before it counts.</p>
              <ul className="ticks">
                <li><Icon name="tick" size={18} /> Timed mocks with instant marking</li>
                <li><Icon name="tick" size={18} /> Worked answers and explanations</li>
                <li><Icon name="tick" size={18} /> Mock marking and tutor support when you&apos;re stuck</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="ds-section ds-section--dark">
        <div className="ds-container">
          <div className="ds-head">
            <div>
              <span className="ds-overline" style={{ color: "var(--primary)" }}>Results</span>
              <h2 className="ds-h2">Our students pass. In their own words.</h2>
            </div>
          </div>
          <div className="wall">
            {TESTIMONIALS.map((t) => (
              <figure key={t.name} className="quote" data-reveal>
                <Icon name="quote" size={28} className="quote__mark" />
                <blockquote>{t.quote}</blockquote>
                <figcaption>
                  {t.photo ? <img src={t.photo} alt="" width={44} height={44} loading="lazy" /> : <span className="quote__initials">{t.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>}
                  <span><strong>{t.name}</strong><small>{t.batch}</small></span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="ds-section" id="faq">
        <div className="ds-container faqwrap">
          <div>
            <span className="ds-overline">FAQ</span>
            <h2 className="ds-h2">Questions, answered</h2>
            <p className="ds-lead" style={{ marginTop: 12 }}>Can&apos;t find what you need? <a href="/contact" className="ds-accent">Talk to us</a>.</p>
          </div>
          <Faq items={FAQS} />
        </div>
      </section>

      <section className="ds-container" style={{ paddingBottom: 96 }}>
        <div className="ctaband" data-reveal>
          <div>
            <h2 className="ds-h2">Your next exam starts here.</h2>
            <p className="ds-lead">Create a free account and start with any course today.</p>
          </div>
          <div className="ctaband__btns">
            <CtaLink href="/signup" className="ds-btn ds-btn--dark ds-btn--lg">Create free account</CtaLink>
            <a href="https://wa.me/2348094579949" target="_blank" rel="noopener" className="ds-btn ds-btn--secondary ds-btn--lg"><Icon name="whatsapp" size={18} /> Ask an adviser</a>
          </div>
        </div>
      </section>
    </main>
  );
}
