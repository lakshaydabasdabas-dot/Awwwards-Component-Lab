import React, { useCallback, useEffect, useRef, useState } from "react";
import { useInteractionMode } from "../../lib/interaction/modeContext";

/*
 * COMP-074 PlayfulGeometricInterfaces — Gallery & Distortion Builder (sub_4_w1)
 * Palette: Bauhaus Cream #FFFDF7 / Cobalt #2563EB / Bright #3B82F6 / Ink #0F172A
 * Craft: Canvas 2D interactive metaball field + orbiting geometric cores, magnetic spring
 *        choreography, shape-mode switching, ARIA keyboard navigation, prefers-reduced-motion.
 */

interface Props {
  className?: string;
  ariaLabel?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR GALLERY ITEMS----->
const PALETTE = {
  bg: "#FFFDF7",
  ink: "#0F172A",
  cobalt: "#2563EB",
} as const;

// <----INSERT YOUR GALLERY ITEMS----->
const MODULES = [
  { id: 0, name: "SQUARE", mode: "REPEL", desc: "Kinetic Bauhaus squares" },
  { id: 1, name: "CIRCLE", mode: "ORBIT", desc: "Cohesive metaball orbit" },
  { id: 2, name: "DIAMOND", mode: "PULSE", desc: "Harmonic crystal pulse" },
  { id: 3, name: "CROSS", mode: "VORTEX", desc: "Rotational spring vortex" },
  { id: 4, name: "AXIS", mode: "ATTRACT", desc: "Magnetic cursor anchor" },
];

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hue: number;
  phase: number;
}

// <----INSERT YOUR GALLERY ITEMS----->
export function COMP_074_PlayfulGeometricInterfaces({
  className = "",
  ariaLabel = "Playful geometric interfaces gallery",
  reducedMotion: forcedReduced = false,
}: Props = {}) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === "scroll";

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLElement>(null);
  const scrollOuterRef = useRef<HTMLDivElement>(null);
  const sizeRef = useRef({ w: 960, h: 680, dpr: 1 });
  const mouseRef = useRef({ x: 480, y: 340, active: false });
  const ballsRef = useRef<Ball[]>([]);
  const activeShapeRef = useRef(1);
  const drawOnceRef = useRef<(() => void) | null>(null);
  const isScrollModeRef = useRef(isScrollMode);
  const scrollProgressRef = useRef(0);
  const scrollVelRef = useRef(0);
  const lastScrollIdxRef = useRef(-1);

  const [activeShape, setActiveShape] = useState(1);
  const [prefersReduced, setPrefersReduced] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  isScrollModeRef.current = isScrollMode;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReduced(mql.matches);
    const onChange = () => setPrefersReduced(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const isReduced = forcedReduced || prefersReduced;

  useEffect(() => {
    if (!isScrollMode) {
      scrollProgressRef.current = 0;
      scrollVelRef.current = 0;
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
    let lastProgress = 0;
    let lastTime = performance.now();

    const scrollVelocityAdjust = (vel: number) => {
      if (isReduced) {
        scrollVelRef.current = 0;
        return;
      }
      scrollVelRef.current = Math.max(-0.25, Math.min(0.25, scrollVelRef.current * 0.45 + vel * 0.55));
    };

    const applyProgress = (next: number, impulseVel?: number) => {
      if (disposed) return;
      const clamped = Math.min(1, Math.max(0, next));
      const now = performance.now();
      if (Math.abs(clamped - lastProgress) > 1e-5) {
        const dt = Math.max(8, now - lastTime);
        const vel = ((clamped - lastProgress) / dt) * 16;
        scrollVelocityAdjust(vel);
        lastProgress = clamped;
        lastTime = now;
      } else if (impulseVel) {
        scrollVelocityAdjust(impulseVel);
      }

      if (Math.abs(clamped - scrollProgressRef.current) >= 0.001 || clamped === 0 || clamped === 1) {
        scrollProgressRef.current = clamped;
        setScrollProgress(clamped);
        if (isReduced) drawOnceRef.current?.();
      } else {
        scrollProgressRef.current = clamped;
      }

      const idx = Math.min(MODULES.length - 1, Math.floor(clamped * MODULES.length));
      if (idx !== lastScrollIdxRef.current) {
        lastScrollIdxRef.current = idx;
        setActiveShape(idx);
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
        applyProgress(scrollProgressRef.current + e.deltaY * 0.0008, e.deltaY * 0.0008);
      } else {
        scrollVelocityAdjust(e.deltaY * 0.0003);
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
  }, [isScrollMode, isReduced]);

  useEffect(() => {
    activeShapeRef.current = activeShape;
    // Playful bounce kick on module switch
    ballsRef.current.forEach((b, i) => {
      const ang = (i / Math.max(1, ballsRef.current.length)) * Math.PI * 2;
      b.vx += Math.cos(ang) * 2.2;
      b.vy += Math.sin(ang) * 2.2;
    });
    drawOnceRef.current?.();
  }, [activeShape]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    mouseRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top, active: true };
  }, []);

  const handlePointerLeave = useCallback(() => {
    mouseRef.current.active = false;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    // <----INSERT YOUR GALLERY ITEMS----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;

    // Pre-render cobalt radial halo sprite once instead of allocating gradients per ball per frame
    const glowSprite = document.createElement("canvas");
    glowSprite.width = 96;
    glowSprite.height = 96;
    // <----INSERT YOUR GALLERY ITEMS----->
    const gctx = glowSprite.getContext("2d");
    if (gctx) {
      const gg = gctx.createRadialGradient(48, 48, 0, 48, 48, 48);
      gg.addColorStop(0, "rgba(37, 99, 235, 0.34)");
      gg.addColorStop(0.55, "rgba(59, 130, 246, 0.14)");
      gg.addColorStop(1, "rgba(255, 253, 247, 0)");
      gctx.fillStyle = gg;
      gctx.fillRect(0, 0, 96, 96);
    }

    const initBalls = (w: number, h: number) => {
      const count = isReduced ? 6 : 14;
      ballsRef.current = Array.from({ length: count }, (_, i) => {
        const ang = (i / count) * Math.PI * 2;
        return {
          x: w * 0.5 + Math.cos(ang) * (w * 0.28),
          y: h * 0.46 + Math.sin(ang) * (h * 0.25),
          vx: Math.cos(ang + 1.2) * 0.9,
          vy: Math.sin(ang + 1.2) * 0.9,
          r: 44 + (i % 4) * 18,
          hue: 212 + (i % 5) * 12,
          phase: i * 0.7,
        };
      });
    };

    const resize = () => {
      if (disposed || !wrap || !canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(300, wrap.clientWidth);
      const h = Math.max(400, wrap.clientHeight);
      sizeRef.current = { w, h, dpr };
      canvas.width = Math.ceil(w * dpr);
      canvas.height = Math.ceil(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      if (ballsRef.current.length === 0) {
        initBalls(w, h);
      }
      if (isReduced) drawOnceRef.current?.();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();

    let last = performance.now();

    const loop = (now: number) => {
      if (disposed) return;
      const dt = Math.min((now - last) / 16, 1.5);
      last = now;
      const { w, h, dpr } = sizeRef.current;
      const shape = activeShapeRef.current;
      const scrollActive = isScrollModeRef.current;
      const sp = scrollProgressRef.current;
      const sv = isReduced ? 0 : scrollVelRef.current;
      if (!isReduced) {
        scrollVelRef.current *= 0.9;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = PALETTE.bg;
      ctx.fillRect(0, 0, w, h);

      if (scrollActive) {
        const shift = (0.5 - sp) * 160;
        ctx.save();
        ctx.strokeStyle = "rgba(37, 99, 235, 0.10)";
        ctx.lineWidth = 1;
        for (let g = -2; g <= 2; g++) {
          const gxLine = w * 0.5 + g * (w * 0.22) + shift * (1 + Math.abs(g) * 0.2);
          ctx.beginPath();
          ctx.moveTo(gxLine, 0);
          ctx.lineTo(gxLine, h);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(w * (0.28 + sp * 0.44), h * 0.46, Math.min(w, h) * (0.22 + sp * 0.14), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const cx = scrollActive ? w * (0.28 + sp * 0.44) : w * 0.5;
      const cy = scrollActive ? h * (0.46 + Math.sin(sp * Math.PI * 2) * 0.08) : h * 0.46;
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      const balls = ballsRef.current;

      for (let i = 0; i < balls.length; i++) {
        const p = balls[i];
        if (!isReduced) {
          const dx = cx - p.x;
          const dy = cy - p.y;
          p.vx += dx * 0.00055 * dt;
          p.vy += dy * 0.00055 * dt;

          if (scrollActive && Math.abs(sv) > 0.0004) {
            const depth = 1 + (i % 3) * 0.35;
            p.vx += Math.cos(p.phase + sp * Math.PI * 2) * sv * 9 * depth * dt;
            p.vy += Math.sin(p.phase) * sv * 7 * depth * dt;
          }

          if (shape === 3) {
            p.vx += -dy * 0.0007 * dt;
            p.vy += dx * 0.0007 * dt;
          }

          if (mouseRef.current.active && !scrollActive) {
            const mdx = mx - p.x;
            const mdy = my - p.y;
            const dist = Math.hypot(mdx, mdy) || 1;
            const force = Math.max(0, 290 - dist) / 290;
            const dir = shape === 4 ? 1.4 : -1.8;
            p.vx += (mdx / dist) * force * dir * dt;
            p.vy += (mdy / dist) * force * dir * dt;
          }

          p.vx *= 0.94;
          p.vy *= 0.94;
          p.x += p.vx * dt;
          p.y += p.vy * dt;

          if (p.x < p.r) { p.x = p.r; p.vx *= -0.8; }
          if (p.x > w - p.r) { p.x = w - p.r; p.vx *= -0.8; }
          if (p.y < p.r) { p.y = p.r; p.vy *= -0.8; }
          if (p.y > h - p.r) { p.y = h - p.r; p.vy *= -0.8; }
        }

        const scrollBoost = scrollActive ? (isReduced ? 0 : Math.min(0.28, Math.abs(sv) * 1.4)) + sp * 0.16 : 0;
        const pulse = 1 + Math.sin(now * (shape === 2 ? 0.007 : 0.0035) + p.phase) * 0.14 + scrollBoost;
        const radius = p.r * pulse;
        const drawX = scrollActive && !isReduced ? p.x + (0.5 - sp) * ((i % 3) - 1) * 38 : p.x;

        ctx.drawImage(glowSprite, drawX - radius, p.y - radius, radius * 2, radius * 2);

        // Geometric Bauhaus core matching selected module
        const coreSize = radius * 0.24;
        ctx.save();
        ctx.translate(drawX, p.y);
        ctx.rotate((isReduced ? 0 : now * 0.0006) + p.phase + (scrollActive ? sp * Math.PI * 2 : 0));
        ctx.strokeStyle = PALETTE.cobalt;
        ctx.fillStyle = "rgba(37, 99, 235, 0.85)";
        ctx.lineWidth = 2;

        if (shape === 0) {
          ctx.fillRect(-coreSize, -coreSize, coreSize * 2, coreSize * 2);
        } else if (shape === 1) {
          ctx.beginPath();
          ctx.arc(0, 0, coreSize, 0, Math.PI * 2);
          ctx.fill();
        } else if (shape === 2) {
          ctx.beginPath();
          ctx.moveTo(0, -coreSize * 1.25);
          ctx.lineTo(coreSize * 1.25, 0);
          ctx.lineTo(0, coreSize * 1.25);
          ctx.lineTo(-coreSize * 1.25, 0);
          ctx.closePath();
          ctx.fill();
        } else if (shape === 3) {
          ctx.beginPath();
          ctx.moveTo(-coreSize, -coreSize);
          ctx.lineTo(coreSize, coreSize);
          ctx.moveTo(coreSize, -coreSize);
          ctx.lineTo(-coreSize, coreSize);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(-coreSize * 1.1, 0);
          ctx.lineTo(coreSize * 1.1, 0);
          ctx.moveTo(0, -coreSize * 1.1);
          ctx.lineTo(0, coreSize * 1.1);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Subtle cobalt radial aura around pointer or scroll orbital focal point
      const gx = scrollActive ? cx : mouseRef.current.active ? mx : w * 0.5;
      const gy = scrollActive ? cy : mouseRef.current.active ? my : h * 0.46;
      const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(w, h) * 0.55);
      glow.addColorStop(0, "rgba(37, 99, 235, 0.14)");
      glow.addColorStop(0.6, "rgba(59, 130, 246, 0.05)");
      glow.addColorStop(1, "rgba(255, 253, 247, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      if (!isReduced) {
        rafId = requestAnimationFrame(loop);
      }
    };

    drawOnceRef.current = () => loop(performance.now());
    rafId = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      drawOnceRef.current = null;
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [isReduced]);

  const currentModule = MODULES[activeShape];
  const scrollPct = Math.round(scrollProgress * 100);
  const continuousIdx = scrollProgress * (MODULES.length - 1);

  return (
    <div
      ref={scrollOuterRef}
      className={
        isScrollMode
          ? "relative w-full min-h-[250vh] overflow-x-clip bg-[#FFFDF7]"
          : "relative w-full min-h-[540px] md:min-h-[min(100vh,720px)] bg-[#FFFDF7]"
      }
    >
      <section
        ref={wrapRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            setActiveShape((s) => (s + 1) % MODULES.length);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            setActiveShape((s) => (s - 1 + MODULES.length) % MODULES.length);
          }
        }}
        className={[
          isScrollMode
            ? "sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col justify-between bg-transparent text-[#0F172A] p-5 sm:p-8"
            : "relative w-full min-h-[540px] md:min-h-[min(100vh,720px)] flex flex-col justify-between bg-transparent text-[#0F172A] overflow-hidden p-5 sm:p-8",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        aria-label={ariaLabel}
        role="region"
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 z-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        />

        <header className="relative z-10 flex flex-wrap items-center justify-between gap-3 text-xs font-mono tracking-[0.22em] uppercase text-[#0F172A]/70">
          <span>BAUHAUS · GEOMETRIC FIELD</span>
          <div className="flex items-center gap-3">
            {isScrollMode && (
              <div className="flex items-center gap-2.5 bg-[#FFFDF7]/90 border border-[#0F172A]/15 px-3 py-1 rounded-full">
                <span className="text-[10px] font-bold tracking-[0.22em] text-[#0F172A]">
                  SCROLL · {String(scrollPct).padStart(2, "0")}%
                </span>
                <span className="w-16 sm:w-24 h-[2px] bg-[#0F172A]/15 overflow-hidden rounded-full" aria-hidden="true">
                  <span
                    className="block h-full bg-[#2563EB]"
                    style={{ width: `${scrollPct}%` }}
                  />
                </span>
                <span className="text-[10px] text-[#2563EB] font-bold">
                  0{activeShape + 1}/0{MODULES.length}
                </span>
              </div>
            )}
            <span className="text-[#2563EB] font-bold">
              {currentModule.name} · {currentModule.mode}
            </span>
          </div>
        </header>

        <div className="relative z-10 my-auto py-3 flex flex-col items-center justify-center pointer-events-none px-4">
          <span className="inline-block px-4 py-1.5 rounded-full bg-[#2563EB]/12 border border-[#2563EB]/25 text-[#1D4ED8] text-xs font-bold tracking-[0.35em] uppercase mb-5">
            Playful Geometries
          </span>
          <h1
            className="text-center text-[#0F172A] font-serif tracking-tighter leading-none"
            style={{ fontSize: "clamp(2.2rem, 5vw + 1rem, 4.8rem)", lineHeight: 0.92, letterSpacing: "-0.03em" }}
          >
            SPRING
            <br />
            <span style={{ color: "#2563EB", fontWeight: 800 }}>METABALL&nbsp;FIELD</span>
          </h1>
          <p className="mt-4 max-w-2xl text-center text-[#0F172A]/80 font-sans tracking-wide text-sm md:text-base bg-[#FFFDF7]/85 backdrop-blur-sm px-4 py-1.5 rounded-full">
            {currentModule.desc} — magnetic spring choreography + pulse accents in Canvas 2D.
          </p>
        </div>

        {/* Centered geometric selector buttons or scroll-scrubbed specimen strip */}
        {isScrollMode ? (
          <div className="relative z-20 w-full overflow-hidden py-1" role="tablist" aria-label="Geometric physics modules">
            <div
              className="relative left-1/2 w-max flex items-center gap-4"
              style={{
                transform: `translate3d(${-56 - (isReduced ? activeShape : continuousIdx) * 128}px, 0, 0)`,
                transition: isReduced ? "none" : "transform 80ms linear",
              }}
            >
              {MODULES.map((mod, idx) => {
                const active = idx === activeShape;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Geometric module ${mod.name}: ${mod.mode}`}
                    onClick={() => setActiveShape(idx)}
                    className={`w-[112px] shrink-0 px-3 py-2.5 rounded-2xl border flex flex-col items-center gap-1.5 backdrop-blur-sm transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer ${
                      active
                        ? "border-[#2563EB] bg-[#2563EB] text-white shadow-[0_14px_30px_rgba(37,99,235,0.3)]"
                        : "border-[#0F172A]/20 bg-white/85 text-[#0F172A] hover:border-[#2563EB]"
                    }`}
                  >
                    <svg
                      className={`w-5 h-5 fill-none stroke-2 ${active ? "stroke-white" : "stroke-[#0F172A]/75"}`}
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      {idx === 0 && <rect width="14" height="14" x="5" y="5" rx="2" />}
                      {idx === 1 && <circle cx="12" cy="12" r="7" />}
                      {idx === 2 && <polygon points="12,3 21,12 12,21 3,12" />}
                      {idx === 3 && (
                        <g>
                          <line x1="6" y1="6" x2="18" y2="18" />
                          <line x1="18" y1="6" x2="6" y2="18" />
                        </g>
                      )}
                      {idx === 4 && <path d="M4 12h16M12 4v16" />}
                    </svg>
                    <span className="font-mono text-[10px] font-bold tracking-[0.18em] uppercase leading-none">
                      {mod.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div
            className="relative z-20 flex flex-wrap gap-3 sm:gap-4 justify-center items-center pb-1"
            role="tablist"
            aria-label="Geometric physics modules"
          >
            {MODULES.map((mod, idx) => {
              const active = idx === activeShape;
              return (
                <button
                  key={mod.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Geometric module ${mod.name}: ${mod.mode}`}
                  className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border flex items-center justify-center backdrop-blur-sm transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                    active
                      ? "border-[#2563EB] bg-[#2563EB] text-white shadow-[0_14px_30px_rgba(37,99,235,0.3)] scale-105"
                      : "border-[#0F172A]/20 bg-white/85 text-[#0F172A] hover:border-[#2563EB]"
                  }`}
                  onClick={() => setActiveShape(idx)}
                  onPointerMove={(e) => {
                    if (isReduced) return;
                    const el = e.currentTarget;
                    const rect = el.getBoundingClientRect();
                    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 12;
                    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 12;
                    el.style.transform = `translate(${x}px, ${y}px) rotate(${x * 0.6}deg)`;
                  }}
                  onPointerLeave={(e) => {
                    e.currentTarget.style.transform = "";
                  }}
                >
                  <svg
                    className={`w-6 h-6 fill-none stroke-2 ${active ? "stroke-white" : "stroke-[#0F172A]/75"}`}
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    {idx === 0 && <rect width="14" height="14" x="5" y="5" rx="2" />}
                    {idx === 1 && <circle cx="12" cy="12" r="7" />}
                    {idx === 2 && <polygon points="12,3 21,12 12,21 3,12" />}
                    {idx === 3 && (
                      <g>
                        <line x1="6" y1="6" x2="18" y2="18" />
                        <line x1="18" y1="6" x2="6" y2="18" />
                      </g>
                    )}
                    {idx === 4 && <path d="M4 12h16M12 4v16" />}
                  </svg>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default COMP_074_PlayfulGeometricInterfaces;
