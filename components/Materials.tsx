import { Icon } from "@/components/Icon";

export type CourseFile = { _id: string; name: string; section: string; kind: string; size: number; url: string };

const TYPE: Record<string, string> = { pdf: "PDF", doc: "Word document", slides: "PowerPoint", sheet: "Excel sheet", image: "Picture", audio: "Audio" };
const sizeOf = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/** PDFs and other files that come with a course. Without a link (not bought yet) they are only listed. */
export function Materials({ files }: { files?: CourseFile[] }) {
  if (!files?.length) return null;
  return (
    <section className="mats" aria-label="Course materials">
      <h2>Course materials</h2>
      <ul>
        {files.map((f) => {
          const inner = (
            <>
              <span className="mats__icon"><Icon name="file" size={18} /></span>
              <span className="mats__text">
                <strong>{f.name}</strong>
                <small>{[TYPE[f.kind] || "File", f.size > 0 && sizeOf(f.size), f.section].filter(Boolean).join(" · ")}</small>
              </span>
              <Icon name={f.url ? "download" : "lock"} size={18} />
            </>
          );
          return <li key={f._id}>{f.url ? <a href={f.url} target="_blank" rel="noopener noreferrer">{inner}</a> : <div>{inner}</div>}</li>;
        })}
      </ul>
    </section>
  );
}
