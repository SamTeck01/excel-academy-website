import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PROGRAMMES, fetchProgrammes, getCatalogue, programme, programmeOf } from "@/lib/catalogue";
import { Catalogue } from "@/components/site/Catalogue";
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

  return (
    <main>
      <header className="phead phead--body">
        <div className="ds-container">
          <nav className="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><Icon name="right" size={14} /><a href="/courses">Courses</a><Icon name="right" size={14} /><span>{label}</span></nav>
          <div className="phead__row">
            {p.logo && <img src={p.logo} alt="" width={64} height={64} className="phead__logo" />}
            <div>
              <h1 className="ds-h1">{label} courses</h1>
              <p className="ds-lead">{p.name}{p.levels.length ? ` · ${p.levels.length} levels` : ""}</p>
            </div>
          </div>
        </div>
      </header>
      <section className="ds-container" style={{ paddingBlock: "40px 96px" }}>
        {courses.length ? (
          <Catalogue courses={courses} initialBody={p.code} levelsOrder={p.levels} />
        ) : (
          <div className="empty">
            <Icon name="calendar" size={40} />
            <h3 className="ds-h3">{label} courses are coming soon</h3>
            <p>Tell us you&apos;re interested and we&apos;ll let you know as soon as they&apos;re ready.</p>
            <a className="ds-btn ds-btn--primary" target="_blank" rel="noopener" href={`https://wa.me/2348094579949?text=${encodeURIComponent(`Hello Excel Academy, please let me know when ${label} courses are available.`)}`}>
              <Icon name="whatsapp" size={18} /> Notify me on WhatsApp
            </a>
          </div>
        )}
      </section>
    </main>
  );
}
