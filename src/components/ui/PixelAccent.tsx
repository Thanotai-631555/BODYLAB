/**
 * Stepped pixel-inspired Neon Lime geometric motif derived from the editorial
 * studio reference. Strictly intended for the Dashboard hero surface.
 */
export function PixelAccent() {
  return (
    <svg
      viewBox="0 0 360 120"
      className="w-full h-full object-cover pointer-events-none select-none"
      preserveAspectRatio="xMaxYMin slice"
      aria-hidden="true"
    >
      <rect x="180" y="0" width="180" height="24" fill="#C6FF00" />
      <rect x="228" y="24" width="132" height="24" fill="#C6FF00" />
      <rect x="276" y="48" width="84" height="24" fill="#C6FF00" />
      <rect x="312" y="72" width="48" height="24" fill="#C6FF00" />
      <rect x="336" y="96" width="24" height="24" fill="#C6FF00" />
      {/* Cutout dark blocks for brutalist studio edge */}
      <rect x="204" y="0" width="24" height="24" fill="#202124" />
      <rect x="252" y="24" width="24" height="24" fill="#202124" />
      <rect x="288" y="48" width="24" height="24" fill="#202124" />
      <rect x="156" y="24" width="24" height="24" fill="#C6FF00" />
      <rect x="204" y="48" width="24" height="24" fill="#C6FF00" />
      <rect x="240" y="72" width="18" height="18" fill="#C6FF00" />
    </svg>
  );
}
