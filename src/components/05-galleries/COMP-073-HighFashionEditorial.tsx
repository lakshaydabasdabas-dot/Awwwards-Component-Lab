import React, { useCallback, useEffect, useRef, useState } from "react";
import { useInteractionMode } from "../../lib/interaction/modeContext";

/*
 * COMP-073 HighFashionEditorial — Gallery & Distortion Builder (sub_4_w1)
 * Palette: Swiss Ivory #F5F3EE / Vermilion #FF3B00 / Ink #141210 / Chalk #EDE7DA
 * Craft: Canvas 2D liquid metaball field, iridescent fresnel rim glow,
 *        SVG clip-path polygon frame, clamp() optical typography, interactive magnetic thumbnails,
 *        ARIA keyboard navigation, prefers-reduced-motion.
 */

interface Props {
  className?: string;
  ariaLabel?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR GALLERY ITEMS----->
const PALETTE = {
  bg: "#F5F3EE",
  ink: "#141210",
  vermilion: "#FF3B00",
  chalk: "#EDE7DA",
  gold: "#C9A227",
} as const;

// <----INSERT YOUR GALLERY ITEMS----->
const LOOKS = [
  { code: "A", title: "SOLSTICE SILK", hue: 14, note: "Biased satin drape · Autumn 26" },
  { code: "B", title: "VERMILION ARCH", hue: 8, note: "Sculpted wool monolith" },
  { code: "C", title: "GILDED PLEAT", hue: 38, note: "Metallic organza contour" },
  { code: "D", title: "OBLIQUE NOIR", hue: 342, note: "Asymmetric crepe study" },
  { code: "E", title: "CHALK COLUMN", hue: 26, note: "Raw linen architectural cut" },
  { code: "F", title: "CRIMSON VEIL", hue: 356, note: "Translucent tulle distortion" },
];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hue: number;
}

// <----INSERT YOUR GALLERY ITEMS----->
export function COMP_073_HighFashionEditorial({
  className = "",
  ariaLabel = "High-fashion editorial gallery",
  reducedMotion: forcedReduced = false,
}: Props = {}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const outerRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLElement>(null);
  const sizeRef = useRef({ w: 960, h: 680, dpr: 1 });
  const mouseRef = useRef({ x: 480, y: 340, active: false });
  const particlesRef = useRef<Particle[]>([]);
  const activeLookRef = useRef(0);
  const drawOnceRef = useRef<(() => void) | null>(null);
  const scrollTargetRef = useRef(0);
  const scrollCurrentRef = useRef(0);
  const scrollVelRef = useRef(0);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === "scroll";
  const isScrollModeRef = useRef(isScrollMode);

  const [activeLook, setActiveLook] = useState(0);
  const [prefersReduced, setPrefersReduced] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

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
    isScrollModeRef.current = isScrollMode;
    if (!isScrollMode) {
      scrollTargetRef.current = 0;
      scrollCurrentRef.current = 0;
      scrollVelRef.current = 0;
      setScrollProgress(0);
      drawOnceRef.current?.();
      return;
    }

    const outerEl = outerRef.current;
    if (!outerEl || typeof window === "undefined") return;

    const stage = outerEl.closest('[data-showcase-scroll-stage="true"]') as HTMLElement | null;
    let scrollEl: HTMLElement | null = stage;
    if (!scrollEl) {
      let cur = outerEl.parentElement;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        const oy = window.getComputedStyle(cur).overflowY;
        if (oy === "auto" || oy === "scroll") {
          scrollEl = cur;
          break;
        }
        cur = cur.parentElement;
      }
    }

    let wheelFallback = 0;
    let lastP = -1;

    const applyProgress = (rawP: number) => {
      const p = Math.min(1, Math.max(0, rawP));
      if (Math.abs(p - lastP) < 0.0005) return;
      const delta = lastP >= 0 ? p - lastP : 0;
      lastP = p;
      scrollTargetRef.current = p;
      scrollVelRef.current = Math.max(-1, Math.min(1, scrollVelRef.current + delta * 14));
      if (isReduced) {
        scrollCurrentRef.current = p;
        drawOnceRef.current?.();
      }
      setScrollProgress(p);
      const nextLook = Math.min(LOOKS.length - 1, Math.floor(p * LOOKS.length));
      setActiveLook((prev) => (prev === nextLook ? prev : nextLook));
    };

    const readNativeProgress = (): number | null => {
      if (scrollEl && scrollEl.scrollHeight > scrollEl.clientHeight + 2) {
        return scrollEl.scrollTop / (scrollEl.scrollHeight - scrollEl.clientHeight);
      }
      const winMax = document.documentElement.scrollHeight - window.innerHeight;
      if (winMax > 2) {
        const rect = outerEl.getBoundingClientRect();
        const elScrollable = outerEl.offsetHeight - window.innerHeight;
        if (elScrollable > 2) {
          return -rect.top / elScrollable;
        }
        return window.scrollY / winMax;
      }
      return null;
    };

    const onScroll = () => {
      const nativeP = readNativeProgress();
      if (nativeP !== null) {
        wheelFallback = Math.min(1, Math.max(0, nativeP));
        applyProgress(nativeP);
      }
    };

    const onWheel = (e: WheelEvent) => {
      const nativeP = readNativeProgress();
      if (nativeP !== null) {
        applyProgress(nativeP);
      } else {
        wheelFallback = Math.min(1, Math.max(0, wheelFallback + e.deltaY / 1400));
        applyProgress(wheelFallback);
      }
    };

    onScroll();
    if (lastP < 0) applyProgress(0);

    scrollEl?.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    outerEl.addEventListener("wheel", onWheel, { passive: true });

    return () => {
      scrollEl?.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", onScroll);
      outerEl.removeEventListener("wheel", onWheel);
    };
  }, [isScrollMode, isReduced]);

  useEffect(() => {
    activeLookRef.current = activeLook;
    // Nudge fluid particles on look switch
    const { w, h } = sizeRef.current;
    particlesRef.current.forEach((p, idx) => {
      const ang = (idx / Math.max(1, particlesRef.current.length)) * Math.PI * 2 + activeLook;
      p.vx += Math.cos(ang) * 1.4;
      p.vy += Math.sin(ang) * 1.4;
      if (p.x === 0 && p.y === 0) {
        p.x = w * 0.5 + Math.cos(ang) * 160;
        p.y = h * 0.5 + Math.sin(ang) * 120;
      }
    });
    drawOnceRef.current?.();
  }, [activeLook]);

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

    // Cache luminous silk glow sprites once to avoid per-frame gradient allocations
    const makeGlowSprite = (inner: string, mid: string) => {
      const sp = document.createElement("canvas");
      sp.width = 128;
      sp.height = 128;
      // <----INSERT YOUR GALLERY ITEMS----->
      const sctx = sp.getContext("2d");
      if (sctx) {
        const g = sctx.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0, inner);
        g.addColorStop(0.45, mid);
        g.addColorStop(1, "rgba(245, 243, 238, 0)");
        sctx.fillStyle = g;
        sctx.fillRect(0, 0, 128, 128);
      }
      return sp;
    };
    const vermilionSprite = makeGlowSprite("rgba(255, 59, 0, 0.34)", "rgba(255, 59, 0, 0.12)");
    const goldSprite = makeGlowSprite("rgba(201, 162, 39, 0.30)", "rgba(201, 162, 39, 0.10)");

    const initParticles = (w: number, h: number) => {
      const count = isReduced ? 6 : 12;
      particlesRef.current = Array.from({ length: count }, (_, i) => {
        const ang = (i / count) * Math.PI * 2;
        return {
          x: w * 0.5 + Math.cos(ang) * (w * 0.34),
          y: h * 0.48 + Math.sin(ang) * (h * 0.28),
          vx: Math.cos(ang + 1.1) * 0.55,
          vy: Math.sin(ang + 1.1) * 0.55,
          r: 68 + (i % 4) * 28,
          hue: i % 2,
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
      if (particlesRef.current.length === 0) {
        initParticles(w, h);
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
      const t = now * 0.001;
      const { w, h, dpr } = sizeRef.current;
      const lookIdx = activeLookRef.current;

      if (!isReduced) {
        scrollCurrentRef.current += (scrollTargetRef.current - scrollCurrentRef.current) * 0.14;
        scrollVelRef.current *= 0.9;
      } else {
        scrollCurrentRef.current = scrollTargetRef.current;
        scrollVelRef.current = 0;
      }
      const scrollProg = isScrollModeRef.current ? scrollCurrentRef.current : 0;
      const scrollVel = isScrollModeRef.current ? scrollVelRef.current : 0;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = PALETTE.bg;
      ctx.fillRect(0, 0, w, h);

      // Warm radial chalk gallery spotlight
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.44, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      grad.addColorStop(0, "rgba(255, 253, 249, 0.95)");
      grad.addColorStop(0.55, "rgba(237, 231, 218, 0.65)");
      grad.addColorStop(1, PALETTE.bg);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Editorial Swiss architectural hairline frame + diagonal atelier axis
      ctx.save();
      ctx.strokeStyle = "rgba(20, 18, 16, 0.08)";
      ctx.lineWidth = 1;
      ctx.strokeRect(22, 22, w - 44, h - 44);
      ctx.beginPath();
      ctx.moveTo(w * (0.14 + scrollProg * 0.22), 0);
      ctx.lineTo(w * (0.86 - scrollProg * 0.22), h);
      ctx.stroke();

      // Sculpted liquid silk ribbons sweeping gracefully behind hero frame
      for (let ribbon = 0; ribbon < 3; ribbon++) {
        ctx.beginPath();
        const yBase = h * (0.28 + ribbon * 0.22);
        const phase =
          t * (isReduced ? 0 : 0.75 + ribbon * 0.22) +
          lookIdx * 1.15 +
          ribbon * 1.3 +
          scrollProg * Math.PI * (2.4 + ribbon * 0.8);
        const waveAmp = 34 + Math.min(26, Math.abs(scrollVel) * 42);
        for (let x = 0; x <= w; x += 24) {
          const wave =
            Math.sin((x / w) * Math.PI * 2.4 + phase) * waveAmp +
            Math.cos((x / w) * Math.PI * 4.2 - phase * 0.7) * (14 + Math.abs(scrollVel) * 18);
          const py = yBase + wave;
          if (x === 0) ctx.moveTo(x, py);
          else ctx.lineTo(x, py);
        }
        ctx.strokeStyle =
          ribbon === 1
            ? "rgba(255, 59, 0, 0.24)"
            : ribbon === 2
              ? "rgba(201, 162, 39, 0.28)"
              : "rgba(20, 18, 16, 0.12)";
        ctx.lineWidth = ribbon === 1 ? 2.2 : 1.3;
        ctx.stroke();
      }
      ctx.restore();

      // Orbiting luminous silk metaball halos around center composition
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      const particles = particlesRef.current;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!isReduced) {
          const targetAng =
            (i / particles.length) * Math.PI * 2 + t * 0.18 + lookIdx * 0.45 + scrollProg * Math.PI * 1.6;
          const radiusScale = 1 + Math.sin(scrollProg * Math.PI) * 0.18;
          const tx = w * 0.5 + Math.cos(targetAng) * (w * 0.34 * radiusScale);
          const ty = h * 0.48 + Math.sin(targetAng) * (h * 0.28 * radiusScale);
          p.vx += (tx - p.x) * 0.0028 * dt;
          p.vy += (ty - p.y) * 0.0028 * dt;

          if (mouseRef.current.active) {
            const mdx = mx - p.x;
            const mdy = my - p.y;
            const dist = Math.hypot(mdx, mdy) || 1;
            if (dist < 240) {
              const force = (240 - dist) / 240;
              p.vx -= (mdx / dist) * force * 1.45 * dt;
              p.vy -= (mdy / dist) * force * 1.45 * dt;
            }
          }

          p.vx *= 0.93;
          p.vy *= 0.93;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }

        const sp = p.hue === 0 ? vermilionSprite : goldSprite;
        ctx.drawImage(sp, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);

        // Crisp couture orbital ring + center dot
        ctx.strokeStyle = p.hue === 0 ? "rgba(255, 59, 0, 0.28)" : "rgba(201, 162, 39, 0.34)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 0.42, 0, Math.PI * 2);
        ctx.stroke();
      }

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

  const currentLook = LOOKS[activeLook];

  return (
    <div
      ref={outerRef}
      className={
        isScrollMode
          ? "relative w-full min-h-[250vh] overflow-x-clip bg-[#F5F3EE]"
          : "relative w-full min-h-[540px] md:min-h-[min(100vh,720px)] bg-[#F5F3EE]"
      }
    >
      <section
        ref={wrapRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            setActiveLook((l) => (l + 1) % LOOKS.length);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            setActiveLook((l) => (l - 1 + LOOKS.length) % LOOKS.length);
          }
        }}
        className={[
          isScrollMode
            ? "sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip overflow-y-hidden flex flex-col justify-between bg-transparent text-[#141210] p-5 sm:p-8"
            : "relative w-full min-h-[540px] md:min-h-[min(100vh,720px)] flex flex-col justify-between bg-transparent text-[#141210] overflow-hidden p-5 sm:p-8",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        aria-label={ariaLabel}
        role="region"
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 z-0 w-full h-full"
          aria-hidden="true"
        />

        {/* Editorial top folio bar */}
        <header className="relative z-10 flex flex-wrap items-center justify-between gap-3 text-xs font-mono tracking-[0.25em] uppercase text-[#141210]/70">
          <span>ATÉLIER · 05-GALLERIES</span>
          <div className="flex items-center gap-4">
            {isScrollMode && (
              <div className="flex items-center gap-2.5 text-[#141210]/80">
                <span>SCROLL · {String(Math.round(scrollProgress * 100)).padStart(2, "0")}%</span>
                <span className="w-16 h-[2px] bg-[#141210]/15 overflow-hidden block" aria-hidden="true">
                  <span
                    className="block h-full bg-[#FF3B00]"
                    style={{ width: `${Math.round(scrollProgress * 100)}%` }}
                  />
                </span>
              </div>
            )}
            <span className="text-[#D12E00] font-bold">LOOK 0{activeLook + 1} / 06</span>
          </div>
        </header>

        {/* Center hero typography with polygonal editorial frame accent */}
        <div
          className="relative z-10 my-auto py-4 flex flex-col items-center justify-center pointer-events-none px-4"
          style={{
            clipPath: "polygon(0 2%, 100% 0, 98% 98%, 2% 100%)",
            transform:
              isScrollMode && !isReduced
                ? `translate3d(0, ${(0.5 - scrollProgress) * -22}px, 0)`
                : undefined,
          }}
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-[#FF3B00]/12 border border-[#FF3B00]/30 text-[#D12E00] text-xs font-semibold tracking-[0.35em] uppercase mb-5">
            Editorial — Autumn 26
          </span>
          <h1
            className="text-center text-[#141210] font-serif tracking-tighter leading-none"
            style={{
              fontSize: "clamp(2.4rem, 6vw + 1rem, 5.2rem)",
              lineHeight: 0.94,
              letterSpacing: "-0.02em",
            }}
          >
            ATÉLIER
            <br />
            <span style={{ color: "#FF3B00", fontWeight: 700 }}>VISUAL&nbsp;DISTORTION</span>
          </h1>
          <p className="mt-4 max-w-2xl text-center text-[#141210]/80 font-sans tracking-wide text-sm md:text-base bg-[#F5F3EE]/70 backdrop-blur-sm px-4 py-1.5 rounded-full">
            {currentLook.title} — {currentLook.note}. Magnetic thumbnails, liquid metaball glow, and clamp() optical type.
          </p>
        </div>

        {/* Lookbook rail: horizontally scrubbed reel in Scroll mode, magnetic thumbnails otherwise */}
        {isScrollMode ? (
          <div
            className="relative z-20 w-full overflow-hidden py-2"
            role="tablist"
            aria-label="Editorial lookbook pieces"
          >
            <div
              className={`flex items-center gap-3 w-max ${isReduced ? "" : "transition-transform duration-150 ease-out"}`}
              style={{
                transform: `translateX(calc(50% - 88px - ${
                  (isReduced ? activeLook / Math.max(1, LOOKS.length - 1) : scrollProgress) *
                  (LOOKS.length - 1) *
                  188
                }px))`,
              }}
            >
              {LOOKS.map((item, i) => {
                const active = i === activeLook;
                return (
                  <button
                    key={item.code}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Editorial piece ${item.code}: ${item.title}`}
                    onClick={() => setActiveLook(i)}
                    className={`relative w-[176px] shrink-0 px-3.5 py-2.5 rounded-2xl border backdrop-blur-sm text-left overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00] cursor-pointer ${
                      isReduced ? "" : "transition-all duration-300"
                    } ${
                      active
                        ? "border-[#FF3B00] bg-white shadow-[0_14px_30px_rgba(255,59,0,0.22)] scale-105"
                        : "border-[#141210]/20 bg-white/75 opacity-75 hover:opacity-100 hover:border-[#FF3B00]/60"
                    }`}
                  >
                    <div
                      className="flex items-center justify-between text-[0.65rem] font-mono tracking-widest uppercase"
                    >
                      <span className={active ? "text-[#D12E00] font-bold" : "text-[#141210]/60"}>
                        LOOK 0{i + 1}
                      </span>
                      <span className="font-serif font-bold text-sm text-[#141210]">{item.code}</span>
                    </div>
                    <span className="block mt-1 font-serif font-bold text-xs tracking-wide text-[#141210] truncate">
                      {item.title}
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
            aria-label="Editorial lookbook pieces"
          >
            {LOOKS.map((item, i) => {
              const active = i === activeLook;
              return (
                <button
                  key={item.code}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Editorial piece ${item.code}: ${item.title}`}
                  className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border backdrop-blur-sm overflow-hidden transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00] ${
                    active
                      ? "border-[#FF3B00] bg-white shadow-[0_14px_30px_rgba(255,59,0,0.22)] scale-105"
                      : "border-[#141210]/20 bg-white/80 hover:border-[#FF3B00]/60"
                  }`}
                  onClick={() => setActiveLook(i)}
                  onPointerMove={(e) => {
                    if (isReduced) return;
                    const el = e.currentTarget;
                    const rect = el.getBoundingClientRect();
                    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 12;
                    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 12;
                    el.style.transform = `translate(${x}px, ${y}px) rotate(${x * 0.5}deg)`;
                  }}
                  onPointerLeave={(e) => {
                    e.currentTarget.style.transform = "";
                  }}
                >
                  <div
                    className="absolute inset-0 bg-gradient-to-tr from-[#FF3B00]/20 to-[#C9A227]/20"
                    style={{ opacity: active ? 0.9 : 0.45 }}
                    aria-hidden="true"
                  />
                  <span
                    className={`relative z-10 flex flex-col items-center justify-center font-serif font-bold ${
                      active ? "text-[#D12E00]" : "text-[#141210]"
                    }`}
                  >
                    <span className="text-base sm:text-lg leading-none">{item.code}</span>
                    <span className="text-[0.52rem] font-mono tracking-widest uppercase opacity-75 mt-0.5">
                      0{i + 1}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default COMP_073_HighFashionEditorial;
