import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PROGRAMMES, fetchProgrammes, getCatalogue, programme, programmeOf } from "@/lib/catalogue";
import { ExamBody } from "@/components/site/ExamBody";
import { Icon } from "@/components/Icon";

export const revalidate = 300;
export const generateStaticParams = () => PROGRAMMES.map((p) => ({ code: p.code.toLowerCase() }));

export async function generateMetadata({ params }: { params: { code: string } }): Promise<Metadata> {
  await fetchProgrammes({ next: { revalidate: 300 } } as RequestInit);
  const p = programme(params.code);
  return p ? { title: `${p.code === "PD" ? "Professional Development" : p.code} courses | Excel Academy`, description: `Online lectures, notes and mock exams for ${p.name}.` } : {};
}

export default async function ProgrammePage({ params }: { params: { code: string } }) {
  const all = await getCatalogue();
  const p = programme(params.code);
  if (!p) notFound();
  const courses = all.filter((c) => programmeOf(c) === p.code);
  const label = p.code === "PD" ? "Professional development" : p.code;

  const ready = courses.filter((c) => c.lessonCount > 0).length;
  return (
    <main className="lp pg">
      <section className="lp-hero xb-hero">
        <div className="ds-container xb-hero__grid">
          <div>
            <nav className="crumbs" aria-label="Breadcrumb"><a href="/courses">Courses</a><Icon name="right" size={14} /><span>{label}</span></nav>
            <h1 className="xb-title">{p.code === "PD" ? "Professional development" : p.name.replace(/\s*\([^)]*\)$/, "").replace(/\b([a-z])(\w*)/g, (w, a, b) => (/^(of|and|the|for|in)$/.test(w) ? w : a.toUpperCase() + b))} {p.code !== "PD" && <span>({p.code})</span>}</h1>
            <p className="lp-hero__sub">{courses.length ? "Pick your level, then choose the full package or the revision package for each paper." : "Courses for this exam body are on the way."}</p>
          </div>
          <div className="xb-hero__media">
            <img src="/img/auth-side.webp" alt="" />
            {ready > 0 && <div className="xb-badge"><strong>{ready}</strong><span>courses ready to study</span></div>}
          </div>
        </div>
      </section>
      {courses.length ? (
        <ExamBody courses={courses} levels={p.levels} code={p.code === "PD" ? "PD" : p.code} />
      ) : (
        <section className="ds-container" style={{ paddingBlock: "40px 96px" }}>
          <div className="empty">
            <Icon name="calendar" size={40} />
            <h3 className="ds-h3">{label} courses are coming soon</h3>
            <p>Tell us you&apos;re interested and we&apos;ll let you know as soon as they&apos;re ready.</p>
            <a className="pill pill--dark" target="_blank" rel="noopener" href={`https://wa.me/2348094579949?text=${encodeURIComponent(`Hello Excel Academy, please let me know when ${label} courses are available.`)}`}>
              <Icon name="whatsapp" size={18} /> Notify me on WhatsApp
            </a>
          </div>
        </section>
      )}
    </main>
  );
}
