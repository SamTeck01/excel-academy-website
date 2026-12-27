"use client";
import { useState } from "react";

/** For someone who will sign up in the phone app instead. */
export function CopyInvite({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  const link = `https://excelacademyonline.com/invite/${id}`;
  return (
    <p className="pg-invite__app">
      Using the phone app? After you sign up, open Profile, tap the “per friend” card and paste this link.{" "}
      <button type="button" onClick={() => navigator.clipboard?.writeText(link).then(() => setCopied(true), () => {})}>{copied ? "Link copied" : "Copy link"}</button>
    </p>
  );
}
