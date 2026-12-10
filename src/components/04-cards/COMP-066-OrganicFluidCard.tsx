import * as React from "react";
import { useRef, useEffect, useState, useCallback } from "react";

/**
 * COMP-066 — OrganicFluidCard
 * World: Organic and fluid layouts — Botanical Deep Green #0B1712 / Mint #8FD694 / Lichen #D8F3DC
 * Mechanics: Canvas 2D bioluminescent metaball & cellular membrane simulation, cursor vortex
 * attraction, interactive bloom pulse & mode switcher, full keyboard ARIA, prefers-reduced-motion.
 *
 * Zero-prop standalone mounting — rich defaults, instant interactive visuals at frame 0.
 */

const SERIF_FONT = 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif';

interface Blob {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  targetRadius: number;
  phase: number;
  hueShift: number;
}

// <----INSERT YOUR CARD DESIGN----->
const MODES = ["SYMBIOSIS", "VORTEX", "BLOOM"] as const;

interface COMP_066_Props {
  className?: string;
  title?: string;
  subtitle?: string;
  body?: string;
  blobCount?: number;
  disabled?: boolean;
  reducedMotion?: boolean;
}

// <----INSERT YOUR CARD DESIGN----->
export function COMP_066_OrganicFluidCard({
  className = "",
  title = "Botanical Field",
  subtitle = "Organic and Fluid",
  body = "Soft metaball goo flows beneath the surface like living liquid. A verlet particle swarm drifts in response to the cursor, forming an ever-changing organic composition.",
  blobCount = 8,
  disabled = false,
  reducedMotion = false,
}: COMP_066_Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const blobsRef = useRef<Blob[]>([]);
  const pointerRef = useRef({ x: 0, y: 0, inside: false });
  const hoverRef = useRef(0);
  const modeRef = useRef(0);
  const drawOnceRef = useRef<(() => void) | null>(null);

  const [modeIndex, setModeIndex] = useState(0);
  const [bloomCount, setBloomCount] = useState(0);
  const [prefersReduced, setPrefersReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReduced(mql.matches);
    const onChange = () => setPrefersReduced(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    modeRef.current = modeIndex;
    drawOnceRef.current?.();
  }, [modeIndex]);

  const reduced = reducedMotion || disabled || prefersReduced;

  const triggerBloom = useCallback(() => {
    if (disabled) return;
    const blobs = blobsRef.current;
    for (let i = 0; i < blobs.length; i++) {
      const ang = (i / Math.max(1, blobs.length)) * Math.PI * 2;
      blobs[i].vx += Math.cos(ang) * 4.5;
      blobs[i].vy += Math.sin(ang) * 4.5;
      blobs[i].targetRadius = 90 + (i % 3) * 45;
    }
    setBloomCount((c) => c + 1);
  }, [disabled]);

  const handleMouseMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (reduced || !wrapperRef.current) return;
      const rect = wrapperRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      pointerRef.current = { x: nx, y: ny, inside: true };
      hoverRef.current = Math.min(Math.hypot(nx, ny) * 1.8, 1);
    },
    [reduced]
  );

  const handleMouseLeave = useCallback(() => {
    pointerRef.current = { x: 0, y: 0, inside: false };
    hoverRef.current = 0;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;
    // <----INSERT YOUR CARD DESIGN----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;
    let width = wrapper.clientWidth || 720;
    let height = wrapper.clientHeight || 460;

    // Cache offscreen glow sprites to avoid creating radial gradients per blob per frame
    const makeGlowSprite = (inner: string, mid: string) => {
      const sprite = document.createElement("canvas");
      sprite.width = 128;
      sprite.height = 128;
      // <----INSERT YOUR CARD DESIGN----->
      const sctx = sprite.getContext("2d");
      if (sctx) {
        const g = sctx.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0, inner);
        g.addColorStop(0.48, mid);
        g.addColorStop(1, "rgba(11, 23, 18, 0)");
        sctx.fillStyle = g;
        sctx.fillRect(0, 0, 128, 128);
      }
      return sprite;
    };
    const mintSprite = makeGlowSprite("rgba(143, 214, 148, 0.56)", "rgba(52, 211, 153, 0.24)");
    const lichenSprite = makeGlowSprite("rgba(216, 243, 220, 0.48)", "rgba(143, 214, 148, 0.21)");

    const initBlobs = (w: number, h: number) => {
      const count = Math.max(4, blobCount);
      const blobs: Blob[] = [];
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        blobs.push({
          x: w * 0.62 + Math.cos(angle) * (w * 0.2),
          y: h * 0.5 + Math.sin(angle) * (h * 0.22),
          vx: Math.cos(angle + 1.2) * 0.7,
          vy: Math.sin(angle + 1.2) * 0.7,
          radius: 75 + (i % 4) * 32,
          targetRadius: 85 + ((i + 1) % 4) * 34,
          phase: i * 0.9,
          hueShift: i % 2,
        });
      }
      blobsRef.current = blobs;
    };

    const resize = () => {
      if (disposed || !wrapper || !canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = wrapper.getBoundingClientRect();
      width = Math.max(200, rect.width);
      height = Math.max(200, rect.height);
      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (blobsRef.current.length === 0) {
        initBlobs(width, height);
      }
      if (reduced) {
        drawOnceRef.current?.();
      }
    };

    const ro = new ResizeObserver(resize);
    ro.observe(wrapper);
    resize();

    const start = performance.now();

    const animate = (now: number) => {
      if (disposed) return;
      const t = (now - start) * 0.001;
      const blobs = blobsRef.current;
      const ptr = pointerRef.current;
      const cx = width / 2 + ptr.x * width;
      const cy = height / 2 + ptr.y * height;
      const mode = modeRef.current;

      ctx.fillStyle = "#0B1712";
      ctx.fillRect(0, 0, width, height);

      // Luminous deep botanical gradient base
      const bgGrad = ctx.createRadialGradient(width * 0.72, height * 0.45, 20, width * 0.55, height * 0.5, width * 0.9);
      bgGrad.addColorStop(0, "rgba(46, 125, 91, 0.34)");
      bgGrad.addColorStop(0.55, "rgba(17, 41, 31, 0.45)");
      bgGrad.addColorStop(1, "rgba(11, 23, 18, 0)");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.globalCompositeOperation = "screen";

      for (let i = 0; i < blobs.length; i++) {
        const b = blobs[i];
        if (!reduced) {
          // Gentle orbital attraction toward right-center focal area
          const anchorX = width * (mode === 1 ? 0.52 : 0.68);
          const anchorY = height * 0.5;
          b.vx += (anchorX - b.x) * 0.00075;
          b.vy += (anchorY - b.y) * 0.00075;

          // Subtle autonomous drift
          b.vx += Math.cos(t * 0.9 + b.phase) * 0.04;
          b.vy += Math.sin(t * 0.8 + b.phase) * 0.04;

          if (ptr.inside) {
            const dx = cx - b.x;
            const dy = cy - b.y;
            const d = Math.hypot(dx, dy) || 1;
            if (d < 320) {
              const strength = ((320 - d) / 320) * (mode === 1 ? 0.22 : 0.14);
              if (mode === 1) {
                // Tangential swirl vortex
                b.vx += (-dy / d) * strength + (dx / d) * strength * 0.35;
                b.vy += (dx / d) * strength + (dy / d) * strength * 0.35;
              } else {
                b.vx += (dx / d) * strength;
                b.vy += (dy / d) * strength;
              }
            }
          }

          b.vx *= 0.96;
          b.vy *= 0.96;
          b.x += b.vx;
          b.y += b.vy;

          if (b.x < b.radius * 0.25) b.vx += 0.3;
          if (b.x > width - b.radius * 0.25) b.vx -= 0.3;
          if (b.y < b.radius * 0.25) b.vy += 0.3;
          if (b.y > height - b.radius * 0.25) b.vy -= 0.3;

          b.radius += (b.targetRadius - b.radius) * 0.035;
          if (Math.abs(b.radius - b.targetRadius) < 0.8) {
            b.targetRadius = 68 + ((Math.sin(t + b.phase) * 0.5 + 0.5) * 95);
          }
        }

        const pulseR = b.radius * (1 + Math.sin(t * 1.4 + b.phase) * (mode === 2 ? 0.14 : 0.06));
        const sprite = b.hueShift === 0 ? mintSprite : lichenSprite;
        ctx.globalAlpha = 0.76 + hoverRef.current * 0.24;
        ctx.drawImage(sprite, b.x - pulseR, b.y - pulseR, pulseR * 2, pulseR * 2);
        ctx.globalAlpha = 1;

        // Cellular membrane contour ring + nucleus
        ctx.strokeStyle = `rgba(183, 217, 195, ${0.25 + hoverRef.current * 0.25})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(b.x, b.y, pulseR * 0.52, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "rgba(216, 243, 220, 0.72)";
        ctx.beginPath();
        ctx.arc(b.x, b.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Connect nearby organic spores with living filaments
      ctx.lineWidth = 1;
      for (let i = 0; i < blobs.length; i++) {
        for (let j = i + 1; j < blobs.length; j++) {
          const d = Math.hypot(blobs[i].x - blobs[j].x, blobs[i].y - blobs[j].y);
          if (d < 210) {
            ctx.strokeStyle = `rgba(143, 214, 148, ${(1 - d / 210) * 0.35})`;
            ctx.beginPath();
            ctx.moveTo(blobs[i].x, blobs[i].y);
            ctx.lineTo(blobs[j].x, blobs[j].y);
            ctx.stroke();
          }
        }
      }

      ctx.restore();

      if (!reduced) {
        rafId = requestAnimationFrame(animate);
      }
    };

    drawOnceRef.current = () => animate(performance.now());
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      drawOnceRef.current = null;
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [reduced, blobCount]);

  return (
    <section
      aria-label={`${title} showcase`}
      className="relative min-h-[680px] md:min-h-screen w-full flex items-center justify-center bg-[#07100C] p-4 sm:p-8 md:p-12 overflow-hidden"
    >
      <div
        ref={wrapperRef}
        role="region"
        aria-label={title}
        tabIndex={0}
        onPointerMove={handleMouseMove}
        onPointerLeave={handleMouseLeave}
        onFocus={() => {
          hoverRef.current = 0.5;
        }}
        onBlur={() => {
          hoverRef.current = 0;
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            triggerBloom();
          }
        }}
        className={`
          relative w-full max-w-[780px] min-h-[460px] p-7 sm:p-10 flex flex-col justify-between
          rounded-[2.5rem] border border-[#8FD694]/35 bg-transparent
          shadow-[0_36px_100px_-20px_rgba(143,214,148,0.22)]
          overflow-hidden transition-shadow duration-300
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FD694] focus-visible:ring-offset-4 focus-visible:ring-offset-[#07100C]
          ${className}
        `}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 z-0 w-full h-full"
          style={reduced ? { opacity: 0.65 } : undefined}
          aria-hidden="true"
        />

        {/* Soft readability scrim on left while preserving bright metaball flow */}
        <div
          className="absolute inset-y-0 left-0 w-[65%] bg-gradient-to-r from-[#0B1712]/78 via-[#0B1712]/42 to-transparent pointer-events-none z-0"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="w-2 h-2 rounded-full bg-[#8FD694] shadow-[0_0_12px_rgba(143,214,148,0.85)]"
              aria-hidden="true"
            />
            <span className="text-[0.72rem] font-semibold tracking-[0.42em] uppercase text-[#8FD694]">
              FLORA · 06
            </span>
          </div>
          <span className="px-2.5 py-1 rounded-full border border-[#8FD694]/35 bg-[#0B1712]/80 text-[0.65rem] font-mono tracking-[0.2em] uppercase text-[#D8F3DC]">
            {MODES[modeIndex]} · {blobCount} NODES
          </span>
        </div>

        <div className="relative z-10 my-8 max-w-[470px]">
          <h2
            className="text-[clamp(2rem,1.5rem+2.2vw,3.2rem)] font-[800] leading-[1.03] tracking-[-0.02em] mb-2.5 text-[#F0FDF4] italic"
            style={{ fontFamily: SERIF_FONT }}
          >
            {title}
          </h2>
          <h3
            className="text-[clamp(1rem,0.88rem+0.6vw,1.25rem)] font-medium tracking-[0.08em] mb-5 text-[#8FD694] italic"
            style={{ fontFamily: SERIF_FONT }}
          >
            {subtitle}
          </h3>
          <p
            className="text-[clamp(0.9rem,0.84rem+0.4vw,1.06rem)] leading-[1.72] max-w-[42ch] text-[#D8F3DC]/90 italic"
            style={{ fontFamily: SERIF_FONT }}
          >
            {body}
          </p>
        </div>

        <div className="relative z-10 pt-5 border-t border-[#8FD694]/25 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Organic field behavior">
            {MODES.map((m, idx) => {
              const active = idx === modeIndex;
              return (
                <button
                  key={m}
                  type="button"
                  disabled={disabled}
                  aria-pressed={active}
                  onClick={() => setModeIndex(idx)}
                  className={`px-3 py-1.5 text-[0.65rem] font-semibold tracking-[0.18em] uppercase rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FD694] ${
                    active
                      ? "bg-[#8FD694] text-[#0B1712] border-[#8FD694]"
                      : "bg-[#0B1712]/80 text-[#D8F3DC] border-[#8FD694]/35 hover:border-[#8FD694]"
                  }`}
                >
                  {m}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={triggerBloom}
            className="px-3.5 py-1.5 text-[0.66rem] font-mono tracking-[0.18em] uppercase rounded-full border border-[#8FD694]/50 bg-[#34D399]/15 text-[#D8F3DC] hover:bg-[#8FD694] hover:text-[#0B1712] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8F3DC]"
          >
            SPORE BLOOM ({bloomCount})
          </button>
        </div>
      </div>
    </section>
  );
}

export default COMP_066_OrganicFluidCard;
