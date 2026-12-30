import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import { WordReveal } from "@/components/site/WordReveal";
import { Wave } from "@/components/site/Wave";
import { ANDROID_APP } from "@/lib/site";

export const metadata: Metadata = {
  title: "Get the Android app | Excel Academy",
  description: "Download the Excel Academy app for Android: video lessons, course materials, mock exams and chat with your tutors.",
  alternates: { canonical: "/app" },
};

export default function Page() {
  return (
    <main className="lp pg">
      <section className="lp-hero pg-hero">
        <div className="ds-container lp-hero__copy">
          <WordReveal as="h1" className="lp-hero__title pg-hero__title" text="Get the Excel Academy app for Android" accentFrom={4} />
          <p className="lp-hero__sub">Watch your lessons, save them for offline, take mock exams and chat with your tutors. Log in with the same account you use on the website.</p>
          <div className="pg-app__get">
            <a href={ANDROID_APP.file} download className="pill pill--dark pill--lg"><Icon name="download" size={18} /> Download for Android</a>
            <small>{ANDROID_APP.size}. Works on Android 7 and newer.</small>
          </div>
        </div>
        <div className="lp-hero__media">
          <Wave className="lp-hero__wave" />
          <div className="pg-app__phone"><img src="/img/app-welcome.webp" alt="The app's welcome screen" width={780} height={1688} /></div>
        </div>
      </section>

      <section className="lp-pop">
        <div className="ds-container lp-panel">
          <WordReveal className="lp-h2" text="How to install it" />
          <ol className="pg-steps">
            <li><strong>1. Download the app</strong><p>Tap Download for Android. If your phone says the file might be harmful, tap Download anyway. You will see this because the app is not on Google Play yet.</p></li>
            <li><strong>2. Open the file</strong><p>Tap the finished download, or find it in your Downloads folder.</p></li>
            <li><strong>3. Allow and install</strong><p>If your phone asks, tap Settings and allow apps from your browser. Go back and tap Install. You can turn that setting off again afterwards.</p></li>
          </ol>
        </div>
      </section>

      <section className="pg-sec">
        <div className="ds-container">
          <WordReveal className="lp-h2" text="If something goes wrong" />
          <ul className="pg-steps">
            <li><strong>Nothing downloads</strong><p>You may have opened this page inside WhatsApp or Instagram. Open it in Chrome instead.</p></li>
            <li><strong>App not installed</strong><p>Some older phones need a different file. <a href={ANDROID_APP.older} download>Download the version for older phones</a>.</p></li>
            <li><strong>Using an iPhone?</strong><p>The iPhone app is not ready yet. Log in on this website in Safari to watch your lessons.</p></li>
          </ul>
          <p style={{ marginTop: 28 }}>Still stuck? <a href="https://wa.me/2348094579949?text=Hello%20Excel%20Academy%2C%20I%20need%20help%20installing%20the%20app." target="_blank" rel="noopener">Message us on WhatsApp</a>. Only download the app from excelacademyonline.com.</p>
        </div>
      </section>
    </main>
  );
}
