import type { Metadata } from "next";
import { getCatalogue } from "@/lib/catalogue";
import { Catalogue } from "@/components/site/Catalogue";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = {
  title: "All courses | Excel Academy",
  description: "Browse ICAN, ACCA, CITN, CIS, CIBN, CFA, CIMA and professional development courses: lectures, notes, past questions and mock exams.",
};
export const revalidate = 300;

export default async function CoursesPage() {
  const courses = await getCatalogue();
  return (
    <main>
      <header className="phead">
        <div className="ds-container">
          <nav className="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><Icon name="right" size={14} /><span>Courses</span></nav>
          <h1 className="ds-h1">All courses</h1>
          <p className="ds-lead">Lectures, notes, past questions and mock exams for every level, from {courses.length} courses.</p>
        </div>
      </header>
      <section className="ds-container" style={{ paddingBlock: "40px 96px" }}>
        <Catalogue courses={courses} />
      </section>
    </main>
  );
}
