import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useInteractionMode } from '../../lib/interaction/modeContext';

/*
 * COMP-077 MonochromaticVisualSystems — Gallery & Distortion Builder (sub_4_w1)
 * Palette: Obsidian Indigo #06070A / Mercury #6366F1 / Slate #7E83C2 / Pale #E4E7F0
 * Craft: Canvas 2D monochromatic depth spheres, iridescent fresnel rim,
 *        SVG feTurbulence grain, ARIA keyboard navigation, prefers-reduced-motion.
 */

interface Props {
  className?: string;
  ariaLabel?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR GALLERY ITEMS----->
const PALETTE = {
  bg: '#06070A',
  mercury: '#6366F1',
  slate: '#7E83C2',
  pale: '#E4E7F0',
} as const;

interface DepthSphere {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  r: number;
  phase: number;
}

// <----INSERT YOUR GALLERY ITEMS----->
const MONO_SWATCHES = [
  { id: '01', label: 'Obsidian Depth', tone: '#4f46e5', spread: 0.9 },
  { id: '02', label: 'Indigo Corona', tone: '#6366f1', spread: 1.05 },
  { id: '03', label: 'Mercury Rim', tone: '#818cf8', spread: 1.15 },
  { id: '04', label: 'Slate Orbit', tone: '#7e83c2', spread: 0.82 },
  { id: '05', label: 'Cobalt Pulse', tone: '#93c5fd', spread: 1.25 },
  { id: '06', label: 'Pale Aperture', tone: '#e4e7f0', spread: 0.95 },
] as const;

// <----INSERT YOUR GALLERY ITEMS----->
export function COMP_077_MonochromaticVisualSystems({
  className = '',
  ariaLabel = 'Monochromatic visual systems gallery',
  reducedMotion: forcedReduced = false,
}: Props = {}) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';

  const outerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const reelViewportRef = useRef<HTMLDivElement>(null);
  const reelTrackRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const drawOnceRef = useRef<(() => void) | null>(null);
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1 });
  const mouseRef = useRef({ x: -1e9, y: -1e9, active: false });
  const spheresRef = useRef<DepthSphere[]>([]);
  const activeIdxRef = useRef(isScrollMode ? 0 : 1);
  const scrollTargetRef = useRef(0);
  const scrollCurrentRef = useRef(0);
  const scrollVelocityRef = useRef(0);
  const scrollModeRef = useRef(isScrollMode);

  const [activeIdx, setActiveIdx] = useState(() => (isScrollMode ? 0 : 1));
  const [scrollProgress, setScrollProgress] = useState(0);
  const [maxReelShift, setMaxReelShift] = useState(0);
  const [isReduced, setIsReduced] = useState(forcedReduced);
  const reducedRef = useRef(forcedReduced);

  useEffect(() => {
    scrollModeRef.current = isScrollMode;
    if (!isScrollMode) {
      scrollTargetRef.current = 0;
      scrollCurrentRef.current = 0;
      scrollVelocityRef.current = 0;
      setScrollProgress(0);
    }
  }, [isScrollMode]);

  useEffect(() => {
    activeIdxRef.current = activeIdx;
    drawOnceRef.current?.();
  }, [activeIdx]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      const next = forcedReduced || mql.matches;
      setIsReduced(next);
      reducedRef.current = next;
    };
    update();
    mql.addEventListener('change', update);
    return () => mql.removeEventListener('change', update);
  }, [forcedReduced]);

  useEffect(() => {
    if (!isScrollMode) return undefined;
    const vp = reelViewportRef.current;
    const track = reelTrackRef.current;
    if (!vp || !track) return undefined;
    const measure = () => {
      setMaxReelShift(Math.max(0, track.scrollWidth - vp.clientWidth));
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(vp);
    ro?.observe(track);
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [isScrollMode]);

  useEffect(() => {
    if (!isScrollMode) return undefined;
    const el = outerRef.current;
    if (!el) return undefined;

    const findScroller = (): HTMLElement | null => {
      const explicit = el.closest<HTMLElement>('[data-showcase-scroll-stage="true"]');
      if (explicit) return explicit;
      let cur = el.parentElement;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        const oy = window.getComputedStyle(cur).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && cur.scrollHeight > cur.clientHeight + 2) {
          return cur;
        }
        cur = cur.parentElement;
      }
      return null;
    };

    const scroller = findScroller();
    let wheelProgress = 0;

    const applyProgress = (next: number) => {
      const clamped = Math.max(0, Math.min(1, next));
      scrollTargetRef.current = clamped;
      setScrollProgress(clamped);

      const nextIdx = Math.min(MONO_SWATCHES.length - 1, Math.floor(clamped * MONO_SWATCHES.length));
      if (nextIdx !== activeIdxRef.current) {
        activeIdxRef.current = nextIdx;
        setActiveIdx(nextIdx);
      }
      if (reducedRef.current) {
        scrollCurrentRef.current = clamped;
        scrollVelocityRef.current = 0;
        drawOnceRef.current?.();
      }
    };

    const readScroll = () => {
      const docEl = document.scrollingElement || document.documentElement;
      if (scroller) {
        const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
        if (max > 2) {
          const p = scroller.scrollTop / max;
          wheelProgress = p;
          applyProgress(p);
          return;
        }
      }
      const wMax = Math.max(0, docEl.scrollHeight - window.innerHeight);
      if (wMax > 2) {
        const p = (window.scrollY || docEl.scrollTop || 0) / wMax;
        wheelProgress = p;
        applyProgress(p);
      }
    };

    const onWheel = (e: WheelEvent) => {
      const docEl = document.scrollingElement || document.documentElement;
      const sMax = scroller ? Math.max(0, scroller.scrollHeight - scroller.clientHeight) : 0;
      const wMax = Math.max(0, docEl.scrollHeight - window.innerHeight);
      if (sMax <= 2 && wMax <= 2) {
        wheelProgress = Math.max(0, Math.min(1, wheelProgress + e.deltaY / 900));
        applyProgress(wheelProgress);
      } else {
        readScroll();
      }
    };

    scroller?.addEventListener('scroll', readScroll, { passive: true });
    window.addEventListener('scroll', readScroll, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('resize', readScroll, { passive: true });
    readScroll();

    return () => {
      scroller?.removeEventListener('scroll', readScroll);
      window.removeEventListener('scroll', readScroll);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', readScroll);
    };
  }, [isScrollMode]);

  const selectSwatch = useCallback((idx: number) => {
    const next = ((idx % MONO_SWATCHES.length) + MONO_SWATCHES.length) % MONO_SWATCHES.length;
    activeIdxRef.current = next;
    setActiveIdx(next);
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;

    // <----INSERT YOUR GALLERY ITEMS----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;

    // Pre-render monochromatic Fresnel orb sprite once (zero per-frame gradient allocations!)
    const spriteSize = 256;
    const orbSprite = document.createElement('canvas');
    orbSprite.width = spriteSize;
    orbSprite.height = spriteSize;
    // <----INSERT YOUR GALLERY ITEMS----->
    const oCtx = orbSprite.getContext('2d');
    if (oCtx) {
      const half = spriteSize / 2;
      const g = oCtx.createRadialGradient(half, half, half * 0.16, half, half, half);
      g.addColorStop(0, 'rgba(228, 231, 240, 0.95)');
      g.addColorStop(0.32, 'rgba(99, 102, 241, 0.72)');
      g.addColorStop(0.68, 'rgba(126, 131, 194, 0.34)');
      g.addColorStop(0.88, 'rgba(99, 102, 241, 0.12)');
      g.addColorStop(1, 'rgba(6, 7, 10, 0)');
      oCtx.fillStyle = g;
      oCtx.beginPath();
      oCtx.arc(half, half, half, 0, Math.PI * 2);
      oCtx.fill();

      // Fresnel rim ring
      oCtx.strokeStyle = 'rgba(165, 180, 252, 0.65)';
      oCtx.lineWidth = 3;
      oCtx.beginPath();
      oCtx.arc(half, half, half * 0.68, 0, Math.PI * 2);
      oCtx.stroke();
    }

    const count = 12;
    spheresRef.current = Array.from({ length: count }, (_, i) => {
      const ang = (i / count) * Math.PI * 2;
      const ring = 0.34 + (i % 3) * 0.24;
      return {
        x: Math.cos(ang) * ring,
        y: Math.sin(ang) * ring * 0.78,
        z: 0.25 + (i % 5) * 0.32,
        vx: Math.cos(ang + 1.4) * 0.004,
        vy: Math.sin(ang + 1.4) * 0.004,
        vz: (i % 2 === 0 ? 1 : -1) * 0.003,
        r: 0.09 + (i % 4) * 0.045,
        phase: i * 0.72,
      };
    });

    let bgGrad: CanvasGradient | null = null;

    const resize = () => {
      if (disposed) return;
      const w = Math.max(1, wrap.clientWidth);
      const h = Math.max(1, wrap.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sizeRef.current = { w, h, dpr };
      canvas.width = Math.ceil(w * dpr);
      canvas.height = Math.ceil(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
      bgGrad.addColorStop(0, '#121528');
      bgGrad.addColorStop(1, PALETTE.bg);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = wrap.getBoundingClientRect();
      mouseRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top, active: true };
    };
    const onPointerLeave = () => {
      mouseRef.current.active = false;
    };

    wrap.addEventListener('pointermove', onPointerMove);
    wrap.addEventListener('pointerenter', onPointerMove);
    wrap.addEventListener('pointerleave', onPointerLeave);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(wrap);
    window.addEventListener('resize', resize);
    resize();

    let last = performance.now();

    const drawFrame = (now: number) => {
      if (disposed) return;
      const dt = Math.min((now - last) / 16, 1.5);
      last = now;
      const { w, h, dpr } = sizeRef.current;
      if (w <= 1 || h <= 1) return;

      const reduced = reducedRef.current;
      const sPrev = scrollCurrentRef.current;
      const sTarget = scrollModeRef.current ? scrollTargetRef.current : 0;
      scrollCurrentRef.current += (sTarget - sPrev) * (reduced ? 1 : 0.14);
      const sDelta = reduced ? 0 : scrollCurrentRef.current - sPrev;
      scrollVelocityRef.current = scrollVelocityRef.current * 0.85 + sDelta * 22;
      const sp = scrollModeRef.current ? scrollCurrentRef.current : 0;
      const sv = scrollModeRef.current ? scrollVelocityRef.current : 0;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = bgGrad ?? PALETTE.bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle concentric depth rings modulated by scroll depth & velocity
      ctx.save();
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.14)';
      ctx.lineWidth = 1;
      const ringBreath = 1 + Math.sin(sp * Math.PI * 2) * 0.08 + Math.min(0.16, Math.abs(sv) * 0.18);
      for (let rIdx = 1; rIdx <= 3; rIdx++) {
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, Math.min(w, h) * 0.16 * rIdx * ringBreath, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (scrollModeRef.current) {
        ctx.strokeStyle = 'rgba(165, 180, 252, 0.24)';
        ctx.setLineDash([4, 10]);
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, Math.min(w, h) * 0.34 * ringBreath, sp * Math.PI * 2, sp * Math.PI * 2 + Math.PI * 1.45);
        ctx.stroke();
      }
      ctx.restore();

      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      const swatch = MONO_SWATCHES[activeIdxRef.current] ?? MONO_SWATCHES[0];
      const spheres = spheresRef.current;

      // Sort back-to-front by z depth
      spheres.sort((a, b) => b.z - a.z);

      const orbCos = Math.cos(sp * Math.PI * 1.4);
      const orbSin = Math.sin(sp * Math.PI * 1.4);

      for (let i = 0; i < spheres.length; i++) {
        const s = spheres[i];
        if (!reduced) {
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.z += s.vz * dt;
          if (s.x < -0.92 || s.x > 0.92) s.vx *= -1;
          if (s.y < -0.82 || s.y > 0.82) s.vy *= -1;
          if (s.z < 0.15 || s.z > 1.85) s.vz *= -1;
        }

        const rx = scrollModeRef.current ? s.x * orbCos - s.y * orbSin : s.x;
        const ry = scrollModeRef.current ? s.x * orbSin + s.y * orbCos : s.y;
        const depthWave = scrollModeRef.current ? Math.sin(sp * Math.PI * 2 + s.phase) * 0.22 : 0;
        const zEff = Math.max(0.12, Math.min(1.9, s.z + depthWave));

        let nx = rx * w * 0.42 * swatch.spread + w * 0.5;
        let ny = ry * h * 0.42 * swatch.spread + h * 0.5 - sp * h * 0.06 + Math.sin(s.phase + sp * 4.0) * sv * 14;

        if (mouseRef.current.active && !reduced) {
          const dx = nx - mx;
          const dy = ny - my;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < 220) {
            const push = ((220 - dist) / 220) * 24;
            nx += (dx / dist) * push;
            ny += (dy / dist) * push;
          }
        }

        const scale = 1 / (0.55 + zEff * 0.85);
        const rr = Math.max(18, s.r * Math.min(w, h) * scale * (0.92 + Math.min(0.28, Math.abs(sv) * 0.2)));
        const alpha = Math.max(0.22, Math.min(1, 1.05 - zEff * 0.42));

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.drawImage(orbSprite, nx - rr, ny - rr, rr * 2, rr * 2);

        const pulse = reduced ? 1 : 1 + Math.sin(now * 0.0028 + s.phase) * 0.08;
        ctx.strokeStyle = i % MONO_SWATCHES.length === activeIdxRef.current ? swatch.tone : 'rgba(126, 131, 194, 0.42)';
        ctx.lineWidth = i % MONO_SWATCHES.length === activeIdxRef.current ? 2 : 1;
        ctx.beginPath();
        ctx.arc(nx, ny, rr * 0.72 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    };

    drawOnceRef.current = () => drawFrame(performance.now());

    const loop = (now: number) => {
      if (disposed) return;
      drawFrame(now);
      if (!reducedRef.current) {
        rafRef.current = requestAnimationFrame(loop);
      }
    };

    if (reducedRef.current) {
      drawFrame(performance.now());
    } else {
      rafRef.current = requestAnimationFrame(loop);
    }

    return () => {
      disposed = true;
      drawOnceRef.current = null;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      wrap.removeEventListener('pointermove', onPointerMove);
      wrap.removeEventListener('pointerenter', onPointerMove);
      wrap.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [isReduced]);

  const currentSwatch = MONO_SWATCHES[activeIdx] ?? MONO_SWATCHES[0];
  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <section
      ref={outerRef}
      className={[
        isScrollMode
          ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#06070A] text-[#E4E7F0]'
          : 'relative w-full min-h-[680px] bg-[#06070A] text-[#E4E7F0] overflow-hidden flex flex-col',
        className,
      ].filter(Boolean).join(' ')}
      aria-label={ariaLabel}
      role="region"
      tabIndex={-1}
      data-preview-ready="true"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          selectSwatch(activeIdx + 1);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          selectSwatch(activeIdx - 1);
        } else if (e.key === 'Home') {
          e.preventDefault();
          selectSwatch(0);
        } else if (e.key === 'End') {
          e.preventDefault();
          selectSwatch(MONO_SWATCHES.length - 1);
        }
      }}
    >
      <div
        ref={wrapRef}
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip overflow-y-hidden flex flex-col justify-between p-5 md:p-10'
            : 'relative flex-1 w-full flex flex-col justify-between p-6 md:p-10'
        }
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block z-0 pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-3">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#6366F1]/20 text-[#A5B4FC] text-xs font-mono font-bold tracking-[0.28em] uppercase border border-[#6366F1]/40">
            Monochromatic System · 077
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            {isScrollMode && (
              <div className="flex items-center gap-2.5 px-3 py-1 rounded-full bg-[#06070A]/85 border border-[#6366F1]/45 text-[11px] font-mono uppercase tracking-[0.2em] text-[#A5B4FC]">
                <span>SCROLL · {String(scrollPct).padStart(2, '0')}%</span>
                <span className="w-16 h-[2px] bg-[#6366F1]/25 overflow-hidden rounded-full" aria-hidden="true">
                  <span
                    className="block h-full bg-[#818CF8] origin-left"
                    style={{ transform: `scaleX(${scrollProgress})` }}
                  />
                </span>
                <span className="text-[#E4E7F0]">
                  {String(activeIdx + 1).padStart(2, '0')}/0{MONO_SWATCHES.length}
                </span>
              </div>
            )}
            <span className="px-3 py-1 rounded-full bg-[#06070A]/80 border border-[#7E83C2]/30 text-xs font-mono uppercase tracking-[0.2em] text-[#E4E7F0]">
              {currentSwatch.id} · {currentSwatch.label}
            </span>
          </div>
        </div>

        <div
          className="relative z-10 my-auto flex flex-col items-center justify-center pointer-events-none px-4 py-6"
          style={
            isScrollMode && !isReduced
              ? { transform: `translate3d(0, ${(0.5 - scrollProgress) * 26}px, 0)` }
              : undefined
          }
        >
          <div className="rounded-3xl bg-[#06070A]/70 backdrop-blur-xs border border-[#6366F1]/25 px-7 py-6 md:px-10 md:py-8 text-center max-w-2xl shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
            <h1
              className="text-center text-[#E4E7F0] font-serif tracking-tighter leading-none"
              style={{ fontSize: 'clamp(2rem, 5vw + 0.5rem, 4.1rem)', lineHeight: 0.92, letterSpacing: '-0.02em' }}
            >
              DEPTH<br />
              <span style={{ color: '#818CF8', fontWeight: 800 }}>SPHERES&nbsp;FRESNEL</span>
            </h1>
            <p className="mt-4 max-w-lg mx-auto text-center text-[#E4E7F0]/80 font-sans tracking-wide text-sm md:text-base">
              Monochromatic depth spheres with iridescent Fresnel rims — single-hue optical field.
            </p>
          </div>
        </div>

        {isScrollMode ? (
          <div ref={reelViewportRef} className="relative z-20 w-full overflow-hidden pointer-events-auto">
            <div
              ref={reelTrackRef}
              className="flex items-center gap-3 md:gap-4 w-max px-1 py-1 will-change-transform"
              style={{ transform: `translate3d(${-scrollProgress * maxReelShift}px, 0, 0)` }}
              role="tablist"
              aria-label="Monochromatic depth swatches"
            >
              {MONO_SWATCHES.map((sw, idx) => {
                const active = idx === activeIdx;
                return (
                  <button
                    key={sw.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`${sw.label} swatch`}
                    onClick={() => selectSwatch(idx)}
                    className={`flex items-center gap-3 px-4 py-2.5 rounded-2xl border transition-all duration-200 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CF8] ${
                      active
                        ? 'border-[#E4E7F0] bg-[#6366F1]/35 scale-[1.03] shadow-[0_0_24px_rgba(99,102,241,0.45)]'
                        : 'border-[#6366F1]/35 bg-[#06070A]/80 opacity-75 hover:opacity-100 hover:border-[#A5B4FC]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-white/40 shrink-0"
                      style={{ backgroundColor: sw.tone }}
                      aria-hidden="true"
                    />
                    <span className="text-left">
                      <span className="block font-mono text-[10px] tracking-[0.2em] uppercase text-[#A5B4FC]">
                        {sw.id} · SPREAD {sw.spread.toFixed(2)}
                      </span>
                      <span className="block font-sans text-xs font-semibold text-[#E4E7F0]">
                        {sw.label}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div
            className="relative z-20 flex flex-wrap gap-3 md:gap-4 justify-center pointer-events-auto"
            role="tablist"
            aria-label="Monochromatic depth swatches"
          >
            {MONO_SWATCHES.map((sw, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={sw.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`${sw.label} swatch`}
                  onClick={() => selectSwatch(idx)}
                  className={`relative w-12 h-12 md:w-14 md:h-14 rounded-full border transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CF8] ${
                    active
                      ? 'border-[#E4E7F0] bg-[#6366F1]/35 scale-110 shadow-[0_0_24px_rgba(99,102,241,0.5)]'
                      : 'border-[#6366F1]/45 bg-[#06070A]/75 hover:border-[#A5B4FC] hover:scale-105'
                  }`}
                >
                  <span className="flex items-center justify-center text-[#E4E7F0] font-mono text-xs md:text-sm font-bold">
                    {idx + 1}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <p className="sr-only" aria-live="polite">
          Active swatch {activeIdx + 1} of {MONO_SWATCHES.length}: {currentSwatch.label}.
        </p>
      </div>
    </section>
  );
}

export default COMP_077_MonochromaticVisualSystems;
