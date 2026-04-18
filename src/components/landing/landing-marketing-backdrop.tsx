"use client";

const noiseStyle = {
  backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
} as const;

/** Marketing page — same solid canvas + subtle grain as the rest of the app. */
export function LandingMarketingBackdrop() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[var(--ds-canvas)]"
    >
      <div
        className="absolute inset-0 opacity-[0.014] mix-blend-overlay dark:opacity-[0.02]"
        style={noiseStyle}
      />
    </div>
  );
}
