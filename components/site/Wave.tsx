/** The thick ribbon that runs behind the hero photo and the closing CTA. Draws itself in on load. */
export function Wave({ className, d }: { className?: string; d?: string }) {
  return (
    <svg className={`wave ${className || ""}`} viewBox="0 0 1440 400" preserveAspectRatio="none" aria-hidden="true">
      <path
        d={d || "M-40 60 C 160 40, 220 120, 330 230 S 520 340, 640 300 S 900 210, 1040 250 S 1260 330, 1330 250 S 1420 200, 1500 250"}
        fill="none" stroke="currentColor" strokeWidth="44" strokeLinecap="round" pathLength={1}
      />
    </svg>
  );
}
