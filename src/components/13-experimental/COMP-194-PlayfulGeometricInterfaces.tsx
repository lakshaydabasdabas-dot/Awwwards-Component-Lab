/**
 * COMP-194 — Playful Geometric Interfaces
 * Category: 13-experimental
 * Palette: Warm Editorial Bone (#F6F1E7) / Burgundy (#8B2635) / Cream (#FFFDF7)
 * Visual world: Teenage Engineering / Lusion — playful geometric primitives,
 * magnetic spring choreography, shared SVG distortion filter, interactive toggleable shapes.
 * Zero required props; mounts fully interactive at frame 0.
 */

import * as React from "react";
import { useRef, useEffect, useState, useCallback } from "react";

type COMP194Props = {
  className?: string;
  style?: React.CSSProperties;
};

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const SHAPES = [
  { sides: 3, color: "#8b2635", label: "Triangle" },
  { sides: 4, color: "#c85a32", label: "Square" },
  { sides: 5, color: "#4f46e5", label: "Pentagon" },
  { sides: 6, color: "#0b1712", label: "Hexagon" },
];

function generatePoints(sides: number): string {
  const cx = 50;
  const cy = 50;
  const r = 32;
  const points: string[] = [];
  for (let i = 0; i < sides; i++) {
    const angle = (Math.PI * 2 * i) / sides - Math.PI / 2;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return points.join(" ");
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
function COMP194_PlayfulGeometricInterfaces({ className = "", style }: COMP194Props = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const springRafRef = useRef<number>(0);
  const bgRafRef = useRef<number>(0);
  const pointerRef = useRef({ x: 0.5, y: 0.5, active: false });

  const [activeTiles, setActiveTiles] = useState<Record<number, boolean>>({ 0: true, 5: true, 10: true });
  const [wobbleOn, setWobbleOn] = useState(true);

  const toggleTile = useCallback((idx: number) => {
    setActiveTiles((prev) => ({ ...prev, [idx]: !prev[idx] }));
  }, []);

  // Magnetic spring choreography for geometric tiles
  useEffect(() => {
    const container = gridRef.current;
    if (!container) return;

    const motionReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (motionReduced) return;

    let disposed = false;
    const tiles = Array.from(container.querySelectorAll<HTMLElement>("[data-tile]"));
    const state = tiles.map(() => ({ x: 0, y: 0, tx: 0, ty: 0, rot: 0, s: 1 }));

    const onMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;

      tiles.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        const dx = cx - (r.left - rect.left + r.width / 2);
        const dy = cy - (r.top - rect.top + r.height / 2);
        const dist = Math.hypot(dx, dy);
        const force = Math.max(0, 1 - dist / 180);
        state[i].tx = dx * force * 0.14;
        state[i].ty = dy * force * 0.14;
        state[i].rot = dx * 0.05 * force;
        state[i].s = 1 + force * 0.08;
      });
    };

    const onLeave = () => {
      state.forEach((s) => {
        s.tx = 0;
        s.ty = 0;
        s.rot = 0;
        s.s = 1;
      });
    };

    const spring = () => {
      if (disposed) return;
      tiles.forEach((el, i) => {
        const s = state[i];
        s.x += (s.tx - s.x) * 0.18;
        s.y += (s.ty - s.y) * 0.18;
        el.style.transform = `translate3d(${s.x.toFixed(2)}px,${s.y.toFixed(2)}px,0) rotate(${s.rot.toFixed(2)}deg) scale(${s.s.toFixed(3)})`;
      });
      springRafRef.current = requestAnimationFrame(spring);
    };

    container.addEventListener("pointermove", onMove);
    container.addEventListener("pointerleave", onLeave);
    springRafRef.current = requestAnimationFrame(spring);

    return () => {
      disposed = true;
      container.removeEventListener("pointermove", onMove);
      container.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(springRafRef.current);
    };
  }, []);

  // Unoccluded procedural geometric background canvas
  useEffect(() => {
    const section = sectionRef.current;
    const canvas = bgCanvasRef.current;
    if (!section || !canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    const motionReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let width = Math.max(1, section.clientWidth || 720);
    let height = Math.max(1, section.clientHeight || 680);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, section.clientWidth || 720);
      height = Math.max(1, section.clientHeight || 680);
      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const onMove = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerRef.current.x = (e.clientX - rect.left) / rect.width;
      pointerRef.current.y = (e.clientY - rect.top) / rect.height;
      pointerRef.current.active = true;
    };
    section.addEventListener("pointermove", onMove);

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => {
      resize();
      if (motionReduced) renderFrame();
    }) : null;
    ro?.observe(section);
    window.addEventListener("resize", resize);

    let time = 0;

    const renderFrame = () => {
      if (disposed) return;
      if (!motionReduced) time += 0.015;
      ctx.clearRect(0, 0, width, height);

      // Subtle playful geometric dot matrix + reactive orbital arc
      ctx.fillStyle = "rgba(139, 38, 53, 0.14)";
      const gap = 42;
      for (let x = 24; x < width; x += gap) {
        for (let y = 24; y < height; y += gap) {
          const dx = pointerRef.current.x * width - x;
          const dy = pointerRef.current.y * height - y;
          const d = Math.hypot(dx, dy);
          const r = d < 160 ? 1.2 + (1 - d / 160) * 2.2 : 1.1;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Soft sweeping radial ring around pointer
      const cx = pointerRef.current.x * width;
      const cy = pointerRef.current.y * height;
      ctx.strokeStyle = "rgba(200, 90, 50, 0.2)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 90 + Math.sin(time * 2) * 10, 0, Math.PI * 2);
      ctx.stroke();
    };

    const draw = () => {
      if (disposed) return;
      renderFrame();
      if (!motionReduced) {
        bgRafRef.current = requestAnimationFrame(draw);
      }
    };

    renderFrame();
    if (!motionReduced) {
      bgRafRef.current = requestAnimationFrame(draw);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(bgRafRef.current);
      section.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", resize);
      ro?.disconnect();
    };
  }, []);

  const activeCount = Object.values(activeTiles).filter(Boolean).length;

  return (
    <section
      ref={sectionRef}
      data-preview-ready="true"
      className={`relative w-full min-h-[680px] overflow-hidden bg-[#f6f1e7] text-[#1a1715] flex flex-col justify-between ${className}`}
      style={style}
      role="region"
      aria-label="Playful geometric interfaces showcase"
    >
      <canvas
        ref={bgCanvasRef}
        className="absolute inset-0 w-full h-full z-0"
        aria-hidden="true"
      />

      {/* Single shared SVG filter definition */}
      <svg className="sr-only" aria-hidden="true">
        <defs>
          <filter id="comp194-turbulence" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="turbulence" baseFrequency="0.025" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-6 py-10 lg:px-12 lg:py-14 flex-1 flex flex-col justify-between">
        <div className="grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5">
            <span className="inline-block rounded-full bg-[#8b2635]/12 text-[#8b2635] px-4 py-1.5 text-xs font-sans font-bold uppercase tracking-widest mb-4">
              Geometric Playground
            </span>
            <h2 className="text-[clamp(2.25rem,5.5vw,3.75rem)] font-[ui-serif,Georgia,serif] font-bold leading-[0.95] tracking-tight text-[#1a1715] mb-5 italic">
              Shapes with
              <br />
              <span className="text-[#8b2635]">attitude</span>
            </h2>
            <p className="text-sm md:text-base leading-relaxed text-[#3f3732] max-w-[38ch] mb-6">
              Magnetic tiles breathe toward your cursor. Click any primitive to
              toggle its polarity between outline and solid pigment.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setWobbleOn((w) => !w)}
                className="px-4 py-2 text-xs font-mono uppercase tracking-[0.14em] border border-[#1a1715]/25 bg-[#fffdf7] text-[#1a1715] hover:border-[#8b2635] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]"
              >
                Distortion: {wobbleOn ? "Active" : "Crisp"}
              </button>
              <button
                type="button"
                onClick={() => setActiveTiles({})}
                className="px-4 py-2 text-xs font-mono uppercase tracking-[0.14em] bg-[#8b2635] text-[#fffdf7] hover:bg-[#1a1715] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]"
              >
                Reset ({activeCount})
              </button>
            </div>
          </div>

          <div
            ref={gridRef}
            className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-4"
            role="group"
            aria-label="Geometric tile collection"
          >
            {SHAPES.flatMap((shape, shapeIdx) =>
              [0, 1, 2].map((rowIdx) => {
                const tileIdx = shapeIdx * 3 + rowIdx;
                const isActive = Boolean(activeTiles[tileIdx]);
                return (
                  <button
                    key={tileIdx}
                    type="button"
                    data-tile
                    onClick={() => toggleTile(tileIdx)}
                    aria-pressed={isActive}
                    aria-label={`${shape.label} tile ${tileIdx + 1}`}
                    className="relative group rounded-[4px] border border-[#1a1715]/20 bg-[#fffdf7] shadow-[0_10px_28px_-6px_rgba(26,23,21,0.08)] overflow-hidden transition-colors duration-200 aspect-square cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]"
                    style={{
                      backgroundColor: isActive ? shape.color : "#fffdf7",
                      color: isActive ? "#fffdf7" : shape.color,
                    }}
                  >
                    <svg
                      className="w-full h-full p-2"
                      viewBox="0 0 100 100"
                      aria-hidden="true"
                    >
                      <polygon
                        points={generatePoints(shape.sides)}
                        fill={isActive ? "currentColor" : "none"}
                        fillOpacity={isActive ? 0.2 : 0}
                        stroke="currentColor"
                        strokeWidth="4"
                        strokeLinejoin="round"
                        filter={wobbleOn ? "url(#comp194-turbulence)" : undefined}
                      />
                    </svg>
                    <span
                      className="absolute bottom-2 left-2 text-[10px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                      style={{
                        backgroundColor: isActive ? "rgba(255,253,247,0.9)" : "rgba(26,23,21,0.08)",
                        color: isActive ? "#1a1715" : "#1a1715",
                      }}
                    >
                      {shape.label}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-6 border-t border-[#1a1715]/20 pt-6">
          <div className="text-2xl md:text-3xl font-[ui-serif,Georgia,serif] font-bold text-[#1a1715]">
            04 / PRINT
          </div>
          <div className="hidden md:block w-24 h-[2px] bg-[#8b2635]" />
          <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#4a433d] font-semibold">
            {activeCount} / 12 PIGMENTED · CLICK TO TOGGLE
          </div>
        </div>
      </div>
    </section>
  );
}

export { COMP194_PlayfulGeometricInterfaces };
export default COMP194_PlayfulGeometricInterfaces;
