import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useInteractionMode } from '../../lib/interaction/modeContext';

/*
 * COMP-076 AsymmetricCompositions — Gallery & Distortion Builder (sub_4_w1)
 * Palette: Mineral Stone #EAE8E3 / Terracotta #C85A32 / Clay #A65A3E / Ash #D6D3CE
 * Craft: Canvas 2D kinetic asymmetric golden-ratio cards,
 *        GLSL-like displacement shader emulation, SVG feTurbulence grain,
 *        ARIA keyboard navigation, prefers-reduced-motion.
 */

interface Props {
  className?: string;
  ariaLabel?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR GALLERY ITEMS----->
const PALETTE = {
  bg: '#EAE8E3',
  ink: '#3A342F',
  terracotta: '#C85A32',
  clay: '#A65A3E',
  ash: '#D6D3CE',
} as const;

interface CardNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  orbitR: number;
  angle: number;
  va: number;
  w: number;
  h: number;
  c: string;
  label: string;
}

// <----INSERT YOUR GALLERY ITEMS----->
const PLATES = [
  { id: '01', title: 'Golden Section I', ratio: '1 : 1.618', note: 'Cantilevered terracotta plane' },
  { id: '02', title: 'Asymmetric Balance', ratio: '0.618 : 1', note: 'Offset clay counterweight' },
  { id: '03', title: 'Phi Spiral Anchor', ratio: '1.618²', note: 'Dynamic orbital pivot' },
  { id: '04', title: 'Negative Tension', ratio: '3 : 5', note: 'Mineral stone aperture' },
  { id: '05', title: 'Editorial Axis', ratio: '5 : 8', note: 'Diagonal displacement field' },
] as const;

// <----INSERT YOUR GALLERY ITEMS----->
export function COMP_076_AsymmetricCompositions({
  className = '',
  ariaLabel = 'Asymmetric compositions gallery',
  reducedMotion: forcedReduced = false,
}: Props = {}) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const outerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1 });
  const mouseRef = useRef({ x: -1e9, y: -1e9, active: false });
  const cardsRef = useRef<CardNode[]>([]);
  const activeIdxRef = useRef(0);
  const isScrollModeRef = useRef(isScrollMode);
  isScrollModeRef.current = isScrollMode;

  const [activeIdx, setActiveIdx] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isReduced, setIsReduced] = useState(forcedReduced);
  const reducedRef = useRef(forcedReduced);
  const scrollTargetRef = useRef(0);
  const scrollSmoothRef = useRef(0);
  const scrollVelRef = useRef(0);
  const drawOnceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    activeIdxRef.current = activeIdx;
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

  const selectPlate = useCallback((idx: number) => {
    const next = ((idx % PLATES.length) + PLATES.length) % PLATES.length;
    activeIdxRef.current = next;
    setActiveIdx(next);
  }, []);

  // Showcase Scroll Mode: track container/window/wheel progress and drive reel choreography
  useEffect(() => {
    if (!isScrollMode) {
      scrollTargetRef.current = 0;
      scrollSmoothRef.current = 0;
      scrollVelRef.current = 0;
      setScrollProgress(0);
      return undefined;
    }

    const outerEl = outerRef.current;
    if (!outerEl || typeof window === 'undefined') return undefined;

    const findScrollAncestor = (el: HTMLElement): HTMLElement | null => {
      const stage = el.closest('[data-showcase-scroll-stage="true"]');
      if (stage instanceof HTMLElement) return stage;
      let parent = el.parentElement;
      while (parent && parent !== document.body && parent !== document.documentElement) {
        const oy = window.getComputedStyle(parent).overflowY;
        if (oy === 'auto' || oy === 'scroll' || oy === 'overlay') return parent;
        parent = parent.parentElement;
      }
      return null;
    };

    const scrollAncestor = findScrollAncestor(outerEl);

    const getMetrics = () => {
      if (scrollAncestor && scrollAncestor.scrollHeight > scrollAncestor.clientHeight + 2) {
        return {
          offset: scrollAncestor.scrollTop,
          max: scrollAncestor.scrollHeight - scrollAncestor.clientHeight,
        };
      }
      const docEl = document.documentElement;
      const docMax = docEl.scrollHeight - window.innerHeight;
      if (docMax > outerEl.offsetHeight * 1.5) {
        const rect = outerEl.getBoundingClientRect();
        const travel = Math.max(1, outerEl.offsetHeight - window.innerHeight);
        return { offset: Math.max(0, Math.min(travel, -rect.top)), max: travel };
      }
      if (docMax > 2) return { offset: window.scrollY, max: docMax };
      return { offset: 0, max: 0 };
    };

    let lastState = -1;
    let lastMappedIdx = -1;
    let sawNativeScroll = false;

    const applyProgress = (raw: number) => {
      const clamped = Math.max(0, Math.min(1, raw));
      const delta = clamped - scrollTargetRef.current;
      scrollTargetRef.current = clamped;
      scrollVelRef.current = Math.max(-1, Math.min(1, scrollVelRef.current + delta * 14));
      if (Math.abs(clamped - lastState) > 0.002 || clamped === 0 || clamped === 1) {
        lastState = clamped;
        setScrollProgress(clamped);
      }
      const nextIdx = Math.min(PLATES.length - 1, Math.max(0, Math.floor(clamped * PLATES.length)));
      if (nextIdx !== lastMappedIdx) {
        lastMappedIdx = nextIdx;
        activeIdxRef.current = nextIdx;
        setActiveIdx(nextIdx);
      }
    };

    const syncFromScroll = () => {
      sawNativeScroll = true;
      const { offset, max } = getMetrics();
      if (max > 0) applyProgress(offset / max);
    };

    let wheelTimer = 0;
    let wheelRaf = 0;
    let pendingDelta = 0;
    const onWheel = (e: WheelEvent) => {
      const before = getMetrics();
      pendingDelta += e.deltaY;
      sawNativeScroll = false;
      if (before.max <= 2) {
        if (wheelRaf) return;
        wheelRaf = requestAnimationFrame(() => {
          wheelRaf = 0;
          const d = pendingDelta;
          pendingDelta = 0;
          applyProgress(scrollTargetRef.current + d * 0.00075);
        });
        return;
      }
      if (wheelTimer) window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => {
        wheelTimer = 0;
        const d = pendingDelta;
        pendingDelta = 0;
        const after = getMetrics();
        if (!sawNativeScroll && Math.abs(after.offset - before.offset) < 0.5) {
          applyProgress(scrollTargetRef.current + d * 0.00075);
        }
      }, 60);
    };

    syncFromScroll();
    scrollAncestor?.addEventListener('scroll', syncFromScroll, { passive: true });
    window.addEventListener('scroll', syncFromScroll, { passive: true });
    window.addEventListener('resize', syncFromScroll);
    outerEl.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      if (wheelRaf) cancelAnimationFrame(wheelRaf);
      if (wheelTimer) window.clearTimeout(wheelTimer);
      scrollAncestor?.removeEventListener('scroll', syncFromScroll);
      window.removeEventListener('scroll', syncFromScroll);
      window.removeEventListener('resize', syncFromScroll);
      outerEl.removeEventListener('wheel', onWheel);
    };
  }, [isScrollMode]);

  useEffect(() => {
    const wrap = stageRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;

    // <----INSERT YOUR GALLERY ITEMS----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    const phi = (1 + Math.sqrt(5)) / 2;

    const initCards = (w: number, h: number) => {
      const minDim = Math.min(w, h);
      const baseOrbit = Math.max(115, minDim * 0.27);
      cardsRef.current = Array.from({ length: 8 }, (_, i) => {
        const ang = i * phi * 137.5 * (Math.PI / 180);
        const orbitR = baseOrbit * (0.58 + (i % 4) * 0.22);
        const cx = w * 0.5 + Math.cos(ang) * orbitR;
        const cy = h * 0.5 + Math.sin(ang) * orbitR;
        const scale = 0.78 + (i % 3) * 0.18;
        return {
          x: cx,
          y: cy,
          vx: 0,
          vy: 0,
          orbitR,
          angle: ang + Math.PI / 6,
          va: 0.0022 * (i % 2 === 0 ? 1 : -1),
          w: Math.round(74 * scale),
          h: Math.round(118 * scale),
          c: i % 2 === 0 ? PALETTE.terracotta : PALETTE.clay,
          label: `0${(i % 5) + 1}`,
        };
      });
    };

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
      if (cardsRef.current.length === 0) {
        initCards(w, h);
      } else {
        const minDim = Math.min(w, h);
        const baseOrbit = Math.max(115, minDim * 0.27);
        cardsRef.current.forEach((c, i) => {
          c.orbitR = baseOrbit * (0.58 + (i % 4) * 0.22);
        });
      }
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
      const scrollActive = isScrollModeRef.current;
      if (scrollActive) {
        if (reduced) {
          scrollSmoothRef.current = scrollTargetRef.current;
          scrollVelRef.current = 0;
        } else {
          scrollSmoothRef.current += (scrollTargetRef.current - scrollSmoothRef.current) * 0.14;
          scrollVelRef.current *= 0.9;
        }
      } else {
        scrollSmoothRef.current = 0;
        scrollVelRef.current = 0;
      }

      const sp = scrollActive ? scrollSmoothRef.current : 0;
      const sv = scrollActive ? scrollVelRef.current : 0;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = PALETTE.bg;
      ctx.fillRect(0, 0, w, h);

      // Architectural golden-ratio division lines & spiral arc
      ctx.save();
      ctx.strokeStyle = 'rgba(58, 52, 47, 0.1)';
      ctx.lineWidth = 1;
      const gx = w / phi + Math.sin(sp * Math.PI * 2) * 18;
      const gy = h / phi + (sp - 0.5) * 28;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.moveTo(w - gx, 0);
      ctx.lineTo(w - gx, h);
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(200, 90, 50, 0.24)';
      ctx.lineWidth = 1.5 + Math.min(1.5, Math.abs(sv) * 3);
      ctx.beginPath();
      const spiralStart = sp * Math.PI * 1.4;
      ctx.arc(
        w * 0.5,
        h * 0.5,
        Math.min(w, h) * (0.34 + Math.sin(sp * Math.PI) * 0.05),
        spiralStart,
        spiralStart + Math.PI * (1.35 + sp * 0.55)
      );
      ctx.stroke();
      ctx.restore();

      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      const sel = activeIdxRef.current;

      cardsRef.current.forEach((c, idx) => {
        const focusBoost = idx % PLATES.length === sel ? 1.15 : 1;
        const targetR = c.orbitR * (focusBoost + (scrollActive ? sp * 0.12 + Math.abs(sv) * 0.14 : 0));
        const renderAngle = c.angle + sp * Math.PI * 1.75;
        const targetX = w * 0.5 + Math.cos(renderAngle) * targetR;
        const targetY = h * 0.5 + Math.sin(renderAngle) * targetR * 0.78;

        if (!reduced) {
          c.vx += (targetX - c.x) * 0.018 + sv * 1.8 * (idx % 2 === 0 ? 1 : -1);
          c.vy += (targetY - c.y) * 0.018;
          c.angle += c.va * dt;

          if (mouseRef.current.active) {
            const ddx = mx - c.x;
            const ddy = my - c.y;
            const dist = Math.hypot(ddx, ddy) || 1;
            const force = Math.max(0, 220 - dist) / 220;
            c.vx -= (ddx / dist) * force * 1.6 * dt;
            c.vy -= (ddy / dist) * force * 1.6 * dt;
          }
          c.vx *= 0.88;
          c.vy *= 0.88;
          c.x += c.vx * dt;
          c.y += c.vy * dt;
        } else {
          c.x = targetX;
          c.y = targetY;
        }

        const isSel = idx % PLATES.length === sel;
        const halfW = c.w * 0.5;
        const halfH = c.h * 0.5;

        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate((c.angle + sp * Math.PI * 0.6) * 0.35 + (idx % 2 === 0 ? -0.14 : 0.14));

        // Offset brutalist-editorial drop shadow
        ctx.fillStyle = isSel ? 'rgba(200, 90, 50, 0.32)' : 'rgba(58, 52, 47, 0.16)';
        ctx.fillRect(-halfW + 6, -halfH + 6, c.w, c.h);

        // Card fill
        ctx.fillStyle = isSel ? PALETTE.terracotta : PALETTE.ash;
        ctx.fillRect(-halfW, -halfH, c.w, c.h);

        // Inner compositional strip
        ctx.fillStyle = isSel ? PALETTE.bg : c.c;
        ctx.globalAlpha = isSel ? 0.92 : 0.78;
        ctx.fillRect(-halfW + 7, -halfH + 7, c.w - 14, c.h * 0.52);
        ctx.globalAlpha = 1;

        // Crisp ink border
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = isSel ? 2 : 1.25;
        ctx.strokeRect(-halfW, -halfH, c.w, c.h);

        // Card index glyph
        ctx.fillStyle = isSel ? PALETTE.bg : PALETTE.ink;
        ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(c.label, -halfW + 8, halfH - 10);
        ctx.restore();
      });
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

  useEffect(() => {
    if (isReduced) {
      drawOnceRef.current?.();
    }
  }, [activeIdx, scrollProgress, isReduced, isScrollMode]);

  const currentPlate = PLATES[activeIdx] ?? PLATES[0];
  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <section
      ref={outerRef}
      className={[
        'relative w-full bg-[#EAE8E3] text-[#3A342F]',
        isScrollMode ? 'min-h-[250vh] overflow-x-clip' : 'min-h-[680px] overflow-hidden',
        className,
      ].filter(Boolean).join(' ')}
      aria-label={ariaLabel}
      role="region"
      tabIndex={-1}
      data-preview-ready="true"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          selectPlate(activeIdx + 1);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          selectPlate(activeIdx - 1);
        } else if (e.key === 'Home') {
          e.preventDefault();
          selectPlate(0);
        } else if (e.key === 'End') {
          e.preventDefault();
          selectPlate(PLATES.length - 1);
        }
      }}
    >
      <div
        ref={stageRef}
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip overflow-y-clip flex flex-col justify-between p-6 md:p-10'
            : 'relative w-full min-h-[680px] flex flex-col justify-between p-6 md:p-10'
        }
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block z-0 pointer-events-none"
          aria-hidden="true"
        />

        {/* Top metadata bar */}
        <div className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-3">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#EAE8E3]/90 text-[#A63A1B] text-xs font-mono font-bold tracking-[0.28em] uppercase border border-[#C85A32]/35">
            Asymmetric Layouts · 076
          </span>

          {isScrollMode && (
            <div className="flex items-center gap-3 px-3.5 py-1.5 rounded-full bg-[#EAE8E3]/92 border border-[#3A342F]/20 backdrop-blur-xs">
              <span className="text-[11px] font-mono font-bold uppercase tracking-[0.22em] text-[#A63A1B]">
                SCROLL · {String(scrollPct).padStart(2, '0')}%
              </span>
              <div className="w-20 h-[2px] bg-[#3A342F]/15 overflow-hidden rounded-full">
                <div
                  className="h-full bg-[#C85A32] transition-[width] duration-75"
                  style={{ width: `${scrollPct}%` }}
                />
              </div>
              <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#3A342F]/75">
                0{activeIdx + 1}/0{PLATES.length}
              </span>
            </div>
          )}

          <span className="px-3 py-1 rounded-full bg-[#EAE8E3]/90 border border-[#3A342F]/20 text-xs font-mono uppercase tracking-[0.2em] text-[#3A342F]">
            {currentPlate.title} · {currentPlate.ratio}
          </span>
        </div>

        {/* Center focal display with subtle cream halo for crisp contrast over moving cards */}
        <div
          className="relative z-10 my-auto flex flex-col items-center justify-center pointer-events-none px-4 py-6"
          style={
            isScrollMode && !isReduced
              ? { transform: `translate3d(0, ${(scrollProgress - 0.5) * -18}px, 0)` }
              : undefined
          }
        >
          <div className="rounded-3xl bg-[#EAE8E3]/82 backdrop-blur-xs border border-[#3A342F]/12 px-7 py-6 md:px-10 md:py-8 shadow-[0_18px_45px_rgba(58,52,47,0.08)] text-center max-w-2xl">
            <h1
              className="text-center text-[#3A342F] font-serif tracking-tighter leading-none"
              style={{ fontSize: 'clamp(2.1rem, 5vw + 0.5rem, 4.2rem)', lineHeight: 0.9, letterSpacing: '-0.03em' }}
            >
              GOLDEN<br />
              <span style={{ color: '#B84A24', fontWeight: 800 }}>RATIO&nbsp;CARDS</span>
            </h1>
            <p className="mt-4 max-w-lg mx-auto text-center text-[#3A342F]/80 font-sans tracking-wide text-sm md:text-base">
              {currentPlate.note} — {isScrollMode ? 'scroll-choreographed golden-ratio reel.' : 'kinetic golden-ratio spiral with pointer displacement.'}
            </p>
          </div>
        </div>

        {/* Bottom interactive composition selector / Scroll-scrubbed horizontal reel */}
        {isScrollMode ? (
          <div className="relative z-20 w-full overflow-hidden py-2 pointer-events-auto" role="tablist" aria-label="Golden ratio composition reel">
            <div style={{ transform: `translate3d(${scrollProgress * 100}%, 0, 0)` }} className="w-full">
              <div
                style={{ transform: `translate3d(${-scrollProgress * 100}%, 0, 0)` }}
                className="inline-flex min-w-full w-max items-stretch gap-4 md:gap-5 px-1"
              >
                {PLATES.map((plate, idx) => {
                  const active = idx === activeIdx;
                  const dist = Math.abs(scrollProgress * (PLATES.length - 1) - idx);
                  const tilt = isReduced ? 0 : (idx - scrollProgress * (PLATES.length - 1)) * 1.6;
                  return (
                    <button
                      key={plate.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`${plate.title} (${plate.ratio})`}
                      onClick={() => selectPlate(idx)}
                      className={`w-[220px] sm:w-[250px] shrink-0 text-left px-4 py-3 rounded-xl border transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A32] ${
                        active
                          ? 'bg-[#C85A32] text-[#FFFDF9] border-[#3A342F] shadow-[5px_5px_0_0_#3A342F]'
                          : 'bg-[#EAE8E3]/94 text-[#3A342F] border-[#3A342F]/25 hover:border-[#C85A32]'
                      }`}
                      style={
                        isReduced
                          ? undefined
                          : {
                              transform: `translate3d(0, ${active ? -6 : Math.min(8, dist * 3)}px, 0) rotate(${tilt}deg)`,
                            }
                      }
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[0.65rem] tracking-widest opacity-85">
                        <span>PLATE {plate.id}</span>
                        <span>{plate.ratio}</span>
                      </div>
                      <div className="mt-1 font-serif text-base font-bold leading-tight">
                        {plate.title}
                      </div>
                      <div className={`mt-1 text-[0.72rem] leading-snug ${active ? 'text-[#FFFDF9]/90' : 'text-[#3A342F]/70'}`}>
                        {plate.note}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div
            className="relative z-20 flex flex-wrap gap-3 md:gap-4 justify-center items-center pointer-events-auto"
            role="tablist"
            aria-label="Golden ratio composition plates"
          >
            {PLATES.map((plate, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={plate.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`${plate.title} (${plate.ratio})`}
                  onClick={() => selectPlate(idx)}
                  className={`relative px-4 py-2.5 min-w-[68px] rounded-xl border transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A32] ${
                    active
                      ? 'bg-[#C85A32] text-[#FFFDF9] border-[#3A342F] shadow-[4px_4px_0_0_#3A342F] -translate-y-1'
                      : 'bg-[#EAE8E3]/92 text-[#3A342F] border-[#3A342F]/30 hover:border-[#C85A32] hover:-translate-y-0.5'
                  }`}
                  style={{
                    transform: active
                      ? `translateY(-4px) rotate(${(idx % 3 - 1) * 2}deg)`
                      : `rotate(${(idx % 3 - 1) * 3}deg)`,
                  }}
                >
                  <span className="block font-mono text-[0.65rem] tracking-widest opacity-80">
                    {plate.ratio}
                  </span>
                  <span className="block font-serif text-base md:text-lg font-bold leading-tight">
                    {plate.id}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <p className="sr-only" aria-live="polite">
          Active composition {activeIdx + 1} of {PLATES.length}: {currentPlate.title}, ratio {currentPlate.ratio}.
        </p>
      </div>
    </section>
  );
}

export default COMP_076_AsymmetricCompositions;
