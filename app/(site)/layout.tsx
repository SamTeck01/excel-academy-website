import Script from "next/script";
import { Navbar } from "@/components/Shell";
import { Footer } from "@/components/site/Footer";
import { Reveal } from "@/components/site/Reveal";

/** The public website: marketing navbar and footer (Figma "Navbar" / "footer"). */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      {children}
      <Footer />
      <Reveal />
      {/* Menu, FAQ, testimonial carousel, contact-to-WhatsApp and motion. */}
      <Script src="/js/main.js" strategy="afterInteractive" />
    </>
  );
}
