"use client";
import { useEffect, useState } from "react";
import { readProfile, useStore } from "@/lib/client";
import { type Award, type Awards, shortDay } from "@/lib/awards";
import { paperOf } from "@/lib/exam";
import { useApi } from "@/lib/useApi";
import { Empty, ErrorBox, PageHead, Skeleton } from "@/components/app/ui";

const W = 1600, H = 1130;

/** Draws the certificate once; the same picture is shown, saved and printed. */
async function draw(a: Award, name: string): Promise<string> {
  const c = Object.assign(document.createElement("canvas"), { width: W, height: H }), g = c.getContext("2d")!;
  const font = (px: number, weight = 400) => `${weight} ${px}px "Inter Tight", Arial, sans-serif`;
  await Promise.all([400, 500].map((w) => document.fonts.load(font(40, w), `${name}${a.title}`).catch(() => [])));
  const logo = new Image();
  logo.src = "/img/logo.webp";
  await logo.decode();
  g.fillStyle = "#fff";
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "#ffc79c";
  g.lineWidth = 110;
  g.beginPath();
  g.moveTo(-80, H - 210);
  g.bezierCurveTo(160, H - 370, 330, H - 90, 650, H - 150);
  g.bezierCurveTo(970, H - 210, 1120, H - 400, W + 90, H - 250);
  g.stroke();
  g.textAlign = "center";
  const lh = 110;
  g.drawImage(logo, (W - (lh * logo.width) / logo.height) / 2, 90, (lh * logo.width) / logo.height, lh);
  /** Words on up to two lines, made smaller until they fit. Returns where the last line sits. */
  const put = (text: string, y: number, px: number, colour: string, weight = 400) => {
    let lines = [text];
    for (;;) {
      g.font = font(px, weight);
      lines = [];
      for (const w of text.split(/\s+/)) {
        const last = lines[lines.length - 1];
        if (last && g.measureText(`${last} ${w}`).width <= W - 280) lines[lines.length - 1] = `${last} ${w}`;
        else lines.push(w);
      }
      if ((lines.length <= 2 && lines.every((l) => g.measureText(l).width <= W - 280)) || px < 30) break;
      px -= 4;
    }
    g.fillStyle = colour;
    lines.forEach((l, i) => g.fillText(l, W / 2, y + i * px * 1.15));
    return y + (lines.length - 1) * px * 1.15;
  };
  let y = put("This certificate goes to", 290, 32, "#5c5c66");
  y = put(name, y + 105, 92, "#16161d", 500);
  y = put("for finishing", y + 85, 32, "#5c5c66");
  y = put(paperOf(a.title), y + 78, 60, "#16161d");
  put([a.program, "Excel Academy"].filter(Boolean).join(", "), y + 62, 32, "#5c5c66");
  g.font = font(30, 500);
  g.fillStyle = "#16161d";
  g.textAlign = "left";
  if (a.finishedAt) g.fillText(shortDay(a.finishedAt), 80, H - 45);
  g.textAlign = "right";
  g.fillText(a.certificateNo, W - 80, H - 45);
  return c.toDataURL("image/png");
}

export default function CertificatePage({ params }: { params: { id: string } }) {
  const { user } = useStore();
  const all = useApi<Awards>("/students/achievements", (b) => b.data);
  const award = all.data?.courses.find((c) => c.courseId === params.id);
  const [pic, setPic] = useState(""), [error, setError] = useState(""), [go, setGo] = useState(0);
  useEffect(() => {
    if (!award || !user) return;
    let live = true;
    setError("");
    readProfile(user.uid).catch(() => undefined)
      .then((p) => draw(award, (p?.name || user.displayName || "Student").trim()))
      .then((d) => live && setPic(d), () => live && setError("Your certificate did not load. Check your connection."));
    return () => { live = false; };
  }, [award, user, go]);
  const file = award ? `Excel Academy certificate ${paperOf(award.title)}.png` : "";
  if (all.error || error) return <ErrorBox message={all.error || error} onRetry={() => (all.error ? all.reload() : setGo(go + 1))} />;
  if (all.data && !award) return <Empty title="No certificate for this course yet" action={<a className="pill-btn pill-btn--solid" href={`/learn/${params.id}`}>Open the course</a>}>Watch every video in it and your certificate shows here.</Empty>;
  return (
    <div className="paper-page">
      <p className="no-print"><a href="/dashboard/awards">Achievements</a></p>
      <PageHead title="Certificate" />
      {!pic || !award ? <Skeleton h={420} /> : (
        <>
          <img className="cert" src={pic} width={W} height={H} alt={`Certificate for finishing ${paperOf(award.title)}, number ${award.certificateNo}`} />
          <div className="sheet-do no-print">
            <a className="pill-btn pill-btn--solid" href={pic} download={file}>Download</a>
            <button type="button" className="pill-btn" onClick={() => print()}>Print or save as PDF</button>
          </div>
          <p className="rf-note no-print">Is your name wrong? <a href="/dashboard/account">Change it in Account.</a></p>
        </>
      )}
    </div>
  );
}
