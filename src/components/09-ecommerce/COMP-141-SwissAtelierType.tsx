import * as React from "react";
import { useInteractionMode, useScrollProgress } from "../../lib/interaction/modeContext";

/**
 * COMP-141 — Swiss Atelier Type
 * Swiss international typography for luxury e-commerce.
 * Swiss Ivory (#F5F3EE) / Vermilion (#D93200 / #FF3B00) world.
 *
 * Features:
 * - Variable clamp() optical sizing (clamp(2.5rem, 8vw + 1rem, 5.5rem))
 * - SVG <feTurbulence> + <feDisplacementMap> distortion filter activated on hover/selection
 * - Architectural Swiss hairline grid + optical specimen inspector
 * - Vermilion accent on Swiss Ivory with WCAG AA contrast
 * - Full keyboard ARIA navigation, prefers-reduced-motion support
 * - Zero-prop standalone mount, rich defaults
 */

interface SwissItemProps {
  id: string;
  headline: string;
  dek: string;
  edition: string;
  dimensions: string;
  price: string;
  accent: string;
}

// <----INSERT YOUR FORM INPUTS----->
const ITEMS: SwissItemProps[] = [
  {
    id: "01",
    headline: "Maison de L'Atelier",
    dek: "Precision-crafted objects for the discerning interior. Measured, drawn, and finished by hand in our Geneva studio.",
    edition: "Geneva · Edition 12",
    dimensions: "320 × 180 × 90 mm",
    price: "€1,480",
    accent: "#D93200",
  },
  {
    id: "02",
    headline: "Typographic Archive",
    dek: "A limited series of editorial prints set in Akzidenz-Grotesk and Helvetica, printed on mould-made cotton rag paper.",
    edition: "Basel · Folio 04",
    dimensions: "500 × 700 mm · 310 gsm",
    price: "€640",
    accent: "#D93200",
  },
  {
    id: "03",
    headline: "Object No. 09",
    dek: "Solid walnut and brushed aluminium. Designed for permanence, calibrated to international proportions.",
    edition: "Zürich · Series IX",
    dimensions: "240 × 240 × 110 mm",
    price: "€2,250",
    accent: "#D93200",
  },
];

export function COMP_141_SwissAtelierType(): React.JSX.Element {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === "scroll";
  const scrollWrapRef = React.useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const [selectedIdx, setSelectedIdx] = React.useState<number>(0);
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);
  const [turbulenceActive, setTurbulenceActive] = React.useState<boolean>(false);

  React.useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(ITEMS.length - 1, Math.floor(scrollProgress * ITEMS.length));
    setSelectedIdx(idx);
  }, [isScrollMode, scrollProgress]);
  const [reducedMotion, setReducedMotion] = React.useState<boolean>(() =>
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );

  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const activeItem = ITEMS[selectedIdx] ?? ITEMS[0];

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
    <div
      onPointerMove={handleStageCursorMove}
      onPointerLeave={handleStageCursorLeave}
      ref={scrollWrapRef}
      className={isScrollMode ? "relative w-full min-h-[250vh] overflow-x-clip bg-[#f5f3ee]" : "relative w-full"}
    >
    <section
      className={
        isScrollMode
          ? "sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full bg-[#f5f3ee] text-[#111111] overflow-hidden"
          : "relative w-full min-h-[760px] bg-[#f5f3ee] text-[#111111] overflow-hidden"
      }
      aria-label="Swiss atelier editorial showcase"
      role="region"
    >
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="swiss-turbulence-141" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="turbulence" baseFrequency="0.015" numOctaves="3" result="noise" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale={turbulenceActive && !reducedMotion ? 10 : 4}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Subtle architectural Swiss grid hairlines */}
      <div
        className="absolute inset-0 pointer-events-none opacity-45"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(17,17,17,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,17,17,0.06) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-[1280px] px-6 py-12 sm:px-10 md:px-16 md:py-16">
        {/* Top Swiss index bar + specimen readout */}
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between border-b border-black/15 pb-10">
          <div className="flex flex-col gap-4 max-w-[700px]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs sm:text-sm font-bold tracking-[0.32em] uppercase text-[#c82e00]">
                {isScrollMode
                  ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, "0")}% · SWISS ATELIER`
                  : "SWISS ATELIER · 2025"}
              </span>
              <span className="text-xs font-mono text-black/55 tracking-widest uppercase">
                SPECIMEN {activeItem.id} / 03
              </span>
            </div>
            <h1
              className="m-0 font-serif font-extrabold text-[#111111]"
              style={{
                fontSize: "clamp(2.5rem, 6.8vw, 5.25rem)",
                lineHeight: 1.02,
                letterSpacing: "-0.025em",
                filter: turbulenceActive && !reducedMotion ? "url(#swiss-turbulence-141)" : "none",
                transition: "filter 0.35s ease",
              }}
            >
              The International
              <br />
              Standard
            </h1>
            <p className="m-0 text-base sm:text-lg leading-relaxed text-[#111111]/75 max-w-[500px]">
              Objects of precision. Typography as architecture. Space as material.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => setSelectedIdx((prev) => (prev + 1) % ITEMS.length)}
                onMouseEnter={() => setTurbulenceActive(true)}
                onMouseLeave={() => setTurbulenceActive(false)}
                className="inline-flex items-center gap-3 bg-[#111111] px-7 py-3.5 text-xs sm:text-sm font-semibold tracking-[0.2em] uppercase text-[#f5f3ee] transition-all duration-300 hover:bg-[#c82e00] hover:translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c82e00] cursor-pointer"
              >
                Cycle Specimen
                <span aria-hidden="true">→</span>
              </button>
              <button
                type="button"
                onClick={() => setTurbulenceActive((prev) => !prev)}
                aria-pressed={turbulenceActive}
                className="inline-flex items-center gap-2 border border-black/25 bg-white/70 px-4 py-3.5 text-xs font-mono uppercase tracking-[0.18em] text-[#111111] transition-colors hover:border-[#c82e00] hover:text-[#c82e00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c82e00] cursor-pointer"
              >
                {turbulenceActive ? "Optical Warp: On" : "Optical Warp: Off"}
              </button>
            </div>
          </div>

          {/* Live specimen inspection ledger */}
          <aside
            className="w-full lg:w-[340px] border border-black/15 bg-white/80 p-6 backdrop-blur-sm"
            aria-label="Selected object specification"
          >
            <div className="flex items-center justify-between border-b border-black/10 pb-3 mb-4">
              <span className="text-[11px] font-mono uppercase tracking-[0.24em] text-[#c82e00] font-bold">
                Active Folio {activeItem.id}
              </span>
              <span className="text-sm font-mono font-bold text-[#111111]">{activeItem.price}</span>
            </div>
            <p className="font-serif text-xl font-bold text-[#111111] mb-1">{activeItem.headline}</p>
            <p className="text-xs font-mono uppercase tracking-wider text-black/60 mb-3">
              {activeItem.edition}
            </p>
            <div className="flex items-center justify-between text-xs font-mono text-black/70 border-t border-black/10 pt-3">
              <span>PROPORTION</span>
              <span>{activeItem.dimensions}</span>
            </div>
          </aside>
        </div>

        {/* Cards grid — responsive asymmetric Swiss alignment */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-9 pt-12">
          {ITEMS.map((item, i) => {
            const isSelected = selectedIdx === i;
            const isHovered = hoveredIdx === i;
            const isOdd = i % 2 === 0;
            const lift = reducedMotion
              ? "none"
              : isHovered
              ? isOdd
                ? "translateY(-14px)"
                : "translateY(-6px)"
              : isOdd
              ? "translateY(-8px)"
              : "translateY(0)";

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedIdx(i)}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                aria-pressed={isSelected}
                aria-label={`${item.headline} — ${item.price}`}
                className="group relative text-left min-h-[290px] sm:min-h-[320px] overflow-hidden bg-white/75 p-7 sm:p-9 flex flex-col justify-between transition-all duration-500 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c82e00]"
                style={{
                  border: isSelected
                    ? `1.5px solid ${item.accent}`
                    : "1px solid rgba(17, 17, 17, 0.14)",
                  transform: lift,
                  boxShadow: isSelected
                    ? "0 24px 48px -14px rgba(200, 46, 0, 0.16)"
                    : isOdd
                    ? "0 18px 36px -14px rgba(17, 17, 17, 0.08)"
                    : "none",
                }}
              >
                <div
                  className="absolute inset-0 pointer-events-none transition-opacity duration-500"
                  style={{
                    background: `radial-gradient(circle at 80% 20%, ${item.accent}22, transparent 70%)`,
                    filter: !reducedMotion ? "url(#swiss-turbulence-141)" : "none",
                    opacity: isHovered || isSelected ? 1 : 0,
                  }}
                  aria-hidden="true"
                />

                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-bold tracking-[0.28em] uppercase text-[#c82e00]">
                      OBJECT {i + 1}
                    </span>
                    <span className="text-xs font-mono font-semibold text-black/65">
                      {item.price}
                    </span>
                  </div>
                  <h2 className="m-0 mb-3 text-2xl sm:text-[1.65rem] font-extrabold leading-tight tracking-tight text-[#111111]">
                    {item.headline}
                  </h2>
                  <p className="m-0 text-sm sm:text-base leading-relaxed text-[#111111]/72">
                    {item.dek}
                  </p>
                </div>

                <div className="relative z-10 mt-6 flex items-center justify-between border-t border-black/10 pt-3 text-[11px] font-mono uppercase tracking-[0.2em] text-black/65">
                  <span>{item.edition}</span>
                  <span className={isSelected ? "text-[#c82e00] font-bold" : ""}>
                    {isSelected ? "SELECTED" : "INSPECT →"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
    </div>
  );
}

export default COMP_141_SwissAtelierType;
