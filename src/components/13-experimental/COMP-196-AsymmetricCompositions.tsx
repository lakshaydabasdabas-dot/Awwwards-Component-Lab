/**
 * COMP-196 — Asymmetric Compositions
 * Category: 13-experimental
 * Palette: Mineral Stone (#EAE8E3) / Terracotta (#C85A32) / Charcoal (#141413)
 * Visual world: Rauno / Lusion — asymmetric 12-column grid, Canvas 2D animated
 * line system, pointer-tracking, clip-path masks, kinetic layout reflow.
 * Zero required props; mounts fully interactive at frame 0.
 */

import * as React from "react";
import { useRef, useEffect, useCallback } from "react";

type COMP196Props = {
  className?: string;
  style?: React.CSSProperties;
};

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const COL_SPAN_CLASS: Record<number, string> = {
  4: "lg:col-span-4",
  5: "lg:col-span-5",
  6: "lg:col-span-6",
};

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
function COMP196_AsymmetricCompositions({ className = "", style }: COMP196Props = {}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const pointerRef = useRef({ x: 0, y: 0, active: false });

  const reducedMotion = useCallback(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  // Canvas 2D animated line system — asymmetric, pointer-reactive
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    let width = 0;
    let height = 0;
    let time = 0;
    const isReduced = reducedMotion();

    const drawFrame = () => {
      if (disposed || width <= 0 || height <= 0) return;
      ctx.clearRect(0, 0, width, height);

      ctx.lineWidth = 1.5;
      ctx.lineCap = "round";

      const px = pointerRef.current.active ? pointerRef.current.x : width * 0.42;
      const py = pointerRef.current.active ? pointerRef.current.y : height * 0.36;

      // Asymmetric line lattice — pointer attracts lines
      const cols = 13;
      const rows = 9;
      const spacingX = width / cols;
      const spacingY = height / rows;

      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const x = c * spacingX + spacingX / 2;
          const y = r * spacingY + spacingY / 2;
          const dx = px - x;
          const dy = py - y;
          const dist = Math.hypot(dx, dy);
          const force = Math.max(0, 1 - dist / 260);

          // Alternating orientation for asymmetry
          const vertical = (c + r) % 2 === 0;
          const len = 46 + Math.sin(time * 2 + c * 0.5 + r * 0.7) * 18;
          const pull = force * 34;

          ctx.beginPath();
          ctx.strokeStyle = `rgba(200, 90, 50, ${0.22 + force * 0.45})`;
          if (vertical) {
            ctx.moveTo(x, y - len / 2 - pull);
            ctx.lineTo(x, y + len / 2 + pull);
          } else {
            ctx.moveTo(x - len / 2 - pull, y);
            ctx.lineTo(x + len / 2 + pull, y);
          }
          ctx.stroke();

          // Cross-connections for asymmetric weave
          if (c < cols - 1 && r < rows - 1) {
            const x2 = (c + 1) * spacingX + spacingX / 2;
            const y2 = (r + 1) * spacingY + spacingY / 2;
            ctx.beginPath();
            ctx.strokeStyle = `rgba(20, 20, 19, ${0.1 + force * 0.18})`;
            ctx.moveTo(x + Math.cos(time + c) * pull * 0.4, y + Math.sin(time + r) * pull * 0.4);
            ctx.lineTo(x2 + Math.cos(time + c + 1) * pull * 0.4, y2 + Math.sin(time + r + 1) * pull * 0.4);
            ctx.stroke();
          }
        }
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = container.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (isReduced) drawFrame();
    };

    const onMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        active: true,
      };
      if (isReduced) drawFrame();
    };

    const draw = () => {
      if (disposed) return;
      time += 0.012;
      drawFrame();
      rafRef.current = requestAnimationFrame(draw);
    };

    container.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", resize);
    resize();

    if (isReduced) {
      drawFrame();
    } else {
      rafRef.current = requestAnimationFrame(draw);
    }

    return () => {
      disposed = true;
      container.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(rafRef.current);
    };
  }, [reducedMotion]);

  return (
    <section
      ref={containerRef}
      data-preview-ready="true"
      className={`relative w-full min-h-[680px] overflow-hidden bg-[#eae8e3] text-[#141413] ${className}`}
      style={style}
      role="region"
      aria-label="Asymmetric compositions showcase"
      aria-roledescription="experimental layout component"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0 pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-[1200px] px-6 py-10 lg:px-12 lg:py-16">
        {/* Asymmetric masthead — clipped, offset */}
        <div className="lg:grid lg:grid-cols-12 gap-8 items-start">
          <div
            className="lg:col-span-5 order-2 lg:order-1 pr-6"
            style={{ clipPath: "polygon(0 0, 100% 0, 90% 100%, 0% 100%)" }}
          >
            <span className="inline-block rounded-full bg-[#c85a32]/15 text-[#c85a32] px-4 py-1.5 text-[0.75rem] font-[ui-sans-serif,system-ui,sans-serif] font-bold uppercase tracking-widest mb-4">
              Asymmetric Grid
            </span>
            <h2
              className="text-[clamp(2rem,6vw,4.25rem)] font-[ui-serif,Georgia,serif] font-bold leading-[0.94] tracking-tighter text-[#141413] mb-4 italic"
            >
              Layouts that<br />
              <span className="text-[#c85a32]">refuse symmetry</span>
            </h2>
          </div>

          <div className="lg:col-span-7 order-1 lg:order-2 lg:pt-6">
            <p className="text-[clamp(0.95rem,1.6vw,1.15rem)] leading-relaxed text-[#141413]/80 max-w-[44ch] mb-6 lg:mb-0 bg-[#eae8e3]/75 backdrop-blur-[2px] p-4 rounded-sm border-l-2 border-[#c85a32]">
              A 12-column canvas line lattice breathes toward your cursor.
              Vertical and horizontal strokes alternate in an asymmetric weave,
              overlaid with clipped editorial blocks and terracotta accents.
              Responsive to 390px — no grid is ever the same twice.
            </p>
          </div>
        </div>

        {/* Asymmetric editorial blocks — clipped, overlapping */}
        <div className="mt-12 lg:mt-16 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const clipStyles: Record<number, string> = {
              0: "polygon(0 0, 100% 0, 92% 100%, 0% 100%)",
              1: "polygon(6% 0, 100% 0, 100% 100%, 0% 100%)",
              2: "polygon(0 0, 100% 8%, 100% 100%, 0% 92%)",
              3: "polygon(0 0, 95% 0, 100% 100%, 5% 100%)",
              4: "polygon(0 0, 100% 0, 100% 94%, 0% 100%)",
              5: "polygon(4% 0, 100% 8%, 100% 100%, 0% 92%)",
            };
            const colSpan = i % 3 === 0 ? 6 : i % 2 === 0 ? 4 : 5;
            const spanCls = COL_SPAN_CLASS[colSpan] ?? "lg:col-span-4";
            return (
              <div
                key={i}
                className={`${spanCls} p-7 lg:p-9 rounded-[2px] border border-[#141413]/15 bg-[#ffffff]/90 backdrop-blur-[2px] shadow-[0_16px_48px_-10px_rgba(20,20,19,0.08)]`}
                style={{ clipPath: clipStyles[i] }}
                role="region"
                aria-label={`Editorial block ${i + 1}`}
                tabIndex={0}
              >
                <span
                  className="inline-block mb-3 px-3 py-1 rounded text-[0.7rem] font-[ui-sans-serif,system-ui,sans-serif] font-bold uppercase tracking-wider bg-[#c85a32]/12 text-[#c85a32]"
                >
                  Volume {i + 1}
                </span>
                <h3
                  className="text-[clamp(1.1rem,2vw,1.4rem)] font-[ui-serif,Georgia,serif] font-semibold leading-tight text-[#141413] mb-2"
                >
                  {[
                    "The oblique margin",
                    "Counter-rhythm",
                    "Off-axis balance",
                    "Negative weight",
                    "Asymmetric tension",
                    "Editorial drift",
                  ][i]}
                </h3>
                <p className="text-[0.85rem] leading-relaxed text-[#141413]/70 max-w-[30ch]">
                  Procedural layout tension expressed through clipped geometry
                  and pointer-reactive stroke fields.
                </p>
              </div>
            );
          })}
        </div>

        {/* Bottom kinetic rule */}
        <div className="mt-16 lg:mt-24 flex items-end justify-between gap-6 border-t border-[#141413]/20 pt-8">
          <div className="text-[clamp(1.25rem,3vw,2rem)] font-[ui-serif,Georgia,serif] font-bold text-[#141413]">
            05 / OFF-AXIS
          </div>
          <div className="hidden lg:block w-32 h-[1px] bg-[#c85a32]"></div>
          <div className="text-[0.75rem] font-[ui-sans-serif,system-ui,sans-serif] uppercase tracking-widest text-[#141413]/60">
            CLIP. DRAG. REPEAT.
          </div>
        </div>
      </div>
    </section>
  );
}

export { COMP196_AsymmetricCompositions };
export default COMP196_AsymmetricCompositions;
