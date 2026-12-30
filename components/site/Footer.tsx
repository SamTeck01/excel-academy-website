import { Icon, type IconName } from "@/components/Icon";
import { MENU_BODIES, TUTOR_URL } from "@/lib/site";

const SOCIAL: [IconName, string, string][] = [
  ["facebook", "Facebook", "https://m.facebook.com/excelacademy2021/"],
  ["instagram", "Instagram", "https://instagram.com/excelacademy_online"],
  ["linkedin", "LinkedIn", "https://www.linkedin.com/company/excel-academy2021"],
  ["x", "X", "https://x.com/excelacademy001"],
  ["tiktok", "TikTok", "https://www.tiktok.com/@excelacademy0"],
  ["youtube", "YouTube", "https://youtube.com/channel/UCj_yCLA8qK9Ye_EG31xARcw"],
];

/** Site footer: brand, WhatsApp updates, link columns, legal. */
export function Footer() {
  return (
    <footer className="ft">
      <div className="ds-container">
        <div className="ft__top">
          <div className="ft__brand">
            <a href="/" className="nv__logo">
              <img src="/img/logo.webp" alt="" width={44} height={32} />
              Excel Academy
            </a>
            <p>Online tuition for Nigeria&apos;s professional exams. Video lectures, notes, past questions and mock exams from prize-winning tutors.</p>
            <a href="https://whatsapp.com/channel/0029Vb1CuHRAe5VhLTuuco1Y" target="_blank" rel="noopener" className="ds-btn ds-btn--on-dark" style={{ justifySelf: "start" }}>
              <Icon name="whatsapp" size={18} /> Get updates on WhatsApp
            </a>
          </div>
          <div className="ft__col">
            <h4>Courses</h4>
            <ul>
              {MENU_BODIES.slice(0, 9).map(([code]) => (
                <li key={code}><a href={`/courses/${code.toLowerCase()}`}>{code} courses</a></li>
              ))}
              <li><a href="/courses">All courses</a></li>
            </ul>
          </div>
          <div className="ft__col">
            <h4>Company</h4>
            <ul>
              <li><a href="/about">About us</a></li>
              <li><a href="/blog">Blog</a></li>
              <li><a href={TUTOR_URL} target="_blank" rel="noopener">Teach with us</a></li>
              <li><a href="/courses/pd">Professional development</a></li>
            </ul>
          </div>
          <div className="ft__col">
            <h4>Support</h4>
            <ul>
              <li><a href="/contact">Contact us</a></li>
              <li><a href="/app">Get the Android app</a></li>
              <li><a href="/#faq">FAQ</a></li>
              <li><a href="tel:+2348094579949">+234 809 457 9949</a></li>
              <li><a href="mailto:info@excelacademyonline.com">info@excelacademyonline.com</a></li>
              <li><a href="/delete-account">Delete my account</a></li>
            </ul>
          </div>
        </div>
        <div className="ft__bottom">
          <span>© {new Date().getFullYear()} Excel Academy. All rights reserved.</span>
          <div className="ft__legal">
            <a href="/terms">Terms</a>
            <a href="/privacy-policy">Privacy</a>
          </div>
          <div className="ft__social">
            {SOCIAL.map(([icon, label, href]) => (
              <a key={label} href={href} target="_blank" rel="noopener" aria-label={label}><Icon name={icon} size={18} /></a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
