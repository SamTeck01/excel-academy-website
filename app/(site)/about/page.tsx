import type { Metadata } from "next";
import { WordReveal } from "@/components/site/WordReveal";
import { Wave } from "@/components/site/Wave";
import { STATS, TESTIMONIALS } from "@/lib/content";

export const metadata: Metadata = { title: "About us | Excel Academy", description: "Excel Academy is the leading online tuition provider for ICAN, ACCA, CIMA, CITN and other Accounting & Finance professional programmes." };

const VALUES: [string, string][] = [
  ["Our motto", "Achieving success."],
  ["Our mission", "To inspire students to achieve and go beyond their potential by offering high-quality lectures and guidance."],
  ["Our vision", "To become the most resourceful and No. 1 tuition provider for Accounting and Finance professional programmes."],
];

export default function Page() {
  return (
    <main className="lp pg">
      <section className="lp-hero pg-hero">
        <div className="ds-container lp-hero__copy">
          <span className="pg-eyebrow">About us</span>
          <WordReveal as="h1" className="lp-hero__title pg-hero__title" text="Helping professionals dream, learn and become more" accentFrom={3} />
          <p className="lp-hero__sub">Excel Academy delivers premium lectures for ICAN, ACCA, CIMA, CITN and other Accounting and Finance programmes at a low cost, taught by prize-winning tutors with a proven track record.</p>
        </div>
        <div className="lp-hero__media">
          <Wave className="lp-hero__wave" />
          <div className="lp-hero__photo"><img src="/img/about-hero.webp" alt="A student working at a laptop" width={800} height={600} /></div>
        </div>
      </section>

      <section className="lp-pop">
        <div className="ds-container">
          <WordReveal className="lp-h2" text="Our track record at a glance" accentFrom={3} />
          <dl className="pg-stats" data-reveal>
            {STATS.map(([v, l]) => (<div key={l}><dt>{v}</dt><dd>{l}</dd></div>))}
          </dl>
        </div>
      </section>

      <section className="pg-sec">
        <div className="ds-container">
          <WordReveal className="lp-h2" text="What we stand for" />
          <div className="pg-values">
            {VALUES.map(([t, d]) => (<div key={t} className="pg-value" data-reveal><span>{t}</span><p>{d}</p></div>))}
          </div>
        </div>
      </section>

      <section className="pg-sec pg-sec--tight">
        <div className="ds-container pg-quote" data-reveal>
          <img src="/img/about-portrait.webp" alt="A member of the Excel Academy team" width={381} height={381} />
          <figure>
            <blockquote>“Every day at Excel Academy is a blessing with the active learners and talented staff members around.”</blockquote>
            <figcaption>The Excel Academy team</figcaption>
          </figure>
        </div>
      </section>

      <section className="pg-sec" id="stories">
        <div className="ds-container">
          <WordReveal className="lp-h2" text="Student stories" />
          <div className="pg-stories">
            {TESTIMONIALS.map((t) => (
              <figure key={t.name} className="pg-value" data-reveal>
                <blockquote>{t.quote}</blockquote>
                <figcaption><strong>{t.name}</strong><small>{t.batch}</small></figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="pg-sec">
        <div className="ds-container">
          <div className="lp-promo" data-reveal>
            <h3>Ready to start preparing for your next exam?</h3>
            <div className="lp-promo__btns">
              <a href="/courses" className="pill pill--dark">Browse courses</a>
              <a href="/contact" className="pill pill--line">Contact us</a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
