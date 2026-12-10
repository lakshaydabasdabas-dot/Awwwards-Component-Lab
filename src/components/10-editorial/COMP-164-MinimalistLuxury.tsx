import * as React from "react";
import { useInteractionMode, useScrollProgress } from "../../lib/interaction/modeContext";

/**
 * COMP-164 | Minimalist Luxury — "Editorial Bone / Burgundy"
 * Museum-grade minimalist luxury editorial (Lusion / Active Theory caliber).
 *
 * Visual world: Editorial Bone (#F6F1E7) / Burgundy (#8B2635) / Slate (#2C2A29).
 * Techniques:
 *   • Canvas 2D golden-ratio phyllotaxis dot grid with burgundy/gold drift
 *   • Generous negative space, asymmetrical editorial composition
 *   • SVG <feTurbulence> soft displacement on typographic watermark
 *   • Rich clip-path chamfered frames on luxury cards
 *   • Magnetic spring choreography on interactive buttons
 *   • High-contrast editorial hierarchy: display serif vs. micro metadata
 *   • Real prefers-reduced-motion, full keyboard ARIA, mobile 390px responsive
 * Zero-prop standalone mount — full interactive visuals mount at frame 0.
 */

export interface COMP164MinimalistLuxuryProps {
  className?: string;
  style?: React.CSSProperties;
  reducedMotion?: boolean;
}

type AtelierMaterial = "Raw Silk" | "Hand-Bound Paper" | "Editorial Bone";

const MATERIAL_SPECS: Record<
  AtelierMaterial,
  { code: string; origin: string; weight: string; note: string }
> = {
  "Raw Silk": {
    code: "AT-01 // SILK",
    origin: "Como · Unbleached Organza",
    weight: "118 GSM",
    note: "Translucent matte weave selected for tactile light diffusion and quiet drape.",
  },
  "Hand-Bound Paper": {
    code: "AT-02 // FOLIO",
    origin: "Fabriano · 100% Cotton Rag",
    weight: "310 GSM",
    note: "Deckle-edged archival stock pressed for deep letterpress blind debossing.",
  },
  "Editorial Bone": {
    code: "AT-03 // BONE",
    origin: "Limestone Pigment · Matte",
    weight: "Ref #F6F1E7",
    note: "Warm mineral neutral engineered so burgundy typography carries the entire room.",
  },
};

export function COMP164MinimalistLuxury(props: COMP164MinimalistLuxuryProps = {}) {
  // <----INSERT YOUR TYPOGRAPHY / COPY----->
  const { className, style, reducedMotion: propReducedMotion } = props;

  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const motionEnabled = !propReducedMotion && !prefersReduced;

  const sectionRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const rafRef = React.useRef<number>(0);
  const mouseRef = React.useRef({ x: -1000, y: -1000 });

  const [material, setMaterial] = React.useState<AtelierMaterial>("Raw Silk");
  const [grainMode, setGrainMode] = React.useState<boolean>(false);
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === "scroll";
  const scrollProgress = useScrollProgress(sectionRef, isScrollMode);

  React.useEffect(() => {
    if (!isScrollMode) return;
    const keys = Object.keys(MATERIAL_SPECS) as AtelierMaterial[];
    const idx = Math.min(keys.length - 1, Math.floor(scrollProgress * (keys.length - 0.001)));
    setMaterial(keys[idx]);
  }, [isScrollMode, scrollProgress]);

  // ---------- Canvas 2D golden-ratio dot grid with burgundy/gold drift ----------
  React.useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section || typeof window === "undefined") return undefined;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    let disposed = false;
    let width = 0;
    let height = 0;

    const phi = (1 + Math.sqrt(5)) / 2;
    const dotCount = motionEnabled ? 220 : 80;
    const dots: {
      x: number;
      y: number;
      ox: number;
      oy: number;
      vx: number;
      vy: number;
      r: number;
      phase: number;
      hue: number;
    }[] = [];

    const buildSpiral = () => {
      dots.length = 0;
      const spread = Math.min(width, height) * 0.036;
      const cx = width * 0.54;
      const cy = height * 0.48;
      for (let i = 0; i < dotCount; i++) {
        const angle = i * phi * 2 * Math.PI;
        const radius = Math.sqrt(i + 1) * spread;
        const ox = cx + Math.cos(angle) * radius;
        const oy = cy + Math.sin(angle) * radius;
        dots.push({
          x: ox,
          y: oy,
          ox,
          oy,
          vx: 0,
          vy: 0,
          r: 1.2 + (i % 4) * 0.55,
          phase: i * 0.25,
          hue: i % 5 === 0 ? 34 : 350, // warm gold & deep burgundy
        });
      }
    };

    const handleResize = () => {
      if (disposed) return;
      const rect = section.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildSpiral();
    };

    handleResize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(handleResize) : null;
    ro?.observe(section);
    window.addEventListener("resize", handleResize);

    const handleMove = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      mouseRef.current.x = e.clientX - rect.left;
      mouseRef.current.y = e.clientY - rect.top;
    };
    const handleLeave = () => {
      mouseRef.current.x = -1000;
      mouseRef.current.y = -1000;
    };
    section.addEventListener("pointermove", handleMove);
    section.addEventListener("pointerleave", handleLeave);

    let time = 0;
    const animate = () => {
      if (disposed) return;
      if (motionEnabled) {
        time += 0.012;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#F6F1E7";
      ctx.fillRect(0, 0, width, height);

      for (const d of dots) {
        if (motionEnabled) {
          const dx = d.x - mouseRef.current.x;
          const dy = d.y - mouseRef.current.y;
          const dist = Math.hypot(dx, dy);
          const force = Math.max(0, 175 - dist) / 175;
          if (force > 0 && dist > 0.01) {
            d.vx += (dx / dist) * force * 1.4;
            d.vy += (dy / dist) * force * 1.4;
          }
          d.vx += (d.ox - d.x) * 0.035;
          d.vy += (d.oy - d.y) * 0.035;
          d.vx *= 0.91;
          d.vy *= 0.91;
          d.x += d.vx;
          d.y += d.vy;
        }
      }

      // Delicate connecting phyllotaxis filaments
      ctx.strokeStyle = "rgba(139, 38, 53, 0.09)";
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      for (let i = 0; i < dots.length; i++) {
        const a = dots[i];
        for (let j = i + 1; j < Math.min(i + 14, dots.length); j++) {
          const b = dots[j];
          const dist = Math.hypot(b.x - a.x, b.y - a.y);
          if (dist < 95) {
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
          }
        }
      }
      ctx.stroke();

      // Golden-ratio nodes
      for (const d of dots) {
        const pulse = motionEnabled ? Math.sin(time * 1.5 + d.phase) * 0.5 + 0.5 : 0.4;
        const alpha = 0.16 + pulse * 0.28;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r * (0.85 + pulse * 0.45), 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${d.hue}, 56%, 38%, ${alpha})`;
        ctx.fill();
      }

      if (motionEnabled) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      disposed = true;
      ro?.disconnect();
      window.removeEventListener("resize", handleResize);
      section.removeEventListener("pointermove", handleMove);
      section.removeEventListener("pointerleave", handleLeave);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [motionEnabled]);

  // ---------- Scoped magnetic spring choreography ----------
  React.useEffect(() => {
    const root = sectionRef.current;
    if (!root || !motionEnabled) return undefined;

    const cleanups: Array<() => void> = [];
    const els = root.querySelectorAll("[data-comp164-magnetic]");
    els.forEach((el) => {
      const node = el as HTMLElement;
      const enter = (e: MouseEvent) => {
        const rect = node.getBoundingClientRect();
        const dx = ((e.clientX - rect.left - rect.width / 2) / Math.max(1, rect.width)) * 16;
        const dy = ((e.clientY - rect.top - rect.height / 2) / Math.max(1, rect.height)) * 16;
        node.style.transform = `translate(${dx}px, ${dy}px) scale(1.02)`;
        node.style.transition = "none";
      };
      const leave = () => {
        node.style.transform = "translate(0, 0) scale(1)";
        node.style.transition = "transform 0.55s cubic-bezier(0.23, 1, 0.32, 1)";
      };
      node.addEventListener("mousemove", enter);
      node.addEventListener("mouseleave", leave);
      cleanups.push(() => {
        node.removeEventListener("mousemove", enter);
        node.removeEventListener("mouseleave", leave);
      });
    });

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, [motionEnabled]);

  const activeSpec = MATERIAL_SPECS[material];
  const keywords = ["TEXTURE", "SILK", "PAPER", "VOID", "LIGHT", "FORM", "EDGE", "TONE", "SPACE", "HUE"];

  const scrollPct = String(Math.round(scrollProgress * 100)).padStart(2, "0");

  return (
    <section
      ref={sectionRef}
      className={[
        "relative w-full",
        isScrollMode ? "min-h-[250vh]" : "min-h-[760px] overflow-hidden",
        "bg-[#F6F1E7] text-[#2C2A29] selection:bg-[#8B2635] selection:text-[#F6F1E7]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={style}
      role="region"
      aria-label="Minimalist luxury — Editorial Bone / Burgundy visual world"
    >
      <div className={`relative w-full ${isScrollMode ? "sticky top-0 h-screen overflow-y-auto overflow-x-hidden" : ""}`}>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0 pointer-events-auto"
        aria-hidden="true"
      />

      <svg className="sr-only" aria-hidden="true">
        <defs>
          <filter id="lux-turbulence" x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence type="turbulence" baseFrequency="0.008" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="4" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      <div className="relative z-10 pointer-events-none w-full max-w-[1200px] mx-auto px-6 py-12 md:py-16">
        {/* Masthead */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-8 mb-12 md:mb-16">
          <div className="pointer-events-auto min-w-0">
            <span className="inline-block px-4 py-1.5 rounded-full border border-[#8B2635]/40 bg-[#8B2635]/8 text-[#8B2635] text-xs font-semibold tracking-[0.2em] uppercase mb-5">
              {isScrollMode ? `SCROLL ${scrollPct}% · COLLECTION 04` : "MINIMALIST LUXURY // COLLECTION 04"}
            </span>
            <h1
              className="text-[clamp(3.25rem,10.5vw,7rem)] font-[800] leading-[0.9] tracking-[-0.03em] mb-6 text-[#2C2A29] italic font-serif"
              style={grainMode ? { filter: "url(#lux-turbulence)" } : undefined}
            >
              QUIET<span className="text-[#8B2635]"> POWER</span>
            </h1>
            <p className="text-[clamp(1rem,1.5vw,1.125rem)] leading-relaxed text-[#2C2A29]/85 font-normal max-w-[44ch] font-serif">
              Less ornament, more intention. A study in restraint where every
              detail earns its place on Editorial Bone and Burgundy.
            </p>
          </div>

          <nav className="pointer-events-auto flex flex-wrap items-center gap-6 md:gap-8" aria-label="Maison navigation">
            {(Object.keys(MATERIAL_SPECS) as AtelierMaterial[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setMaterial(item)}
                className={[
                  "text-xs font-semibold tracking-widest uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F6F1E7]",
                  material === item
                    ? "text-[#8B2635] underline underline-offset-4"
                    : "text-[#2C2A29]/75 hover:text-[#8B2635]",
                ].join(" ")}
              >
                {item}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setGrainMode((prev) => !prev)}
              aria-pressed={grainMode}
              className={[
                "px-4 py-2 rounded-full text-xs font-bold tracking-widest uppercase border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635]",
                grainMode
                  ? "bg-[#8B2635] text-[#F6F1E7] border-[#8B2635]"
                  : "bg-[#F6F1E7]/90 text-[#2C2A29] border-[#2C2A29]/30 hover:border-[#8B2635]",
              ].join(" ")}
            >
              {grainMode ? "Deckle Edge: On" : "Deckle Edge: Off"}
            </button>
          </nav>
        </header>

        {/* Luxury grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Feature */}
          <article
            className="pointer-events-auto lg:col-span-7 relative overflow-hidden rounded-[2rem] border border-[#8B2635]/30 bg-[#F6F1E7]/88 backdrop-blur-sm shadow-[0_30px_60px_-20px_rgba(139,38,53,0.14)]"
            style={{ clipPath: "polygon(0 0, 100% 0, 100% 92%, 94% 100%, 0 100%)" }}
          >
            <div className="p-8 sm:p-12">
              <span className="inline-block px-4 py-1.5 rounded-full border border-[#2C2A29]/25 bg-[#2C2A29]/5 text-[#2C2A29] text-xs font-bold tracking-[0.2em] uppercase mb-6">
                {activeSpec.code}
              </span>
              <h2 className="text-[clamp(2.25rem,5.5vw,4rem)] font-[800] leading-[0.95] tracking-tight text-[#2C2A29] mb-5 italic font-serif">
                The<span className="text-[#8B2635]"> Silence</span>
              </h2>
              <p className="text-[clamp(1rem,1.4vw,1.1rem)] leading-relaxed text-[#2C2A29]/85 font-serif max-w-lg mb-6">
                {activeSpec.note}
              </p>

              <div className="grid grid-cols-2 gap-4 border-y border-[#8B2635]/20 py-4 mb-8 text-xs font-mono">
                <div>
                  <div className="text-[#2C2A29]/60 uppercase">Origin</div>
                  <div className="font-semibold text-[#2C2A29] mt-0.5">{activeSpec.origin}</div>
                </div>
                <div>
                  <div className="text-[#2C2A29]/60 uppercase">Specification</div>
                  <div className="font-semibold text-[#8B2635] mt-0.5">{activeSpec.weight}</div>
                </div>
              </div>

              <button
                type="button"
                data-comp164-magnetic
                onClick={() => {
                  const keys = Object.keys(MATERIAL_SPECS) as AtelierMaterial[];
                  const next = keys[(keys.indexOf(material) + 1) % keys.length];
                  setMaterial(next);
                }}
                className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold tracking-widest uppercase border border-[#8B2635] bg-[#8B2635] text-[#F6F1E7] hover:bg-[#2C2A29] hover:border-[#2C2A29] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F6F1E7]"
              >
                Cycle Dossier
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </article>

          {/* Side stack */}
          <div className="pointer-events-auto lg:col-span-5 flex flex-col gap-6">
            {[
              {
                mat: "Raw Silk" as AtelierMaterial,
                title: "MATERIAL",
                subtitle: "Raw silk & hand-bound paper",
                body: "Textures chosen for touch first, sight second. The quiet luxury of substance.",
              },
              {
                mat: "Editorial Bone" as AtelierMaterial,
                title: "RESTRAINT",
                subtitle: "Editorial Bone palette",
                body: "A disciplined color story that lets composition carry the emotional weight.",
              },
              {
                mat: "Hand-Bound Paper" as AtelierMaterial,
                title: "COMPOSITION",
                subtitle: "Golden-ratio phyllotaxis",
                body: "Negative space and Fibonacci geometry acting as quiet architectural structure.",
              },
            ].map((card) => {
              const isSelected = material === card.mat;
              return (
                <article
                  key={card.title}
                  className={[
                    "relative overflow-hidden rounded-[1.5rem] border backdrop-blur-sm transition-colors",
                    isSelected
                      ? "border-[#8B2635] bg-[#F6F1E7]/95 shadow-[0_20px_45px_-16px_rgba(139,38,53,0.18)]"
                      : "border-[#2C2A29]/20 bg-[#F6F1E7]/85 shadow-[0_18px_40px_-16px_rgba(44,42,41,0.1)]",
                  ].join(" ")}
                  style={{ clipPath: "polygon(0 0, 96% 0, 100% 18%, 100% 100%, 0 100%)" }}
                >
                  <div className="p-6 sm:p-7">
                    <span className="inline-block px-3 py-1 rounded-full border border-[#2C2A29]/25 bg-[#2C2A29]/5 text-[#2C2A29] text-[11px] font-bold tracking-[0.18em] uppercase mb-3">
                      {card.subtitle}
                    </span>
                    <h3 className="text-[clamp(1.35rem,3vw,1.9rem)] font-[700] leading-tight tracking-tight text-[#2C2A29] mb-2 italic font-serif">
                      {card.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#2C2A29]/80 font-serif mb-4">
                      {card.body}
                    </p>
                    <button
                      type="button"
                      data-comp164-magnetic
                      onClick={() => setMaterial(card.mat)}
                      className="inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold tracking-widest uppercase border border-[#2C2A29] bg-[#2C2A29] text-[#F6F1E7] hover:bg-[#8B2635] hover:border-[#8B2635] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635]"
                    >
                      Inspect {card.mat.split(" ")[0]}
                      <span aria-hidden="true">→</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Bottom keyword band */}
        <div className="pointer-events-auto mt-10 relative overflow-hidden rounded-[1.75rem] p-6 sm:p-8 border border-[#2C2A29]/18 bg-[#F6F1E7]/85 backdrop-blur-sm">
          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-3">
            {keywords.map((word) => (
              <div
                key={word}
                className="flex items-center justify-center h-12 rounded-xl border border-[#2C2A29]/25 bg-[#2C2A29]/5 text-[#2C2A29] font-medium tracking-widest text-xs transition-colors duration-200 hover:bg-[#8B2635] hover:text-[#F6F1E7] hover:border-[#8B2635]"
                data-comp164-magnetic
              >
                {word}
              </div>
            ))}
          </div>
        </div>

        {!motionEnabled && (
          <p className="mt-4 text-right text-xs text-[#8B2635]">
            Reduced motion — phyllotaxis drift paused.
          </p>
        )}
      </div>
      </div>
    </section>
  );
}

export default COMP164MinimalistLuxury;
