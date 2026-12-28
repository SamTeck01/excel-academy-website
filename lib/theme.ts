/**
 * Light or dark. The choice is a cookie so the website and the student
 * dashboard (two addresses) agree; with no choice the site follows the device.
 */
import { scope } from "./hosts";

export type Theme = "light" | "dark" | "device";
const COOKIE = "ea_theme";

/** Runs in <head> before anything is drawn, so a dark page never flashes white. */
export const themeScript = `(function(){var d=document.documentElement,q=matchMedia("(prefers-color-scheme: dark)");
function f(){var m=document.cookie.match(/(?:^|; )${COOKIE}=(light|dark)/),t=m?m[1]:q.matches?"dark":"light";d.dataset.theme=t;
var c=document.querySelector('meta[name="theme-color"]');if(c)c.content=t==="dark"?"#121217":"#fbf8f4"}
f();window.eaTheme=f;if(q.addEventListener)q.addEventListener("change",f);document.addEventListener("DOMContentLoaded",f);addEventListener("pageshow",f)})()`;

export function savedTheme(): Theme {
  return (document.cookie.match(new RegExp(`(?:^|; )${COOKIE}=(light|dark)`))?.[1] as Theme) || "device";
}
export function setTheme(t: Theme) {
  const age = t === "device" ? 0 : 60 * 60 * 24 * 365;
  document.cookie = `${COOKIE}=${t}; path=/; max-age=${age}; samesite=lax${scope()}${location.protocol === "https:" ? "; secure" : ""}`;
  (window as unknown as { eaTheme?: () => void }).eaTheme?.();
  window.dispatchEvent(new Event("ea-theme"));
}
