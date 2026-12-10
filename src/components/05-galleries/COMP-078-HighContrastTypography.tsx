import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useInteractionMode } from '../../lib/interaction/modeContext';

/*
 * COMP-078 HighContrastTypography — Gallery & Distortion Builder (sub_4_w1)
 * Palette: Editorial Bone #F6F1E7 / Burgundy #8B2635 / Ink #1A1210 / Gold #C9A227
 * Craft: Canvas 2D kinetic variable-width type planes, clamp() optical typography,
 *        contrast bars, SVG feTurbulence distortion, ARIA keyboard nav, prefers-reduced-motion.
 */

interface Props {
  className?: string;
  ariaLabel?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR GALLERY ITEMS----->
const PALETTE = {
  bg: '#F6F1E7',
  ink: '#1A1210',
  burgundy: '#8B2635',
  gold: '#C9A227',
  bone: '#F6F1E7',
} as const;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const WORDS = ['TYPE', 'CONTRAST', 'OPTICAL', 'SERIF', 'WIDTH'];

interface TypePlane {
  word: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  scale: number;
  vs: number;
  angle: number;
  va: number;
  c: string;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const SPECIMENS = [
  { id: 'T1', label: 'Serif Contrast', weight: 900, tracking: '-0.04em' },
  { id: 'T2', label: 'Optical Width', weight: 800, tracking: '-0.01em' },
  { id: 'T3', label: 'Editorial Rule', weight: 700, tracking: '0.04em' },
  { id: 'T4', label: 'Kinetic Scale', weight: 900, tracking: '-0.06em' },
] as const;

// <----INSERT YOUR GALLERY ITEMS----->
export function COMP_078_HighContrastTypography({
  className = '',
  ariaLabel = 'High-contrast typography gallery',
  reducedMotion: forcedReduced = false,
}: Props = {}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const outerRef = useRef<HTMLElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1 });
  const mouseRef = useRef({ x: -1e9, y: -1e9, active: false });
  const planesRef = useRef<TypePlane[]>([]);
  const activeIdxRef = useRef(0);
  const drawOnceRef = useRef<(() => void) | null>(null);
  const scrollTargetRef = useRef(0);
  const scrollCurrentRef = useRef(0);
  const scrollVelRef = useRef(0);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const isScrollModeRef = useRef(isScrollMode);

  const [activeIdx, setActiveIdx] = useState(0);
  const [isReduced, setIsReduced] = useState(forcedReduced);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [scrollSpeed, setScrollSpeed] = useState(0);
  const reducedRef = useRef(forcedReduced);

  useEffect(() => {
    activeIdxRef.current = activeIdx;
    if (reducedRef.current) drawOnceRef.current?.();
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

  const selectSpecimen = useCallback((idx: number) => {
    const next = ((idx % SPECIMENS.length) + SPECIMENS.length) % SPECIMENS.length;
    activeIdxRef.current = next;
    setActiveIdx(next);
  }, []);

  useEffect(() => {
    isScrollModeRef.current = isScrollMode;
    if (!isScrollMode) {
      scrollTargetRef.current = 0;
      scrollCurrentRef.current = 0;
      scrollVelRef.current = 0;
      setScrollProgress(0);
      setScrollSpeed(0);
      drawOnceRef.current?.();
      return;
    }

    const outerEl = outerRef.current;
    if (!outerEl || typeof window === 'undefined') return;

    const stage = outerEl.closest('[data-showcase-scroll-stage="true"]') as HTMLElement | null;
    let scrollEl: HTMLElement | null = stage;
    if (!scrollEl) {
      let cur = outerEl.parentElement;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        const oy = window.getComputedStyle(cur).overflowY;
        if (oy === 'auto' || oy === 'scroll') {
          scrollEl = cur;
          break;
        }
        cur = cur.parentElement;
      }
    }

    let wheelFallback = 0;
    let lastP = -1;
    let velTimer: number | undefined;

    const applyProgress = (rawP: number) => {
      const p = Math.min(1, Math.max(0, rawP));
      if (Math.abs(p - lastP) < 0.0005) return;
      const delta = lastP >= 0 ? p - lastP : 0;
      lastP = p;
      scrollTargetRef.current = p;
      const vel = Math.max(-1, Math.min(1, scrollVelRef.current + delta * 14));
      scrollVelRef.current = vel;
      if (reducedRef.current) {
        scrollCurrentRef.current = p;
        drawOnceRef.current?.();
      } else {
        setScrollSpeed(Math.abs(vel));
        if (velTimer) window.clearTimeout(velTimer);
        velTimer = window.setTimeout(() => setScrollSpeed(0), 140);
      }
      setScrollProgress(p);
      const nextIdx = Math.min(SPECIMENS.length - 1, Math.floor(p * SPECIMENS.length));
      setActiveIdx((prev) => (prev === nextIdx ? prev : nextIdx));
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

    scrollEl?.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    outerEl.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      if (velTimer) window.clearTimeout(velTimer);
      scrollEl?.removeEventListener('scroll', onScroll);
      window.removeEventListener('scroll', onScroll);
      outerEl.removeEventListener('wheel', onWheel);
    };
  }, [isScrollMode]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;

    // <----INSERT YOUR GALLERY ITEMS----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    const anchors: Array<[number, number, number]> = [
      [0.16, 0.24, -0.06],
      [0.84, 0.24, 0.05],
      [0.14, 0.72, 0.04],
      [0.85, 0.73, -0.05],
      [0.5, 0.16, 0.02],
    ];

    planesRef.current = WORDS.map((word, i) => ({
      word,
      x: anchors[i][0],
      y: anchors[i][1],
      vx: (i % 2 === 0 ? 1 : -1) * 0.00035,
      vy: (i % 3 === 0 ? 1 : -1) * 0.00028,
      scale: 0.92 + (i % 3) * 0.12,
      vs: 0.0004 * (i % 2 === 0 ? 1 : -1),
      angle: anchors[i][2],
      va: 0.0004 * (i % 2 === 0 ? 1 : -1),
      c: i % 2 === 0 ? PALETTE.burgundy : PALETTE.ink,
    }));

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

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = PALETTE.bg;
      ctx.fillRect(0, 0, w, h);

      const reduced = reducedRef.current;
      if (!reduced) {
        scrollCurrentRef.current += (scrollTargetRef.current - scrollCurrentRef.current) * 0.14;
        scrollVelRef.current *= 0.9;
      } else {
        scrollCurrentRef.current = scrollTargetRef.current;
        scrollVelRef.current = 0;
      }
      const scrollProg = isScrollModeRef.current ? scrollCurrentRef.current : 0;
      const scrollVel = isScrollModeRef.current ? scrollVelRef.current : 0;

      const modeBoost = 1 + activeIdxRef.current * 0.22;
      const barTime = (reduced ? 0.6 : now * 0.0014) * modeBoost + scrollProg * 5.2;

      // Perimeter architectural contrast bars & baselines (kept clear of center headline)
      [0, 1, 2, 3, 4, 5].forEach((bi) => {
        const bx = (bi + 0.5) * (w / 6);
        const bw = 14 + Math.sin(barTime + bi * 0.9) * (10 + Math.abs(scrollVel) * 14);
        const bh = h * (0.26 + Math.cos(barTime * 0.8 + bi) * 0.08);
        const by = bi % 2 === 0 ? 0 : h - bh;
        ctx.fillStyle = bi % 2 === 0 ? 'rgba(26, 18, 16, 0.09)' : 'rgba(139, 38, 53, 0.12)';
        ctx.fillRect(bx - bw * 0.5, by, bw, bh);
      });

      // Horizontal editorial hairline rules
      ctx.strokeStyle = 'rgba(26, 18, 16, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w * 0.06, h * 0.22);
      ctx.lineTo(w * 0.94, h * 0.22);
      ctx.moveTo(w * 0.06, h * 0.78);
      ctx.lineTo(w * 0.94, h * 0.78);
      ctx.stroke();

      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      const fontSizePx = Math.round(Math.min(46, Math.max(22, w * 0.036)));

      planesRef.current.forEach((p, idx) => {
        if (!reduced) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.scale += p.vs * dt;
          p.angle += p.va * dt;
          if (p.x < 0.09 || p.x > 0.91) p.vx *= -1;
          if (p.y < 0.13 || p.y > 0.84) p.vy *= -1;
          if (p.scale < 0.82 || p.scale > 1.24) p.vs *= -1;
          if (p.angle < -0.18 || p.angle > 0.18) p.va *= -1;
        }

        const parallaxX = isScrollModeRef.current
          ? (0.5 - scrollProg) * (idx % 2 === 0 ? 0.24 : -0.18)
          : 0;
        const parallaxY = isScrollModeRef.current
          ? (0.5 - scrollProg) * 0.06 * (idx - 2)
          : 0;
        const nx = (p.x + parallaxX) * w;
        const ny = (p.y + parallaxY) * h;

        if (mouseRef.current.active && !reduced) {
          const ddx = mx - nx;
          const ddy = my - ny;
          const dist = Math.hypot(ddx, ddy) || 1;
          if (dist < 220) {
            const force = (220 - dist) / 220;
            p.vx -= (ddx / dist) * force * 0.00025 * dt;
            p.vy -= (ddy / dist) * force * 0.00025 * dt;
          }
        }

        const isHighlighted = idx % SPECIMENS.length === activeIdxRef.current;
        const scrollScale = p.scale * (1 + Math.abs(scrollVel) * 0.16);
        const scrollTilt = p.angle + (isScrollModeRef.current ? (scrollProg - 0.5) * 0.14 * (idx % 2 === 0 ? 1 : -1) : 0);
        ctx.save();
        ctx.translate(nx, ny);
        ctx.rotate(scrollTilt);
        ctx.scale(scrollScale, scrollScale);
        ctx.font = `900 ${fontSizePx}px Georgia, "Times New Roman", serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = isHighlighted ? 0.92 : 0.42;
        ctx.lineWidth = isHighlighted ? 2.5 : 1.5;
        ctx.strokeStyle = p.c;
        ctx.strokeText(p.word, 0, 0);
        if (isHighlighted) {
          ctx.fillStyle = p.c;
          ctx.globalAlpha = 0.18;
          ctx.fillText(p.word, 0, 0);
        }
        ctx.restore();
      });
    };

    const loop = (now: number) => {
      if (disposed) return;
      drawFrame(now);
      if (!reducedRef.current) {
        rafRef.current = requestAnimationFrame(loop);
      }
    };

    drawOnceRef.current = () => drawFrame(performance.now());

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

  const currentSpec = SPECIMENS[activeIdx] ?? SPECIMENS[0];

  return (
    <section
      ref={outerRef}
      className={[
        isScrollMode
          ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#F6F1E7] text-[#1A1210]'
          : 'relative w-full min-h-[680px] bg-[#F6F1E7] text-[#1A1210] overflow-hidden',
        className,
      ].filter(Boolean).join(' ')}
      aria-label={ariaLabel}
      role="region"
      tabIndex={-1}
      data-preview-ready="true"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          selectSpecimen(activeIdx + 1);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          selectSpecimen(activeIdx - 1);
        } else if (e.key === 'Home') {
          e.preventDefault();
          selectSpecimen(0);
        } else if (e.key === 'End') {
          e.preventDefault();
          selectSpecimen(SPECIMENS.length - 1);
        }
      }}
    >
      <div
        ref={wrapRef}
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip overflow-y-hidden flex flex-col justify-between p-6 md:p-10'
            : 'relative w-full min-h-[680px] flex flex-col justify-between p-6 md:p-10'
        }
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block z-0 pointer-events-none"
          aria-hidden="true"
        />

        {/* SVG feTurbulence optical distortion emblem behind center focal composition */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-[1] opacity-25" aria-hidden="true">
          <defs>
            <filter id="distort-078" x="-15%" y="-15%" width="130%" height="130%">
              <feTurbulence type="turbulence" baseFrequency="0.012" numOctaves="2" result="noise" seed={14} />
              <feDisplacementMap
                in="SourceGraphic"
                in2="noise"
                scale={isReduced ? 0 : 10 + Math.round(Math.min(22, scrollSpeed * 32))}
                xChannelSelector="R"
                yChannelSelector="B"
              />
            </filter>
          </defs>
          <circle
            cx="50%"
            cy="50%"
            r="190"
            fill="none"
            stroke="#8B2635"
            strokeWidth="2"
            strokeDasharray="10 8"
            filter="url(#distort-078)"
            style={{
              transform: isScrollMode && !isReduced ? `rotate(${scrollProgress * 90}deg)` : undefined,
              transformOrigin: '50% 50%',
            }}
          />
        </svg>

        <div className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-3">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#F6F1E7]/90 text-[#8B2635] text-xs font-mono font-bold tracking-[0.28em] uppercase border border-[#8B2635]/35">
            Optical Typography · 078
          </span>
          <div className="flex flex-wrap items-center gap-3">
            {isScrollMode && (
              <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#F6F1E7]/90 border border-[#8B2635]/30 text-xs font-mono uppercase tracking-[0.18em] text-[#8B2635]">
                <span>SCROLL · {String(Math.round(scrollProgress * 100)).padStart(2, '0')}%</span>
                <span className="w-14 h-[2px] bg-[#1A1210]/15 overflow-hidden block" aria-hidden="true">
                  <span
                    className="block h-full bg-[#8B2635]"
                    style={{ width: `${Math.round(scrollProgress * 100)}%` }}
                  />
                </span>
              </div>
            )}
            <span className="px-3 py-1 rounded-full bg-[#F6F1E7]/90 border border-[#1A1210]/20 text-xs font-mono uppercase tracking-[0.2em] text-[#1A1210]">
              {currentSpec.id} · {currentSpec.label} · 0{activeIdx + 1}/0{SPECIMENS.length}
            </span>
          </div>
        </div>

        <div className="relative z-10 my-auto flex flex-col items-center justify-center pointer-events-none px-4 py-6">
          <div
            className="rounded-3xl bg-[#F6F1E7]/85 backdrop-blur-xs border border-[#1A1210]/15 px-7 py-6 md:px-10 md:py-8 shadow-[0_18px_45px_rgba(26,18,16,0.08)] text-center max-w-2xl"
            style={{
              transform:
                isScrollMode && !isReduced
                  ? `translate3d(${(0.5 - scrollProgress) * 26}px, ${(0.5 - scrollProgress) * -12}px, 0)`
                  : undefined,
            }}
          >
            <h1
              className="text-center text-[#1A1210] font-serif tracking-tighter leading-none transition-all duration-300"
              style={{
                fontSize: 'clamp(2rem, 5vw + 0.5rem, 4.3rem)',
                lineHeight: 0.88,
                letterSpacing: currentSpec.tracking,
                fontWeight: currentSpec.weight,
              }}
            >
              VARIABLE<br />
              <span style={{ color: '#8B2635', fontWeight: 900 }}>WIDTH&nbsp;TYPE</span>
            </h1>
            <p className="mt-4 max-w-lg mx-auto text-center text-[#1A1210]/80 font-sans tracking-wide text-sm md:text-base">
              Optical <code className="font-mono text-[#8B2635]">clamp()</code> letterforms, kinetic contrast bars, and SVG turbulence displacement.
            </p>
          </div>
        </div>

        {isScrollMode ? (
          <div
            className="relative z-20 w-full overflow-hidden py-2 pointer-events-auto"
            role="tablist"
            aria-label="Optical typography specimens"
          >
            <div
              className={`flex items-center gap-3 w-max ${isReduced ? '' : 'transition-transform duration-150 ease-out'}`}
              style={{
                transform: `translateX(calc(50% - 86px - ${
                  (isReduced ? activeIdx / Math.max(1, SPECIMENS.length - 1) : scrollProgress) *
                  (SPECIMENS.length - 1) *
                  184
                }px))`,
              }}
            >
              {SPECIMENS.map((spec, idx) => {
                const active = idx === activeIdx;
                return (
                  <button
                    key={spec.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`${spec.label} specimen`}
                    onClick={() => selectSpecimen(idx)}
                    className={`relative w-[172px] shrink-0 px-4 py-2.5 rounded-xl border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635] ${
                      isReduced ? '' : 'transition-all duration-200'
                    } ${
                      active
                        ? 'bg-[#8B2635] text-[#F6F1E7] border-[#1A1210] shadow-[4px_4px_0_0_#1A1210] -translate-y-1'
                        : 'bg-[#F6F1E7]/92 text-[#1A1210] border-[#1A1210]/30 opacity-75 hover:opacity-100 hover:border-[#8B2635]'
                    }`}
                  >
                    <span className="block font-serif text-base md:text-lg font-black leading-none">
                      {spec.id}
                    </span>
                    <span className="block mt-1 font-mono text-[0.65rem] uppercase tracking-wider opacity-85 truncate">
                      {spec.label}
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
            aria-label="Optical typography specimens"
          >
            {SPECIMENS.map((spec, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={spec.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`${spec.label} specimen`}
                  onClick={() => selectSpecimen(idx)}
                  className={`relative px-4 py-2.5 min-w-[100px] rounded-xl border transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635] ${
                    active
                      ? 'bg-[#8B2635] text-[#F6F1E7] border-[#1A1210] shadow-[4px_4px_0_0_#1A1210] -translate-y-1'
                      : 'bg-[#F6F1E7]/92 text-[#1A1210] border-[#1A1210]/30 hover:border-[#8B2635] hover:-translate-y-0.5'
                  }`}
                >
                  <span className="block font-serif text-base md:text-lg font-black leading-none">
                    {spec.id}
                  </span>
                  <span className="block mt-1 font-mono text-[0.65rem] uppercase tracking-wider opacity-85">
                    {spec.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <p className="sr-only" aria-live="polite">
          Active specimen {activeIdx + 1} of {SPECIMENS.length}: {currentSpec.label}.
        </p>
      </div>
    </section>
  );
}

export default COMP_078_HighContrastTypography;
