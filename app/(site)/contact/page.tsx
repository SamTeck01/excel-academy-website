import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import { WordReveal } from "@/components/site/WordReveal";
import { ContactForm } from "@/components/site/ContactForm";

export const metadata: Metadata = { title: "Contact us | Excel Academy", description: "Questions about a course, a payment or which paper to start with? Talk to Excel Academy." };

export default function Page() {
  return (
    <main className="lp pg">
      <section className="lp-hero pg-hero pg-hero--short">
        <div className="ds-container lp-hero__copy">
          <WordReveal as="h1" className="lp-hero__title pg-hero__title" text="Talk to us" />
          <p className="lp-hero__sub">Questions about a course, a payment or which paper to start with? Walk in, call, or send us a message.</p>
        </div>
      </section>
      <section className="pg-sec pg-sec--top0">
        <div className="ds-container pg-contact">
          <div className="pg-contact__info">
            <div className="pg-card"><Icon name="location" size={20} /><div><span>Office address</span><strong>University of Lagos, Akoka, Lagos</strong></div></div>
            <div className="pg-card"><Icon name="phone" size={20} /><div><span>Phone</span><a href="tel:+2348094579949"><strong>+234 809 457 9949</strong></a></div></div>
            <div className="pg-card"><Icon name="mail" size={20} /><div><span>Email</span><a href="mailto:info@excelacademyonline.com"><strong>info@excelacademyonline.com</strong></a></div></div>
            <a className="pg-wa" href="https://wa.me/2348094579949" target="_blank" rel="noopener">
              <span><small>Fastest reply</small>Chat with us on WhatsApp</span><Icon name="arrow" size={20} />
            </a>
          </div>
          <ContactForm />
        </div>
      </section>
    </main>
  );
}
