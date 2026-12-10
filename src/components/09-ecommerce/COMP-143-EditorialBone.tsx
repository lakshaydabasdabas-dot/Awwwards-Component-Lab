import * as React from "react";
import { useInteractionMode, useScrollProgress } from "../../lib/interaction/modeContext";

/**
 * COMP-143 — Editorial Bone
 * Experimental editorial layout for luxury e-commerce.
 * Editorial Bone (#F6F1E7) / Burgundy (#8B2635) world.
 *
 * Features:
 * - Responsive asymmetric 12-column editorial grid with overlapping polygon plates
 * - SVG clipPath polygon masks + <feTurbulence> distortion filter on hover/active
 * - Italic serif display typography with high-contrast Editorial Bone & Burgundy palette
 * - Interactive edition folio inspector
 * - Full keyboard ARIA navigation, prefers-reduced-motion support
 * - Zero-prop standalone mount, rich defaults
 */

interface EditorialItemProps {
  id: string;
  title: string;
  dek: string;
  category: string;
  price: string;
  material: string;
  colClass: string;
}

// <----INSERT YOUR FORM INPUTS----->
const ITEMS: EditorialItemProps[] = [
  {
    id: "plate-i",
    title: "The Silhouette",
    dek: "A study in proportion and restraint. Cut from heavyweight Italian wool, finished by hand.",
    category: "Outerwear",
    price: "€1,850",
    material: "100% Virgin Wool · Milan",
    colClass: "lg:col-span-7 lg:row-start-1",
  },
  {
    id: "plate-ii",
    title: "The Archive",
    dek: "Limited edition prints from our 1972 catalogue, pressed on archival mould-made cotton paper.",
    category: "Editions",
    price: "€420",
    material: "320 gsm Rag · Numbered",
    colClass: "lg:col-span-5 lg:row-start-1 lg:mt-14",
  },
  {
    id: "plate-iii",
    title: "The Form",
    dek: "Ceramic vessel, wood-fired in our studio kiln. Each piece carries subtle mineral variation.",
    category: "Ceramics",
    price: "€680",
    material: "Stoneware · Ash Glaze",
    colClass: "lg:col-span-5 lg:row-start-2 lg:-mt-4",
  },
  {
    id: "plate-iv",
    title: "The Line",
    dek: "Minimalist brushed steel frame paired with vegetable-tanned saddle leather seating.",
    category: "Furniture",
    price: "€3,400",
    material: "Brushed Steel · Bridle Leather",
    colClass: "lg:col-span-7 lg:row-start-2 lg:mt-6",
  },
];

export function COMP_143_EditorialBone(): React.JSX.Element {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === "scroll";
  const scrollWrapRef = React.useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);
  const [selectedIdx, setSelectedIdx] = React.useState<number>(0);

  React.useEffect(() => {
    if (!isScrollMode) return;
    setSelectedIdx(Math.min(ITEMS.length - 1, Math.floor(scrollProgress * ITEMS.length)));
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

  const selected = ITEMS[selectedIdx] ?? ITEMS[0];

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
      className={isScrollMode ? "relative w-full min-h-[250vh] overflow-x-clip bg-[#f6f1e7]" : "relative w-full"}
    >
    <section
      className={
        isScrollMode
          ? "sticky top-0 min-h-[calc(100vh-5.5rem)] w-full bg-[#f6f1e7] text-[#1a1715] overflow-hidden"
          : "relative w-full min-h-[760px] bg-[#f6f1e7] text-[#1a1715] overflow-hidden"
      }
      aria-label="Experimental editorial showcase"
      role="region"
    >
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="ed-turbulence-143" x="-25%" y="-25%" width="150%" height="150%">
            <feTurbulence type="turbulence" baseFrequency="0.02" numOctaves="3" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale={7} xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <clipPath id="ed-clip-143-1" clipPathUnits="objectBoundingBox">
            <polygon points="0 0, 1 0, 1 0.88, 0.88 1, 0 1" />
          </clipPath>
          <clipPath id="ed-clip-143-2" clipPathUnits="objectBoundingBox">
            <polygon points="0.1 0, 1 0, 1 1, 0 1, 0 0.12" />
          </clipPath>
          <clipPath id="ed-clip-143-3" clipPathUnits="objectBoundingBox">
            <polygon points="0 0, 1 0.06, 1 1, 0 0.94" />
          </clipPath>
          <clipPath id="ed-clip-143-4" clipPathUnits="objectBoundingBox">
            <polygon points="0.06 0, 1 0, 0.94 1, 0 1" />
          </clipPath>
        </defs>
      </svg>

      <div className="relative mx-auto max-w-[1320px] px-6 py-10 sm:px-10 md:px-14 md:py-14">
        {/* Masthead + active folio strip brought cleanly above the fold */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-12">
          <div className="lg:col-span-7">
            <span className="inline-block border-b border-[#8b2635] pb-2 mb-4 font-serif italic font-bold text-xs sm:text-sm tracking-[0.42em] uppercase text-[#8b2635]">
              {isScrollMode
                ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, "0")}% · ISSUE 09`
                : "EDITORIAL · ISSUE 09"}
            </span>
            <h1
              className="m-0 font-serif italic font-bold text-[#1a1715]"
              style={{
                fontSize: "clamp(2.75rem, 7.5vw, 5.5rem)",
                lineHeight: 0.94,
                letterSpacing: "-0.04em",
              }}
            >
              Bone. Edition.
            </h1>
            <p className="mt-4 max-w-[520px] font-serif italic text-base sm:text-lg leading-relaxed text-[#1a1715]/75">
              Objects considered, spaces observed. A tactile journal of material restraint.
            </p>
          </div>

          <aside
            className="lg:col-span-5 border border-[#8b2635]/30 bg-white/75 p-5 sm:p-6"
            aria-label="Selected editorial plate details"
          >
            <div className="flex items-center justify-between text-xs font-mono uppercase tracking-[0.2em] text-[#8b2635] mb-2">
              <span>Plate Selected · {selected.category}</span>
              <span className="font-bold">{selected.price}</span>
            </div>
            <p className="font-serif italic text-2xl font-bold text-[#1a1715] mb-1">
              {selected.title}
            </p>
            <p className="text-xs font-mono uppercase tracking-wider text-[#1a1715]/65">
              {selected.material}
            </p>
          </aside>
        </div>

        {/* Overlapping 12-column editorial grid without column overflow */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 lg:gap-8">
          {ITEMS.map((item, i) => {
            const clipId = `ed-clip-143-${(i % 4) + 1}`;
            const hovered = hoveredIdx === i;
            const isSelected = selectedIdx === i;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedIdx(i)}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                aria-pressed={isSelected}
                aria-label={`${item.title} — ${item.category} — ${item.price}`}
                className={`relative text-left bg-white/70 border transition-all duration-500 flex flex-col overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8b2635] ${item.colClass}`}
                style={{
                  clipPath: `url(#${clipId})`,
                  borderColor: isSelected || hovered ? "#8b2635" : "rgba(139, 38, 53, 0.25)",
                  transform: reducedMotion
                    ? "none"
                    : hovered
                    ? "rotate(-1deg) scale(1.02)"
                    : i % 2 === 0
                    ? "rotate(0.75deg)"
                    : "rotate(-0.6deg)",
                  boxShadow:
                    isSelected || hovered
                      ? "0 26px 52px -14px rgba(139, 38, 53, 0.2)"
                      : "0 16px 36px -12px rgba(26, 23, 21, 0.08)",
                }}
              >
                <div
                  className="relative h-44 sm:h-52 w-full transition-all duration-500"
                  style={{
                    background:
                      i % 2 === 0
                        ? "linear-gradient(135deg, #8b2635 0%, #c87a83 55%, #f6f1e7 100%)"
                        : "linear-gradient(135deg, #e7ded0 0%, #f6f1e7 60%, #ffffff 100%)",
                    filter: hovered && !reducedMotion ? "url(#ed-turbulence-143)" : "none",
                  }}
                >
                  <div
                    className="absolute bottom-4 left-5 text-xs font-extrabold tracking-[0.28em] uppercase"
                    style={{ color: i % 2 === 0 ? "#ffffff" : "#8b2635" }}
                  >
                    {item.category}
                  </div>
                  <span
                    className="absolute top-4 right-5 text-[11px] font-mono uppercase tracking-widest"
                    style={{ color: i % 2 === 0 ? "rgba(255,255,255,0.85)" : "#1a1715" }}
                  >
                    0{i + 1}
                  </span>
                </div>
                <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between w-full">
                  <div>
                    <h2 className="m-0 mb-2.5 font-serif italic font-extrabold text-2xl text-[#1a1715] tracking-tight">
                      {item.title}
                    </h2>
                    <p className="m-0 mb-5 font-serif italic text-sm sm:text-base leading-relaxed text-[#1a1715]/75">
                      {item.dek}
                    </p>
                  </div>
                  <div
                    className="mt-auto w-full border border-[#8b2635] px-4 py-2.5 text-center text-xs sm:text-sm font-extrabold uppercase tracking-[0.2em] transition-colors"
                    style={{
                      backgroundColor: isSelected ? "#8b2635" : "transparent",
                      color: isSelected ? "#f6f1e7" : "#8b2635",
                    }}
                  >
                    {item.price} · {isSelected ? "SELECTED" : "VIEW PLATE"}
                  </div>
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

export default COMP_143_EditorialBone;
