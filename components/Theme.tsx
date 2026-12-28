"use client";
import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Moon02Icon, Sun03Icon } from "@hugeicons/core-free-icons";
import { savedTheme, setTheme, type Theme } from "@/lib/theme";

/** Sun or moon in the top bar. */
export function ThemeButton({ className }: { className: string }) {
  return (
    <button type="button" className={`${className} theme-btn`} aria-label="Switch between light and dark" title="Light or dark"
      onClick={() => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark")}>
      <HugeiconsIcon className="is-moon" icon={Moon02Icon} size={20} strokeWidth={1.6} aria-hidden="true" />
      <HugeiconsIcon className="is-sun" icon={Sun03Icon} size={20} strokeWidth={1.6} aria-hidden="true" />
    </button>
  );
}

/** The full choice, in Account. */
export function ThemePick() {
  const [now, setNow] = useState<Theme | null>(null);
  useEffect(() => {
    const read = () => setNow(savedTheme());
    read();
    window.addEventListener("ea-theme", read);
    return () => window.removeEventListener("ea-theme", read);
  }, []);
  return (
    <div className="theme-pick" role="group" aria-label="Appearance">
      {([["light", "Light"], ["dark", "Dark"], ["device", "Same as device"]] as const).map(([k, label]) => (
        <button key={k} type="button" aria-pressed={now === k} onClick={() => setTheme(k)}>{label}</button>
      ))}
    </div>
  );
}
