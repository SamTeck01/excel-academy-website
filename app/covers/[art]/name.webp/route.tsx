import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import widths from "@/lib/covers/widths.json";

export const runtime = "nodejs";

/**
 * A course cover with the course's name on it:
 *   /covers/tax-peach/name.webp?tag=CITN PT1&name=Taxation of Companies
 * The server writes these addresses (utils/courseCover.js), so a new title is a
 * new address and pictures can be kept for good. No name? /covers/tax-peach.webp
 */
const INK: Record<string, [string, string]> = {
  peach: ["#16161D", "#8A3D08"], ink: ["#FFFFFF", "#FFB27A"], orange: ["#16161D", "#16161D"], sand: ["#16161D", "#8A3D08"],
};
const W = 960, H = 540, LEFT = 58, ROOM = 424, TRACK = -0.035;

const em = (s: string) => [...s].reduce((n, ch) => n + ((widths as Record<string, number>)[ch] ?? 0.65) + TRACK, 0);

/** The largest size at which the name takes three lines, or four small ones. */
function fit(name: string) {
  const wrap = (size: number) => {
    const lines: string[] = [];
    for (const word of name.split(" ")) {
      const last = lines[lines.length - 1];
      if (last !== undefined && em(`${last} ${word}`) * size <= ROOM) lines[lines.length - 1] = `${last} ${word}`;
      else lines.push(word);
    }
    return lines;
  };
  const fits = (size: number, max: number) => {
    const lines = wrap(size);
    return lines.length <= max && lines.every((l) => em(l) * size <= ROOM);
  };
  for (let size = 80; size >= 60; size -= 2) if (fits(size, 3)) return { size, lines: wrap(size) };
  for (let size = 66; size > 30; size -= 2) if (fits(size, 4)) return { size, lines: wrap(size) };
  return { size: 30, lines: wrap(30).slice(0, 8) };
}

const file = (...p: string[]) => readFile(path.join(process.cwd(), ...p));
const tidy = (s: string | null, max: number) => (s || "").replace(/\s+/g, " ").trim().slice(0, max);

export async function GET(req: Request, { params }: { params: { art: string } }) {
  const art = /^[a-z]+-(peach|ink|orange|sand)$/.test(params.art) ? params.art : "cap-sand";
  const q = new URL(req.url).searchParams;
  const tag = tidy(q.get("tag"), 28), name = tidy(q.get("name"), 110);
  try {
    const [picture, medium, bold] = await Promise.all([
      file("public/covers/art", `${art}.webp`), file("lib/covers/InterTight-500.ttf"), file("lib/covers/InterTight-600.ttf"),
    ]);
    const [ink, soft] = INK[art.split("-")[1]];
    const { size, lines } = fit(name);
    const words = new ImageResponse(
      (
        <div style={{ width: W, height: H, display: "flex", flexDirection: "column", justifyContent: "center", paddingLeft: LEFT, color: ink, fontFamily: "IT" }}>
          {tag ? <div style={{ display: "flex", fontSize: 46, fontWeight: 500, letterSpacing: -0.5, color: soft, marginBottom: 14 }}>{tag}</div> : null}
          {lines.map((l, i) => <div key={i} style={{ display: "flex", whiteSpace: "nowrap", fontSize: size, fontWeight: 600, lineHeight: 1.08, letterSpacing: size * TRACK }}>{l}</div>)}
        </div>
      ),
      { width: W, height: H, fonts: [{ name: "IT", data: medium, weight: 500 }, { name: "IT", data: bold, weight: 600 }] },
    );
    const out = await sharp(picture).composite([{ input: Buffer.from(await words.arrayBuffer()) }]).webp({ quality: 86 }).toBuffer();
    return new Response(new Uint8Array(out), {
      headers: { "content-type": "image/webp", "cache-control": "public, max-age=31536000, s-maxage=31536000, immutable", "access-control-allow-origin": "*" },
    });
  } catch (e) {
    console.error("cover", art, e);
    return new Response(null, { status: 302, headers: { location: `/covers/${art}.webp`, "cache-control": "no-store" } });
  }
}
