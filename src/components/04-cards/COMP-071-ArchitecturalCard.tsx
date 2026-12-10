import * as React from "react";

interface COMP071Props {
  title?: string;
  body?: string;
  accent?: string;
  className?: string;
}

// <----INSERT YOUR CARD DESIGN----->
const PROJECTIONS = [
  { label: "ISOMETRIC · 01", axis: "X · Y · Z", scale: "1:100", angle: 0 },
  { label: "AXONOMETRIC · 02", axis: "30° · 60° · Z", scale: "1:50", angle: 12 },
  { label: "ELEVATION · 03", axis: "X · Z PLANE", scale: "1:200", angle: -8 },
];

/**
 * COMP-071 ArchitecturalCard — Mineral Stone / Terracotta (#EAE8E3 / #C85A32)
 * Architectural interfaces: isometric blueprint grid, construction-line geometry,
 * clip-path bevel frame accent, interactive projection & elevation switcher,
 * variable-width clamp typography, magnetic hover, prefers-reduced-motion safe, full ARIA.
 */
// <----INSERT YOUR CARD DESIGN----->
export function COMP071ArchitecturalCard({
  title = "ARCHITECTURAL INTERFACE",
  body = "Mineral stone warmth with terracotta accents: isometric blueprint grid, construction-line geometry, and a perspective clip-path mask frame an architectural container.",
  accent = "#C85A32",
  className = "",
}: COMP071Props): React.ReactElement {
  const [prefersReducedMotion, setPrefersReducedMotion] = React.useState(false);
  const [hovered, setHovered] = React.useState(false);
  const [projIdx, setProjIdx] = React.useState(0);
  const [showDimensions, setShowDimensions] = React.useState(true);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mql.matches);
    const onChange = () => setPrefersReducedMotion(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const proj = PROJECTIONS[projIdx];

  const handleStageCursorMove = (e: React.PointerEvent<HTMLElement>) => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    el.style.backgroundImage = `radial-gradient(540px circle at ${(nx * 100).toFixed(1)}% ${(ny * 100).toFixed(1)}%, rgba(217, 255, 63, 0.16), rgba(0, 212, 255, 0.08) 45%, transparent 75%)`;
    const rx = ((0.5 - ny) * 8).toFixed(2);
    const ry = ((nx - 0.5) * 10).toFixed(2);
    const tx = ((nx - 0.5) * 20).toFixed(1);
    const ty = ((ny - 0.5) * 16).toFixed(1);
    el.querySelectorAll<HTMLElement>(':scope > div, :scope > header, :scope > ul').forEach((child) => {
      if (getComputedStyle(child).position === 'fixed') return;
      child.style.transform = `perspective(1200px) rotateX(${rx}deg) rotateY(${ry}deg) translate3d(${tx}px, ${ty}px, 0)`;
      child.style.transition = 'transform 120ms ease-out';
    });
  };
  const handleStageCursorLeave = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.backgroundImage = '';
    el.querySelectorAll<HTMLElement>(':scope > div, :scope > header, :scope > ul').forEach((child) => {
      child.style.transform = '';
      child.style.transition = 'transform 360ms ease-out';
    });
  };
  return (
    <section
      onPointerMove={handleStageCursorMove}
      onPointerLeave={handleStageCursorLeave}
      className={
        "relative min-h-[680px] md:min-h-screen w-full flex items-center justify-center bg-[#EAE8E3] p-4 sm:p-8 md:p-12 overflow-hidden " +
        className
      }
      style={{ ["--accent" as string]: accent }}
      role="region"
      aria-label="Architectural interface card"
    >
      {/* Isometric grid backdrop */}
      <div className="absolute inset-0 z-0 opacity-65 pointer-events-none" aria-hidden="true">
        <svg width="100%" height="100%" viewBox="0 0 1440 900" preserveAspectRatio="none">
          <defs>
            <pattern id="archGrid071" width="44" height="44" patternUnits="userSpaceOnUse">
              <path
                d="M 44 0 L 22 22 L 0 44 M 0 0 L 44 0 M 0 44 L 44 44"
                fill="none"
                stroke="rgba(200, 90, 50, 0.28)"
                strokeWidth="1.5"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#archGrid071)" />
        </svg>
      </div>

      {/* Warm mineral glow field */}
      <div
        className="absolute -top-44 -left-44 w-[660px] h-[660px] rounded-full blur-[160px] pointer-events-none z-0"
        style={{ backgroundColor: accent, opacity: 0.24 }}
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-44 -right-44 w-[660px] h-[660px] rounded-full blur-[160px] pointer-events-none z-0"
        style={{ backgroundColor: "#B45309", opacity: 0.18 }}
        aria-hidden="true"
      />

      {/* Architectural card container */}
      <article
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        className="relative z-10 w-full max-w-[780px] p-7 sm:p-10 md:p-12 rounded-[24px] bg-[#FAF8F4]/95 backdrop-blur-xl border-4 border-[#C85A32] shadow-[0_48px_120px_-24px_rgba(200,90,50,0.26)]"
        style={{
          transform: hovered && !prefersReducedMotion ? "translateY(-4px) scale(1.01)" : "none",
          transition: prefersReducedMotion ? "none" : "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {/* Chamfered blueprint clip-path accent plate in top-right */}
        <div
          className="hidden sm:flex absolute top-6 right-6 w-32 h-24 bg-[#EAE8E3] border border-[#C85A32]/50 items-center justify-center pointer-events-none"
          style={{
            clipPath: hovered && !prefersReducedMotion
              ? "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)"
              : "polygon(14% 0%, 100% 0%, 100% 82%, 86% 100%, 0% 100%, 0% 18%)",
            transition: prefersReducedMotion ? "none" : "clip-path 0.4s ease",
          }}
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 100 72"
            className="w-24 h-16 stroke-[#C85A32] fill-none transition-transform duration-500"
            style={{ transform: `rotate(${proj.angle}deg)` }}
          >
            <polygon points="50,8 84,26 50,44 16,26" strokeWidth="1.8" />
            <polygon points="16,26 50,44 50,64 16,46" strokeWidth="1.5" opacity="0.7" />
            <polygon points="84,26 50,44 50,64 84,46" strokeWidth="1.5" opacity="0.5" />
          </svg>
        </div>

        {/* Construction dimension lines */}
        {showDimensions && (
          <div className="mb-6 flex items-center gap-3 text-[0.65rem] font-mono text-[#9A4222]" aria-hidden="true">
            <span>+ 0.00</span>
            <span className="h-px flex-1 max-w-[160px] bg-[#C85A32]/45" />
            <span>780 MM</span>
            <span className="h-px w-8 bg-[#C85A32]/45" />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded bg-[#C85A32] text-[0.72rem] font-black tracking-widest text-white uppercase shadow-[0_6px_18px_rgba(200,90,50,0.4)]">
            {hovered ? "BUILD" : "DRAFT"}
          </div>
          <span className="text-[0.75rem] font-black tracking-[0.28em] uppercase text-[#B14D29]">
            04 · Cards · Architectural
          </span>
        </div>

        <h1
          className="mb-5 font-black tracking-tighter text-[#26303D] leading-[0.98]"
          style={{ fontSize: "clamp(2.3rem, 5vw + 1rem, 4.2rem)" }}
        >
          {title}
        </h1>

        <p className="mb-8 text-[clamp(1rem,0.9rem+0.5vw,1.22rem)] leading-relaxed text-[#524A3E] max-w-[60ch]">
          {body}
        </p>

        {/* Blueprint telemetry panel */}
        <div className="relative p-[4px] bg-[#C85A32] rounded-[24px]">
          <div className="relative p-6 sm:p-7 bg-white rounded-[20px] border-2 border-[#EAE8E3]">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {[
                { label: "GRID", value: proj.label },
                { label: "AXIS", value: proj.axis },
                { label: "SCALE", value: proj.scale },
              ].map((item) => (
                <div key={item.label} className="pt-3 border-t-2 border-[#EAE8E3]">
                  <span className="block text-[0.7rem] font-black tracking-wider text-[#B14D29] uppercase">
                    {item.label}
                  </span>
                  <span className="block text-sm sm:text-base font-black text-[#26303D] mt-0.5">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Interactive architectural controls + clean seal */}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Projection view">
            {PROJECTIONS.map((item, idx) => {
              const active = idx === projIdx;
              return (
                <button
                  key={item.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setProjIdx(idx)}
                  className={`px-3 py-1.5 rounded text-[0.7rem] font-black tracking-[0.15em] uppercase border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#26303D] ${
                    active
                      ? "bg-[#C85A32] text-white border-[#C85A32]"
                      : "bg-[#EAE8E3] text-[#26303D] border-[#C85A32]/35 hover:border-[#C85A32]"
                  }`}
                >
                  {item.scale}
                </button>
              );
            })}
            <button
              type="button"
              aria-pressed={showDimensions}
              onClick={() => setShowDimensions((d) => !d)}
              className="px-3 py-1.5 rounded text-[0.7rem] font-mono font-bold tracking-[0.15em] uppercase border-2 border-[#26303D]/25 bg-white text-[#26303D] hover:border-[#C85A32] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A32]"
            >
              {showDimensions ? "DIM: ON" : "DIM: OFF"}
            </button>
          </div>

          <div
            className="w-16 h-16 rounded-full border-4 border-[#C85A32] bg-[#FAF8F4] flex items-center justify-center text-[0.68rem] font-black tracking-tight text-[#C85A32] uppercase rotate-[-12deg] shadow-[0_8px_20px_rgba(200,90,50,0.28)]"
            aria-hidden="true"
          >
            A·R·C
          </div>
        </div>

        <div
          className="mt-7 h-2 w-full bg-gradient-to-r from-[#C85A32] via-[#EAE8E3] to-[#C85A32] rounded-full opacity-85"
          aria-hidden="true"
        />
      </article>
    </section>
  );
}

export default COMP071ArchitecturalCard;
