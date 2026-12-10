/**
 * COMP-053 — FashionEditorialCard
 * Tier-2 Creative Technologist & Senior UI Engineer `sub_3_w3` (Expressive Type & Grid Architect)
 *
 * High-fashion editorial — Swiss Ivory `#F5F3EE` / Vermilion `#FF3B00`.
 * Magnetic spring 3D tilt card (perspective + rotateX/rotateY) driven by pointer,
 * kinetic geometry crest, editorial serif type, interactive capsule colorway selector.
 * Zero-prop standalone mount. Full ARIA. prefers-reduced-motion aware.
 */
import {
  useRef,
  useState,
  useEffect,
  useCallback,
  type ReactElement,
} from "react";
import { useInteractionMode } from "../../lib/interaction/modeContext";

type Props = {
  className?: string;
  title?: string;
  subtitle?: string;
  price?: string;
};

// <----INSERT YOUR CARD DESIGN----->
const EDITIONS = [
  { id: "aw26", tag: "LOOK 01 · SILK GABARDINE", price: "580,00", swatch: "#1a1817", note: "Structured trench silhouette" },
  { id: "runway", tag: "LOOK 02 · VERMILION WOOL", price: "720,00", swatch: "#ff3b00", note: "Sculpted asymmetric lapel" },
  { id: "atelier", tag: "LOOK 03 · RAW ECRU LINEN", price: "490,00", swatch: "#c8b6a8", note: "Tailored studio drape" },
] as const;

// <----INSERT YOUR CARD DESIGN----->
export function COMP_053_FashionEditorialCard({
  className = "",
  title = "MAISON OBYST",
  subtitle = "Autumn-Winter 2026 Capsule",
  price,
}: Props): ReactElement {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === "scroll";

  const scrollOuterRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const lastScrollIdxRef = useRef(-1);
  const [rotation, setRotation] = useState({ x: 0, y: 0, glowX: 50, glowY: 50 });
  const [editionIdx, setEditionIdx] = useState(0);
  const [bagged, setBagged] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!isScrollMode) {
      lastScrollIdxRef.current = -1;
      setScrollProgress(0);
      return;
    }

    const outer = scrollOuterRef.current;
    if (!outer) return;

    const findScrollAncestor = (el: HTMLElement): HTMLElement | null => {
      const marked = el.closest('[data-showcase-scroll-stage="true"]');
      if (marked instanceof HTMLElement) return marked;
      let p = el.parentElement;
      while (p && p !== document.body && p !== document.documentElement) {
        const oy = window.getComputedStyle(p).overflowY;
        if (oy === "auto" || oy === "scroll") return p;
        p = p.parentElement;
      }
      return null;
    };

    const scrollAncestor = findScrollAncestor(outer);
    let disposed = false;
    let rafSync = 0;
    let currentProgress = 0;

    const applyProgress = (next: number) => {
      if (disposed) return;
      const clamped = Math.min(1, Math.max(0, next));
      if (Math.abs(clamped - currentProgress) >= 0.001 || clamped === 0 || clamped === 1) {
        currentProgress = clamped;
        setScrollProgress(clamped);
      }
      const idx = Math.min(EDITIONS.length - 1, Math.max(0, Math.round(clamped * (EDITIONS.length - 1))));
      if (idx !== lastScrollIdxRef.current) {
        lastScrollIdxRef.current = idx;
        setEditionIdx(idx);
      }
    };

    const measure = () => {
      if (disposed) return;
      let next = 0;
      if (scrollAncestor) {
        const max = scrollAncestor.scrollHeight - scrollAncestor.clientHeight;
        if (max > 1) next = scrollAncestor.scrollTop / max;
      } else {
        const rect = outer.getBoundingClientRect();
        const span = rect.height - window.innerHeight;
        if (span > 1) {
          next = -rect.top / span;
        } else {
          const doc = document.documentElement;
          const docMax = doc.scrollHeight - window.innerHeight;
          next = docMax > 1 ? (window.scrollY || doc.scrollTop) / docMax : 0;
        }
      }
      applyProgress(next);
    };

    const scheduleMeasure = () => {
      if (disposed || rafSync) return;
      rafSync = requestAnimationFrame(() => {
        rafSync = 0;
        measure();
      });
    };

    const onWheel = (e: WheelEvent) => {
      const maxAncestor = scrollAncestor ? scrollAncestor.scrollHeight - scrollAncestor.clientHeight : 0;
      const docMax = document.documentElement.scrollHeight - window.innerHeight;
      if (maxAncestor <= 1 && docMax <= 1) {
        applyProgress(currentProgress + e.deltaY * 0.0008);
      } else {
        scheduleMeasure();
      }
    };

    measure();
    scrollAncestor?.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", scheduleMeasure, { passive: true });
    outer.addEventListener("wheel", onWheel, { passive: true });

    return () => {
      disposed = true;
      cancelAnimationFrame(rafSync);
      scrollAncestor?.removeEventListener("scroll", measure);
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", scheduleMeasure);
      outer.removeEventListener("wheel", onWheel);
    };
  }, [isScrollMode]);

  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (reducedMotion) return;
      const card = cardRef.current;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / (rect.width || 1);
      const ny = (event.clientY - rect.top) / (rect.height || 1);
      const dx = (nx - 0.5) * 2;
      const dy = (ny - 0.5) * 2;
      setRotation({
        x: Math.max(-10, Math.min(10, -dy * 9)),
        y: Math.max(-10, Math.min(10, dx * 9)),
        glowX: nx * 100,
        glowY: ny * 100,
      });
    },
    [reducedMotion]
  );

  const onPointerLeave = useCallback(() => {
    setRotation({ x: 0, y: 0, glowX: 50, glowY: 50 });
  }, []);

  const currentEdition = EDITIONS[editionIdx];
  const displayPrice = editionIdx === 0 && price ? price : currentEdition.price;
  const scrollPct = Math.round(scrollProgress * 100);
  const activeFocus = scrollProgress * (EDITIONS.length - 1);

  if (isScrollMode) {
    return (
      <section
        ref={scrollOuterRef}
        className={[
          "relative w-full min-h-[250vh] overflow-x-clip bg-[#f5f3ee] text-[#1a1817]",
          className,
        ]
          .join(" ")
          .trim()}
        role="region"
        aria-label="High-fashion editorial lookbook deck — scroll-fanned capsule plates"
        tabIndex={0}
      >
        <div className="sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col items-center justify-between px-4 sm:px-8 py-6 sm:py-8">
          {/* Editorial runway framing rails & parallax glow */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
            <div
              className="absolute left-1/2 top-1/2 w-[560px] h-[560px] rounded-full bg-[#ff3b00]/14 blur-[110px]"
              style={{
                opacity: reducedMotion ? 0.35 : 0.85,
                transform: `translate(-50%, calc(-50% + ${reducedMotion ? 0 : (0.5 - scrollProgress) * 90}px))`,
              }}
            />
          </div>

          <div className="relative z-20 w-full max-w-5xl flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono uppercase tracking-[0.26em] text-[#5c5046] border-b border-[#1a1817]/10 pb-3">
            <span>PARIS // RUNWAY ARCHIVE</span>
            <div className="flex items-center gap-3">
              <span className="text-[#1a1817] font-bold">
                SCROLL · {String(scrollPct).padStart(2, "0")}%
              </span>
              <span className="w-20 h-[2px] bg-[#1a1817]/15 overflow-hidden" aria-hidden="true">
                <span className="block h-full bg-[#ff3b00]" style={{ width: `${scrollPct}%` }} />
              </span>
              <span className="text-[#ff3b00] font-bold">
                LOOK 0{editionIdx + 1}/0{EDITIONS.length}
              </span>
            </div>
          </div>

          {/* Fanned 3D lookbook deck */}
          <div className="relative z-10 w-full max-w-md h-[420px] sm:h-[440px] flex items-center justify-center my-auto">
            {EDITIONS.map((ed, idx) => {
              const offset = idx - activeFocus;
              const absOff = Math.abs(offset);
              const isFront = idx === editionIdx;
              const edPrice = idx === 0 && price ? price : ed.price;
              const glowX = 20 + scrollProgress * 60;
              const glowY = 30 + Math.sin(scrollProgress * Math.PI) * 40;
              const cardTransform = reducedMotion
                ? `translate3d(calc(${offset.toFixed(3)} * clamp(20px, 6vw, 84px)), ${(offset * 10).toFixed(1)}px, 0) scale(${Math.max(0.86, 1 - absOff * 0.06).toFixed(3)})`
                : `perspective(1100px) translate3d(calc(${offset.toFixed(3)} * clamp(28px, 8vw, 118px)), ${(offset * 22).toFixed(1)}px, ${(-absOff * 95).toFixed(1)}px) rotateY(${(-offset * 11).toFixed(2)}deg) rotateZ(${(offset * 4.5).toFixed(2)}deg) scale(${Math.max(0.82, 1 - absOff * 0.08).toFixed(3)})`;

              return (
                <article
                  key={ed.id}
                  onClick={() => setEditionIdx(idx)}
                  aria-roledescription="card"
                  style={{
                    transform: cardTransform,
                    opacity: Math.max(0.45, 1 - absOff * 0.25),
                    zIndex: 30 - Math.round(absOff * 10),
                    backgroundImage: `radial-gradient(circle at ${glowX}% ${glowY}%, rgba(255,59,0,0.09), transparent 55%)`,
                    transition: reducedMotion ? "none" : "transform 110ms ease-out, opacity 150ms ease-out",
                  }}
                  className={`absolute inset-x-0 rounded-[28px] border bg-[#faf8f4] p-7 sm:p-8 cursor-pointer will-change-transform ${
                    isFront
                      ? "border-[#ff3b00]/75 shadow-[0_32px_70px_-20px_rgba(200,90,50,0.24)]"
                      : "border-[#c8b6a8]/70 shadow-[0_20px_44px_-18px_rgba(26,24,23,0.14)]"
                  }`}
                >
                  <div className="flex items-center justify-between mb-5">
                    <span className="text-[11px] font-mono text-[#ff3b00] tracking-[0.22em] uppercase font-bold">
                      maison · obyst
                    </span>

                    <div
                      className="w-10 h-10 pointer-events-none"
                      aria-hidden="true"
                      style={{
                        transform: `rotate(${reducedMotion ? 0 : (offset * 35 + scrollProgress * 90).toFixed(1)}deg)`,
                      }}
                    >
                      <svg className="w-full h-full block" viewBox="0 0 100 100">
                        <path d="M 50 8 L 92 88 L 8 88 Z" fill="none" stroke="#ff3b00" strokeWidth="4" />
                        <circle cx="50" cy="60" r="10" fill={ed.swatch} />
                      </svg>
                    </div>
                  </div>

                  <h3 className="font-serif text-[clamp(1.85rem,4vw,2.65rem)] font-black tracking-tighter leading-[0.95] text-[#1a1817] mb-1.5">
                    {title}
                  </h3>
                  <p className="font-sans text-sm leading-relaxed text-[#4a4038] mb-4">
                    {subtitle}
                  </p>

                  <div className="mb-5 p-3.5 rounded-2xl bg-[#f5f3ee] border border-[#c8b6a8]/45">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-[#6e6258] font-semibold">
                        {ed.tag}
                      </span>
                      <span className="text-[10px] font-mono text-[#ff3b00]">0{idx + 1}/03</span>
                    </div>
                    <p className="text-xs text-[#4a4038] mb-2.5">{ed.note}</p>
                    <div className="flex items-center gap-2.5">
                      {EDITIONS.map((sw, sIdx) => (
                        <button
                          key={sw.id}
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            setEditionIdx(sIdx);
                            setBagged(false);
                          }}
                          aria-label={`Select ${sw.tag}`}
                          className={`w-5 h-5 rounded-full border-2 transition-transform cursor-pointer ${
                            editionIdx === sIdx
                              ? "scale-110 border-[#ff3b00]"
                              : "border-[#c8b6a8] opacity-70 hover:opacity-100"
                          }`}
                          style={{ backgroundColor: sw.swatch }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#c8b6a8]/50 flex items-center justify-between gap-4">
                    <div className="flex items-baseline gap-2">
                      <span
                        className="font-serif text-[clamp(1.4rem,2.8vw,1.9rem)] font-black text-[#ff3b00] leading-none"
                        aria-label={`Price ${edPrice}`}
                      >
                        {edPrice}
                      </span>
                      <span className="text-[11px] font-sans text-[#6e6258] tracking-wider uppercase">
                        EUR · incl. tax
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        setEditionIdx(idx);
                        setBagged((b) => !b);
                      }}
                      className={`px-4 py-2 rounded-full border font-bold text-xs tracking-widest uppercase transition-all duration-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#ff3b00]/40 ${
                        bagged && isFront
                          ? "bg-[#1a1817] border-[#1a1817] text-[#f5f3ee]"
                          : "border-[#ff3b00] bg-transparent text-[#ff3b00] hover:bg-[#ff3b00] hover:text-[#f5f3ee]"
                      }`}
                      aria-label={bagged && isFront ? "Saved to lookbook" : "Select look"}
                    >
                      {bagged && isFront ? "SAVED ✓" : "SELECT →"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <div
            className="relative z-20 text-[11px] font-mono text-[#6e6258] tracking-widest uppercase text-center"
            aria-hidden="true"
          >
            Scroll-Fanned Lookbook · 3D Perspective Depth · Vermilion Rail
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      className={[
        "relative w-full min-h-[680px] flex flex-col items-center justify-center px-6 py-12 overflow-hidden bg-[#f5f3ee] text-[#1a1817]",
        className,
      ]
        .join(" ")
        .trim()}
      role="region"
      aria-label="High-fashion editorial card — magnetic spring tilt with vermilion accent rail"
      tabIndex={0}
    >
      {/* Editorial runway framing rails */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] rounded-full bg-[#ff3b00]/12 blur-[110px]"
          style={{ opacity: reducedMotion ? 0.35 : 0.85 }}
        />
        <div className="absolute inset-x-8 top-8 flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.28em] text-[#5c5046]">
          <span>PARIS // RUNWAY ARCHIVE</span>
          <span>AW26 CAPSULE</span>
        </div>
        <div className="absolute inset-x-8 top-14 h-px bg-[#1a1817]/10" />
      </div>

      {/* Magnetic 3D editorial card */}
      <div
        ref={cardRef}
        className="relative z-10 w-full max-w-md rounded-[28px] border border-[#c8b6a8]/70 bg-[#faf8f4] shadow-[0_32px_70px_-20px_rgba(200,90,50,0.18)] transition-transform duration-200 ease-out will-change-transform p-8 sm:p-10"
        style={{
          transform: `perspective(950px) rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`,
          backgroundImage: `radial-gradient(circle at ${rotation.glowX}% ${rotation.glowY}%, rgba(255,59,0,0.08), transparent 55%)`,
        }}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        aria-roledescription="card"
      >
        {/* Top bar with clear non-overlapping kinetic vermilion triangle crest */}
        <div className="flex items-center justify-between mb-6">
          <span className="text-[11px] font-mono text-[#ff3b00] tracking-[0.22em] uppercase font-bold">
            maison · obyst
          </span>

          <div
            className="w-11 h-11 pointer-events-none transition-transform duration-200"
            aria-hidden="true"
            style={{
              transform: `rotate(${reducedMotion ? 0 : rotation.y * 2}deg)`,
            }}
          >
            <svg className="w-full h-full block" viewBox="0 0 100 100">
              <path
                d="M 50 8 L 92 88 L 8 88 Z"
                fill="none"
                stroke="#ff3b00"
                strokeWidth="4"
              />
              <circle cx="50" cy="60" r="10" fill={currentEdition.swatch} />
            </svg>
          </div>
        </div>

        <h3
          className="font-serif text-[clamp(2rem,4.5vw,2.9rem)] font-black tracking-tighter leading-[0.95] text-[#1a1817] mb-2"
          aria-live="polite"
        >
          {title}
        </h3>

        <p className="font-sans text-sm sm:text-base leading-relaxed text-[#4a4038] mb-5">
          {subtitle}
        </p>

        {/* Capsule look selector */}
        <div className="mb-6 p-3.5 rounded-2xl bg-[#f5f3ee] border border-[#c8b6a8]/45">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#6e6258] font-semibold">
              {currentEdition.tag}
            </span>
            <span className="text-[10px] font-mono text-[#ff3b00]">0{editionIdx + 1}/03</span>
          </div>
          <p className="text-xs text-[#4a4038] mb-3">{currentEdition.note}</p>
          <div className="flex items-center gap-2.5">
            {EDITIONS.map((ed, idx) => (
              <button
                key={ed.id}
                type="button"
                onClick={() => {
                  setEditionIdx(idx);
                  setBagged(false);
                }}
                aria-label={`Select ${ed.tag}`}
                className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                  editionIdx === idx
                    ? "scale-110 border-[#ff3b00]"
                    : "border-[#c8b6a8] opacity-70 hover:opacity-100"
                }`}
                style={{ backgroundColor: ed.swatch }}
              />
            ))}
          </div>
        </div>

        <div className="pt-5 border-t border-[#c8b6a8]/50 flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-2.5">
            <span
              className="font-serif text-[clamp(1.5rem,3vw,2.1rem)] font-black text-[#ff3b00] leading-none"
              aria-label={`Price ${displayPrice}`}
            >
              {displayPrice}
            </span>
            <span className="text-[11px] font-sans text-[#6e6258] tracking-wider uppercase">
              EUR · incl. tax
            </span>
          </div>

          <button
            type="button"
            onClick={() => setBagged((b) => !b)}
            className={`px-4 py-2.5 rounded-full border font-bold text-xs tracking-widest uppercase transition-all duration-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#ff3b00]/40 ${
              bagged
                ? "bg-[#1a1817] border-[#1a1817] text-[#f5f3ee]"
                : "border-[#ff3b00] bg-transparent text-[#ff3b00] hover:bg-[#ff3b00] hover:text-[#f5f3ee]"
            }`}
            aria-label={bagged ? "Saved to lookbook" : "Select look"}
          >
            {bagged ? "SAVED ✓" : "SELECT →"}
          </button>
        </div>
      </div>

      <div
        className="relative z-10 mt-8 text-[11px] font-mono text-[#6e6258] tracking-widest uppercase text-center"
        aria-hidden="true"
      >
        Magnetic Spring · 3D Perspective Tilt · Vermilion Rail · Editorial Serif
      </div>
    </section>
  );
}

export default COMP_053_FashionEditorialCard;
