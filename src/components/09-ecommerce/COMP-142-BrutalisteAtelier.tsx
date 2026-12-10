import * as React from "react";
import { useInteractionMode, useScrollProgress } from "../../lib/interaction/modeContext";

/**
 * COMP-142 — Brutaliste Atelier
 * Neo-brutalist showcase for luxury e-commerce.
 * Mineral Stone (#EAE8E3) / Cinnabar (#C85A32) world.
 *
 * Features:
 * - 4px solid borders, offset drop-shadows (10px 10px 0 0)
 * - Canvas 2D verlet-style particle mesh with mouse-repulsion springs + distance-based connections
 * - Tactile press-and-release feedback + active cart selection bar
 * - Full keyboard ARIA navigation, prefers-reduced-motion support
 * - Zero-prop standalone mount, rich defaults
 */

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

// <----INSERT YOUR CARD DESIGN----->
const PRODUCTS = [
  {
    id: "monolith",
    title: "Monolith Chair",
    material: "Cast Concrete · Oxidised Steel",
    price: "€2,900",
    desc: "Cast concrete and steel. Brutalist proportion, refined architectural finish.",
  },
  {
    id: "brut-table",
    title: "Brut Table",
    material: "Raw Oak · Forged Iron",
    price: "€4,100",
    desc: "Raw oak slab on oxidised steel legs with exposed joinery tolerances.",
  },
  {
    id: "raw-lamp",
    title: "Raw Lamp",
    material: "Poured Aluminium · Tungsten",
    price: "€780",
    desc: "Exposed filament, poured aluminium housing with knurled dimmer collar.",
  },
  {
    id: "concrete-vessel",
    title: "Concrete Vessel",
    material: "Hand-Formed Aggregate",
    price: "€450",
    desc: "Hand-formed concrete, matte mineral sealant, monolithic base weight.",
  },
];

export function COMP_142_BrutalisteAtelier(): React.JSX.Element {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === "scroll";
  const scrollWrapRef = React.useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const mouseRef = React.useRef({ x: 0, y: 0, active: false });
  const [pressedIdx, setPressedIdx] = React.useState<number | null>(null);
  const [selectedIdx, setSelectedIdx] = React.useState<number>(0);

  React.useEffect(() => {
    if (!isScrollMode) return;
    setSelectedIdx(Math.min(PRODUCTS.length - 1, Math.floor(scrollProgress * PRODUCTS.length)));
  }, [isScrollMode, scrollProgress]);
  const [bagCount, setBagCount] = React.useState<number>(1);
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
    const particles: Particle[] = [];
    const PARTICLE_COUNT = 46;
    const CONNECT_DIST = 175;

    function initParticles() {
      particles.length = 0;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        particles.push({
          x: Math.random() * Math.max(width, 320),
          y: Math.random() * Math.max(height, 320),
          vx: (Math.random() - 0.5) * 0.75,
          vy: (Math.random() - 0.5) * 0.75,
          radius: 2 + Math.random() * 2.5,
        });
      }
    }

    function resize() {
      if (disposed || !canvas) return;
      const parent = canvas.parentElement;
      const rect = parent ? parent.getBoundingClientRect() : canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (particles.length === 0) initParticles();
    }

    resize();

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);
    window.addEventListener("resize", resize);

    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current.x = e.clientX - rect.left;
      mouseRef.current.y = e.clientY - rect.top;
      mouseRef.current.active = true;
    };
    const onLeave = () => {
      mouseRef.current.active = false;
    };
    const host = canvas.parentElement ?? canvas;
    host.addEventListener("mousemove", onMove as EventListener);
    host.addEventListener("mouseleave", onLeave);

    const tick = () => {
      if (disposed) return;
      ctx.clearRect(0, 0, width, height);

      // Draw structural distance connections
      ctx.strokeStyle = "rgba(180, 74, 40, 0.28)";
      ctx.lineWidth = 1.1;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const d = Math.hypot(dx, dy);
          if (d < CONNECT_DIST) {
            ctx.globalAlpha = (1 - d / CONNECT_DIST) * 0.65;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      // Reset alpha before drawing particle nodes
      ctx.globalAlpha = 0.85;
      for (const p of particles) {
        if (mouseRef.current.active) {
          const dx = p.x - mouseRef.current.x;
          const dy = p.y - mouseRef.current.y;
          const d = Math.hypot(dx, dy);
          if (d > 0.001 && d < 180) {
            const force = (180 - d) / 180;
            p.vx += (dx / d) * force * 0.9;
            p.vy += (dy / d) * force * 0.9;
          }
        }

        p.vx *= 0.95;
        p.vy *= 0.95;
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0) {
          p.x = 0;
          p.vx *= -1;
        } else if (p.x > width) {
          p.x = width;
          p.vx *= -1;
        }
        if (p.y < 0) {
          p.y = 0;
          p.vy *= -1;
        } else if (p.y > height) {
          p.y = height;
          p.vy *= -1;
        }

        ctx.fillStyle = "#b44a28";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      host.removeEventListener("mousemove", onMove as EventListener);
      host.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("resize", resize);
    };
  }, [reduced]);

  const activeProduct = PRODUCTS[selectedIdx] ?? PRODUCTS[0];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? "relative w-full min-h-[250vh] overflow-x-clip bg-[#eae8e3]" : "relative w-full"}
    >
    <section
      className={
        isScrollMode
          ? "sticky top-0 min-h-[calc(100vh-5.5rem)] w-full bg-[#eae8e3] text-[#141413] overflow-hidden"
          : "relative w-full min-h-[780px] bg-[#eae8e3] text-[#141413] overflow-hidden"
      }
      aria-label="Neo-brutalist product showcase"
      role="region"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0"
        style={{ display: reduced ? "none" : "block" }}
        aria-hidden="true"
      />
      {reduced && (
        <div
          className="absolute inset-0 z-0"
          style={{
            background: "linear-gradient(180deg, rgba(200,90,50,0.08) 0%, rgba(234,232,227,1) 100%)",
          }}
          aria-hidden="true"
        />
      )}

      <div className="relative z-10 mx-auto max-w-[1200px] px-6 py-12 sm:px-10 md:px-16 pointer-events-none">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="block text-xs sm:text-sm font-extrabold tracking-[0.42em] uppercase text-[#a3401f] mb-4">
              {isScrollMode
                ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, "0")}% · BRUTALISTE ATELIER`
                : "BRUTALISTE ATELIER"}
            </span>
            <h1
              className="m-0 inline-block border-4 border-[#141413] bg-[#eae8e3] px-6 py-4 font-serif font-black uppercase text-[#141413]"
              style={{
                fontSize: "clamp(2.5rem, 8vw, 5.25rem)",
                lineHeight: 0.98,
                letterSpacing: "-0.04em",
                boxShadow: "12px 12px 0 0 #141413",
              }}
            >
              Raw.
              <br />
              Form.
            </h1>
          </div>

          {/* Tactile brutalist order bar */}
          <div
            className="pointer-events-auto border-4 border-[#141413] bg-white px-5 py-4 flex flex-col gap-2 max-w-sm"
            style={{ boxShadow: "8px 8px 0 0 #141413" }}
          >
            <div className="flex items-center justify-between gap-4">
              <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#a3401f]">
                Selected Edition
              </span>
              <span className="text-xs font-mono font-bold bg-[#141413] text-white px-2 py-0.5">
                BAG ({bagCount})
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-black uppercase text-base text-[#141413]">
                {activeProduct.title}
              </span>
              <span className="font-mono font-black text-sm text-[#141413]">
                {activeProduct.price}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setBagCount((c) => c + 1)}
              className="mt-1 border-2 border-[#141413] bg-[#c85a32] px-4 py-2 text-xs font-black uppercase tracking-widest text-white transition-transform active:translate-x-0.5 active:translate-y-0.5 hover:bg-[#141413] cursor-pointer"
            >
              Reserve Piece +
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-7 md:gap-10 mt-12">
          {PRODUCTS.map((p, i) => {
            const pressed = pressedIdx === i;
            const selected = selectedIdx === i;
            return (
              <button
                key={p.id}
                type="button"
                onMouseDown={() => setPressedIdx(i)}
                onMouseUp={() => setPressedIdx(null)}
                onMouseLeave={() => setPressedIdx(null)}
                onClick={() => setSelectedIdx(i)}
                aria-pressed={selected}
                aria-label={`${p.title} — ${p.price}`}
                className="pointer-events-auto relative text-left border-4 border-[#141413] bg-white overflow-hidden flex flex-col transition-all duration-100 cursor-pointer focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#c85a32]"
                style={{
                  boxShadow: pressed
                    ? "5px 5px 0 0 #141413"
                    : selected
                    ? "12px 12px 0 0 #c85a32"
                    : "12px 12px 0 0 #141413",
                  transform: pressed ? "translate(4px, 4px)" : "translate(0, 0)",
                }}
              >
                <div
                  className="relative h-44 sm:h-52 w-full border-b-4 border-[#141413]"
                  style={{
                    background:
                      i % 2 === 0
                        ? "linear-gradient(135deg, #b84b26 0%, #e7a890 60%, #ffffff 100%)"
                        : "linear-gradient(135deg, #dcd8cf 0%, #f5f3ef 60%, #ffffff 100%)",
                  }}
                >
                  <div className="absolute top-4 right-4 border-2 border-[#141413] bg-[#eae8e3] px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-widest text-[#141413]">
                    {p.material}
                  </div>
                  <div
                    className="absolute bottom-4 left-4 text-xs sm:text-sm font-black tracking-[0.22em] uppercase"
                    style={{ color: i % 2 === 0 ? "#ffffff" : "#141413" }}
                  >
                    OBJECT 0{i + 1}
                  </div>
                </div>
                <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between">
                  <div>
                    <h2 className="m-0 mb-2 text-xl sm:text-2xl font-black tracking-tight uppercase text-[#141413]">
                      {p.title}
                    </h2>
                    <p className="m-0 mb-5 text-sm sm:text-base leading-relaxed text-[#141413]/75">
                      {p.desc}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="inline-block border-4 border-[#141413] bg-[#c85a32] px-5 py-2 text-sm font-black uppercase tracking-widest text-white">
                      {p.price}
                    </span>
                    <span className="text-xs font-mono font-bold uppercase tracking-widest text-[#141413]">
                      {selected ? "ACTIVE SPECIMEN" : "SELECT →"}
                    </span>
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

export default COMP_142_BrutalisteAtelier;
