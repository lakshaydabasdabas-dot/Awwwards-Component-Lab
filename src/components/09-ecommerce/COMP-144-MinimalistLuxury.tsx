import * as React from "react";
import { useInteractionMode, useScrollProgress } from "../../lib/interaction/modeContext";

/**
 * COMP-144 — Minimalist Luxury
 * Quiet luxury gallery for luxury e-commerce.
 * Bauhaus Cream (#FFFDF7) / Cobalt (#2563EB) world.
 *
 * Features:
 * - Canvas 2D luminous cobalt aura orbs + subtle kinetic contour rings
 * - Iridescent fresnel gradient cards with responsive grid & interactive quick-inspector
 * - Cobalt accent on Bauhaus Cream with WCAG AA ink contrast
 * - Full keyboard ARIA navigation, prefers-reduced-motion support
 * - Zero-prop standalone mount, rich defaults
 */

interface LuxuryItemProps {
  id: string;
  title: string;
  dek: string;
  price: string;
  origin: string;
  accent: string;
}

// <----INSERT YOUR FORM INPUTS----->
const ITEMS: LuxuryItemProps[] = [
  {
    id: "lume",
    title: "Lume Vessel",
    dek: "Hand-blown borosilicate glass with a translucent smoked finish.",
    price: "€980",
    origin: "Murano · Limited 40",
    accent: "#2563eb",
  },
  {
    id: "form",
    title: "Form Object",
    dek: "Solid Roman travertine sculpted with a quiet honed architectural face.",
    price: "€1,600",
    origin: "Tivoli · Numbered",
    accent: "#2563eb",
  },
  {
    id: "silence",
    title: "Silence Clock",
    dek: "Brushed steel precision sweep mechanism with cream kiln enamel dial.",
    price: "€3,400",
    origin: "Biel · Edition 15",
    accent: "#2563eb",
  },
  {
    id: "quiet",
    title: "Quiet Lamp",
    dek: "Mouth-blown opaline glass diffuser seated on a turned European oak base.",
    price: "€2,100",
    origin: "Copenhagen · 2025",
    accent: "#2563eb",
  },
];

export function COMP_144_MinimalistLuxury(): React.JSX.Element {
  const containerRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const pointerTargetRef = React.useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = React.useRef({ x: 0.5, y: 0.5 });
  const [selectedIdx, setSelectedIdx] = React.useState<number>(0);
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === "scroll";
  const scrollProgress = useScrollProgress(containerRef, isScrollMode);
  const scrollRef = React.useRef(0);
  const isScrollRef = React.useRef(isScrollMode);
  scrollRef.current = scrollProgress;
  isScrollRef.current = isScrollMode;

  React.useEffect(() => {
    if (!isScrollMode) return;
    setSelectedIdx(Math.min(ITEMS.length - 1, Math.floor(scrollProgress * (ITEMS.length - 0.001))));
  }, [isScrollMode, scrollProgress]);
  const [reduced, setReduced] = React.useState<boolean>(() =>
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );

  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const updatePointer = React.useCallback((clientX: number, clientY: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  }, []);

  const clearPointer = React.useCallback(() => {
    pointerTargetRef.current.active = false;
  }, []);

  React.useEffect(() => {
    if (reduced) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    let disposed = false;
    let rafId = 0;
    let width = 0;
    let height = 0;

    const dots = Array.from({ length: 16 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.0005,
      vy: (Math.random() - 0.5) * 0.0005,
      r: 140 + Math.random() * 220,
      a: 0.04 + Math.random() * 0.05,
    }));

    function resize() {
      if (disposed || !canvas) return;
      const rect = canvas.parentElement?.getBoundingClientRect() || canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);
    window.addEventListener("resize", resize);
    resize();

    let t = 0;
    const loop = () => {
      if (disposed) return;
      t += 0.012;
      ctx.clearRect(0, 0, width, height);

      const pTarget = pointerTargetRef.current;
      const pSmooth = smoothPointerRef.current;
      const tx = pTarget.active ? pTarget.x : 0.5;
      const ty = pTarget.active ? pTarget.y : 0.5;
      pSmooth.x += (tx - pSmooth.x) * 0.06;
      pSmooth.y += (ty - pSmooth.y) * 0.06;
      const ox = isScrollRef.current ? Math.sin(scrollRef.current * Math.PI * 2) * 0.35 : pSmooth.x - 0.5;
      const oy = isScrollRef.current ? (scrollRef.current - 0.5) * 0.5 : pSmooth.y - 0.5;

      for (const d of dots) {
        d.x += d.vx;
        d.y += d.vy;
        if (pTarget.active) {
          d.x += (pSmooth.x - d.x) * 0.002;
          d.y += (pSmooth.y - d.y) * 0.002;
        }
        if (d.x < 0 || d.x > 1) d.vx *= -1;
        if (d.y < 0 || d.y > 1) d.vy *= -1;
        const cx = (d.x + ox * 0.05) * width;
        const cy = (d.y + oy * 0.05 + Math.sin(t * 0.5 + d.x * 3) * 0.05) * height;
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, d.r);
        grad.addColorStop(0, `rgba(37, 99, 235, ${d.a})`);
        grad.addColorStop(1, "rgba(37, 99, 235, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (pTarget.active) {
        const px = pSmooth.x * width;
        const py = pSmooth.y * height;
        const cursorAura = ctx.createRadialGradient(px, py, 0, px, py, 240);
        cursorAura.addColorStop(0, "rgba(37, 99, 235, 0.12)");
        cursorAura.addColorStop(1, "rgba(37, 99, 235, 0)");
        ctx.fillStyle = cursorAura;
        ctx.beginPath();
        ctx.arc(px, py, 240, 0, Math.PI * 2);
        ctx.fill();
      }

      // Delicate Bauhaus contour arcs
      ctx.strokeStyle = "rgba(37, 99, 235, 0.09)";
      ctx.lineWidth = 1;
      for (let ring = 0; ring < 3; ring++) {
        ctx.beginPath();
        const r = Math.min(width, height) * (0.28 + ring * 0.14);
        ctx.arc(
          width * 0.78 + Math.cos(t * 0.4 + ring) * 16 - ox * (26 + ring * 12),
          height * 0.24 + Math.sin(t * 0.3 + ring) * 12 - oy * (20 + ring * 10),
          r,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }

      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, [reduced]);

  const activeItem = ITEMS[selectedIdx] ?? ITEMS[0];

  const scrollPct = String(Math.round(scrollProgress * 100)).padStart(2, "0");

  return (
    <section
      ref={containerRef}
      onPointerMove={isScrollMode ? undefined : (e) => updatePointer(e.clientX, e.clientY)}
      onMouseMove={isScrollMode ? undefined : (e) => updatePointer(e.clientX, e.clientY)}
      onPointerLeave={isScrollMode ? undefined : clearPointer}
      onMouseLeave={isScrollMode ? undefined : clearPointer}
      className={`relative w-full bg-[#fffdf7] text-[#141414] ${isScrollMode ? "min-h-[250vh]" : "min-h-[780px] overflow-hidden"}`}
      aria-label="Minimalist luxury gallery"
      role="region"
    >
      <div className={`relative w-full ${isScrollMode ? "sticky top-0 h-screen overflow-y-auto overflow-x-hidden" : ""}`}>
      {/* Keep canvas z-0 without pointer-events-none so canvas stays directly visible in layout */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0"
        style={{ display: reduced ? "none" : "block" }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-[1240px] px-6 py-12 sm:px-10 md:px-14 md:py-16 pointer-events-none">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between mb-12">
          <div>
            <span className="block text-xs sm:text-sm font-semibold tracking-[0.42em] uppercase text-[#1d4ed8] mb-4">
              {isScrollMode ? `SCROLL · ${scrollPct}% · MINIMALIST LUXURY` : "MINIMALIST LUXURY"}
            </span>
            <h1
              className="m-0 mb-4 font-serif font-light text-[#141414]"
              style={{
                fontSize: "clamp(2.5rem, 7.5vw, 5.5rem)",
                lineHeight: 1.02,
                letterSpacing: "-0.03em",
              }}
            >
              Quiet objects
            </h1>
            <p className="m-0 text-base sm:text-lg leading-relaxed text-[#141414]/70 max-w-[560px]">
              Stripped to the essential. Nothing to prove, everything to hold.
            </p>
          </div>

          <div className="pointer-events-auto border border-[#141414]/15 bg-white/85 px-6 py-4 backdrop-blur-sm min-w-[260px]">
            <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.2em] text-[#1d4ed8] mb-1">
              <span>Curated Piece</span>
              <span>{activeItem.price}</span>
            </div>
            <p className="font-serif text-xl text-[#141414] m-0">{activeItem.title}</p>
            <p className="text-xs font-mono text-[#141414]/60 m-0 mt-1">{activeItem.origin}</p>
          </div>
        </div>

        {/* Kinetic card grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-10">
          {ITEMS.map((item, i) => {
            const phase = i * 1.7;
            const isSelected = selectedIdx === i;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedIdx(i)}
                aria-pressed={isSelected}
                aria-label={`${item.title} — ${item.price}`}
                className="pointer-events-auto group relative text-left bg-white/80 overflow-hidden flex flex-col transition-all duration-500 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8] hover:-translate-y-1.5"
                style={{
                  border: isSelected
                    ? "1.5px solid #2563eb"
                    : "1px solid rgba(20, 20, 20, 0.12)",
                  boxShadow: isSelected
                    ? "0 28px 56px -18px rgba(37, 99, 235, 0.2)"
                    : "0 18px 36px -12px rgba(20, 20, 20, 0.06)",
                }}
              >
                <div
                  className="relative h-44 sm:h-52 w-full overflow-hidden"
                  style={{
                    background: `linear-gradient(135deg, rgba(37,99,235,0.16) 0%, rgba(255,255,255,0.75) 55%, rgba(37,99,235,0.08) 100%)`,
                  }}
                >
                  <div
                    className="absolute inset-0 transition-transform duration-700 group-hover:scale-110"
                    style={{
                      background:
                        "radial-gradient(circle at 30% 30%, rgba(255,255,255,0.85) 0%, rgba(37,99,235,0.14) 55%, transparent 100%)",
                      transform: reduced
                        ? "none"
                        : `rotate(${Math.sin(phase) * 4}deg) translate(${Math.cos(phase) * 8}px, ${Math.sin(phase * 0.7) * 6}px)`,
                    }}
                    aria-hidden="true"
                  />
                  <div className="absolute bottom-4 left-5 text-xs font-extrabold tracking-[0.28em] uppercase text-[#1d4ed8]">
                    OBJECT 0{i + 1}
                  </div>
                  <div className="absolute top-4 right-5 text-[11px] font-mono uppercase tracking-wider text-[#141414]/65">
                    {item.origin}
                  </div>
                </div>
                <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between w-full">
                  <div>
                    <h2 className="m-0 mb-2 font-serif text-2xl font-normal tracking-tight text-[#141414]">
                      {item.title}
                    </h2>
                    <p className="m-0 mb-5 text-sm sm:text-base leading-relaxed text-[#141414]/70">
                      {item.dek}
                    </p>
                  </div>
                  <div className="flex items-center justify-between w-full border-t border-black/10 pt-3">
                    <span className="font-semibold tracking-wider text-base text-[#1d4ed8]">
                      {item.price}
                    </span>
                    <span className="text-xs font-mono uppercase tracking-widest text-[#141414]/70">
                      {isSelected ? "SELECTED" : "INSPECT →"}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
      </div>
    </section>
  );
}

export default COMP_144_MinimalistLuxury;
