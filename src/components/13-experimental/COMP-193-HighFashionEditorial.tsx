/**
 * COMP-193 — High-Fashion Editorial
 * Category: 13-experimental
 * Palette: Swiss Ivory (#F5F3EE) / Vermilion (#FF3B00) / Onyx (#111111)
 * Visual world: Lusion / Obys editorial — oversized serif display,
 * magnetic pull-quote cards with active selection, cached film grain + ambient light sweep.
 * Zero required props; mounts fully interactive at frame 0.
 */

import * as React from "react";
import { useRef, useEffect, useState } from "react";

type COMP193Props = {
  className?: string;
  style?: React.CSSProperties;
};

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const QUOTES = [
  {
    text: "“Space is not emptiness — it is presence held in reserve.”",
    cite: "— Studio Obys",
    edition: "Plate 01 · Silence",
  },
  {
    text: "“Vermilion is the punctuation mark of restraint.”",
    cite: "— Lusion Press",
    edition: "Plate 02 · Tension",
  },
  {
    text: "“Editorial is choreography without music.”",
    cite: "— Rauno Editions",
    edition: "Plate 03 · Rhythm",
  },
];

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
function COMP193_HighFashionEditorial({ className = "", style }: COMP193Props = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const pointerRef = useRef({ x: 0.5, y: 0.4 });

  const [activeIndex, setActiveIndex] = useState(1);

  // Pre-baked pattern grain + gentle ambient editorial sweep (z-0, unobstructed)
  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    const motionReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    // Pre-bake 128x128 tactile paper grain once (zero per-frame pixel loops)
    const grainTile = document.createElement("canvas");
    grainTile.width = 128;
    grainTile.height = 128;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const gctx = grainTile.getContext("2d");
    let grainPattern: CanvasPattern | null = null;
    if (gctx) {
      const imgData = gctx.createImageData(128, 128);
      for (let i = 0; i < imgData.data.length; i += 4) {
        const v = Math.floor(Math.random() * 255);
        imgData.data[i] = v;
        imgData.data[i + 1] = v;
        imgData.data[i + 2] = v;
        imgData.data[i + 3] = 10;
      }
      gctx.putImageData(imgData, 0, 0);
      grainPattern = ctx.createPattern(grainTile, "repeat");
    }

    const bloomSprite = document.createElement("canvas");
    bloomSprite.width = 256;
    bloomSprite.height = 256;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const bctx = bloomSprite.getContext("2d");
    if (bctx) {
      const grad = bctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      grad.addColorStop(0, "rgba(255, 59, 0, 0.11)");
      grad.addColorStop(0.45, "rgba(255, 59, 0, 0.04)");
      grad.addColorStop(1, "rgba(245, 243, 238, 0)");
      bctx.fillStyle = grad;
      bctx.fillRect(0, 0, 256, 256);
    }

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

    const onPointerMove = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerRef.current.x = (e.clientX - rect.left) / rect.width;
      pointerRef.current.y = (e.clientY - rect.top) / rect.height;
    };
    section.addEventListener("pointermove", onPointerMove);

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => {
      resize();
      if (motionReduced) renderFrame();
    }) : null;
    ro?.observe(section);
    window.addEventListener("resize", resize);

    let t = 0;

    const renderFrame = () => {
      if (disposed) return;
      if (!motionReduced) t += 0.012;
      ctx.clearRect(0, 0, width, height);

      // Subtle architectural diagonal rule & drifting vermilion lens bloom
      const cx = width * (0.35 + pointerRef.current.x * 0.3) + Math.sin(t) * 28;
      const cy = height * (0.25 + pointerRef.current.y * 0.3) + Math.cos(t * 0.8) * 20;
      const bloomR = Math.max(width, height) * 0.55;
      ctx.drawImage(bloomSprite, cx - bloomR, cy - bloomR, bloomR * 2, bloomR * 2);

      // Delicate Swiss architectural hairlines
      ctx.strokeStyle = "rgba(17, 17, 17, 0.05)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(width * 0.34, 0);
      ctx.lineTo(width * 0.34, height);
      ctx.moveTo(0, height * 0.56);
      ctx.lineTo(width, height * 0.56);
      ctx.stroke();

      if (grainPattern) {
        ctx.fillStyle = grainPattern;
        ctx.fillRect(0, 0, width, height);
      }
    };

    const draw = () => {
      if (disposed) return;
      renderFrame();
      if (!motionReduced) {
        rafRef.current = requestAnimationFrame(draw);
      }
    };

    renderFrame();
    if (!motionReduced) {
      rafRef.current = requestAnimationFrame(draw);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      section.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", resize);
      ro?.disconnect();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      data-preview-ready="true"
      className={`relative w-full min-h-[680px] overflow-hidden bg-[#f5f3ee] text-[#111111] flex flex-col justify-between ${className}`}
      style={style}
      role="region"
      aria-label="High-fashion editorial showcase"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1120px] px-6 py-10 md:px-12 md:py-14 flex-1 flex flex-col justify-between">
        <div className="grid lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          <div className="lg:col-span-4 border-l-4 border-[#ff3b00] pl-4">
            <span className="inline-block bg-[#ff3b00] text-[#f5f3ee] px-3 py-1 text-[11px] font-bold tracking-[0.28em] uppercase leading-none">
              Maison / Printemps 2026
            </span>
            <p className="mt-4 text-xs font-mono uppercase tracking-[0.18em] text-[#4a4845]">
              {QUOTES[activeIndex].edition}
            </p>
          </div>

          <div className="lg:col-span-8">
            <h1 className="text-[clamp(2.5rem,6.5vw,5.25rem)] font-[ui-serif,Georgia,serif] font-semibold leading-[0.9] tracking-tighter text-[#111111] italic mb-5">
              The Architecture of Silence
            </h1>
            <p className="text-sm md:text-base font-[ui-serif,Georgia,serif] text-[#2a2a2a] leading-relaxed max-w-[46ch]">
              A seasonal study in negative space, tension, and the quiet
              confidence of restraint. Presented in Swiss ivory with vermilion
              accents, this editorial interface reimagines rhythm as choreography.
            </p>
          </div>
        </div>

        {/* Interactive Pull-Quote Grid */}
        <div className="my-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          {QUOTES.map((item, i) => {
            const active = i === activeIndex;
            return (
              <button
                key={item.cite}
                type="button"
                onClick={() => setActiveIndex(i)}
                aria-pressed={active}
                className={`text-left relative p-7 rounded-[2px] border transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00] ${
                  active
                    ? "bg-white border-[#ff3b00] shadow-[0_20px_50px_-12px_rgba(255,59,0,0.16)] -translate-y-1"
                    : "bg-white/90 border-[#111111]/15 shadow-[0_14px_40px_-10px_rgba(17,17,17,0.06)] hover:border-[#111111]/40 hover:-translate-y-0.5"
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold mb-4 transition-colors ${
                    active ? "bg-[#ff3b00] text-[#f5f3ee]" : "bg-[#111111]/10 text-[#111111]"
                  }`}
                  aria-hidden="true"
                >
                  0{i + 1}
                </span>
                <p className="text-lg font-[ui-serif,Georgia,serif] font-medium italic leading-relaxed text-[#111111] mb-4">
                  {item.text}
                </p>
                <cite className="not-italic text-xs font-sans uppercase tracking-[0.18em] text-[#4a4845] font-semibold">
                  {item.cite}
                </cite>
              </button>
            );
          })}
        </div>

        {/* Bottom Folio */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#111111]/20 pt-5">
          <div className="flex items-center gap-4">
            <span className="w-8 h-[2px] bg-[#ff3b00]" />
            <span className="text-xs font-sans uppercase tracking-[0.2em] text-[#3a3a3a] font-semibold">
              FOLIO 04 · EDITION LIMITÉE
            </span>
          </div>
          <span className="text-xs font-mono uppercase tracking-[0.16em] text-[#ff3b00] font-semibold">
            Selected: 0{activeIndex + 1} / 0{QUOTES.length}
          </span>
        </div>
      </div>
    </section>
  );
}

export { COMP193_HighFashionEditorial };
export default COMP193_HighFashionEditorial;
