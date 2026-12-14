import { siteHome } from "@/lib/site";

/** Account pages (log in, sign up, delete account): no marketing navbar or footer, just the logo and a way back. */
export default function FocusLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="focus">
      <header className="focus__bar">
        <a href={siteHome} className="nv__logo" aria-label="Excel Academy home">
          <img src="/img/logo.webp" alt="" width={44} height={32} />
          Excel Academy
        </a>
        <a href={siteHome} className="focus__back">Back to website</a>
      </header>
      {children}
      <footer className="focus__foot">
        © {new Date().getFullYear()} Excel Academy · <a href="/privacy-policy">Privacy</a> · <a href="/terms">Terms</a>
      </footer>
    </div>
  );
}
