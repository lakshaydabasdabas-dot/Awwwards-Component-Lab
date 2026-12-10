import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useInteractionMode } from '../../lib/interaction/modeContext';

export interface COMP081Props {
  /** Accessible label for screen readers. */
  ariaLabel?: string;
  /** Number of typographic gallery cards. */
  count?: number;
  /** Base rotation speed for the kinetic particle field. */
  speed?: number;
  /** When true, respects prefers-reduced-motion (freezes particles). */
  reducedMotion?: boolean;
}

const DEFAULT_COUNT = 6;

// <----INSERT YOUR GALLERY ITEMS----->
const ENTRIES = [
  {
    k: 'AKZIDENZ-GROTESK',
    v: 'A geometric sans-serif with neutral character.',
    ref: '1898 — Berthold Foundry',
    weight: '900',
  },
  {
    k: 'UNIVERS',
    v: 'Frutiger’s universal neo-grotesque matrix system.',
    ref: '1957 — Adrian Frutiger',
    weight: '800',
  },
  {
    k: 'HELVETICA',
    v: 'The iconic Swiss international grid typeface.',
    ref: '1957 — Haas Type Foundry',
    weight: '900',
  },
  {
    k: 'FOLIO',
    v: 'Grotesque clarity and rational structural rhythm.',
    ref: '1957 — Bauer Type Foundry',
    weight: '700',
  },
  {
    k: 'GILL SANS',
    v: 'Humanist warmth housed in geometric proportion.',
    ref: '1928 — Eric Gill',
    weight: '800',
  },
  {
    k: 'FUTURA',
    v: 'Pure modernist geometry, compass and straightedge.',
    ref: '1927 — Paul Renner',
    weight: '900',
  },
];

/**
 * COMP-081 — Swiss International Typography
 * Palette: Swiss Ivory (#F5F3EE) / Vermilion (#FF3B00) / Graphite (#141414)
 *
 * An editorial gallery built on Swiss International Style principles: asymmetrical
 * grid, variable-width optical typography using clamp(), kinetic Canvas 2D particle
 * and grid field, full keyboard ARIA, and prefers-reduced-motion. Mounts at frame 0.
 */
// <----INSERT YOUR GALLERY ITEMS----->
export function COMP081_SwissInternationalTypography({
  ariaLabel = 'Swiss international typography gallery',
  count = DEFAULT_COUNT,
  speed = 1,
  reducedMotion = false,
}: COMP081Props): React.ReactElement {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';

  const outerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: -9999, y: -9999, active: false });
  const timeRef = useRef(0);
  const currentIndexRef = useRef(0);
  const isScrollModeRef = useRef(isScrollMode);
  isScrollModeRef.current = isScrollMode;
  const scrollTargetRef = useRef(0);
  const scrollSmoothRef = useRef(0);
  const scrollVelRef = useRef(0);

  const visibleEntries = useMemo(
    () => ENTRIES.slice(0, Math.max(1, Math.min(count, ENTRIES.length))),
    [count],
  );
  const safeCount = visibleEntries.length;

  const [activeIndex, setActiveIndex] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isReduced, setIsReduced] = useState(reducedMotion);
  const speedRef = useRef(speed);
  const reducedRef = useRef(isReduced);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    reducedRef.current = isReduced;
  }, [isReduced]);

  useEffect(() => {
    if (activeIndex >= safeCount) {
      currentIndexRef.current = 0;
      setActiveIndex(0);
    }
  }, [activeIndex, safeCount]);

  const goToIndex = useCallback(
    (index: number) => {
      const next = ((index % safeCount) + safeCount) % safeCount;
      currentIndexRef.current = next;
      setActiveIndex(next);
    },
    [safeCount],
  );

  const goNext = useCallback(() => goToIndex(currentIndexRef.current + 1), [goToIndex]);
  const goPrev = useCallback(() => goToIndex(currentIndexRef.current - 1), [goToIndex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goToIndex(safeCount - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [safeCount, goNext, goPrev, goToIndex]);

  // prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    setIsReduced(reducedMotion || mql.matches);
    const handler = () => setIsReduced(reducedMotion || mql.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, [reducedMotion]);

  // Showcase Scroll Mode: track container/window/wheel progress and scrub Swiss reel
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
      const nextIdx = Math.min(safeCount - 1, Math.max(0, Math.floor(clamped * safeCount)));
      if (nextIdx !== lastMappedIdx) {
        lastMappedIdx = nextIdx;
        currentIndexRef.current = nextIdx;
        setActiveIndex(nextIdx);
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
  }, [isScrollMode, safeCount]);

  // Pointer tracking for particle repulsion
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      mouseRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        active: true,
      };
    };
    const onLeave = () => {
      mouseRef.current.active = false;
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  // Canvas 2D kinetic Swiss grid & particle field — mounts immediately at frame 0
  useEffect(() => {
    const el = stageRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return undefined;

    // <----INSERT YOUR GALLERY ITEMS----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    const particleCount = 72;
    let width = 0;
    let height = 0;
    let particles: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      baseX: number;
      baseY: number;
      phase: number;
      accent: boolean;
    }[] = [];

    const initParticles = () => {
      particles = [];
      for (let i = 0; i < particleCount; i++) {
        const bx = ((i % 12) + 0.5) * (width / 12) + (Math.random() - 0.5) * 24;
        const by = (Math.floor(i / 12) + 0.5) * (height / 6) + (Math.random() - 0.5) * 24;
        particles.push({
          x: bx,
          y: by,
          vx: 0,
          vy: 0,
          size: i % 5 === 0 ? 3.2 : 1.8,
          baseX: bx,
          baseY: by,
          phase: i * 0.55,
          accent: i % 5 === 0,
        });
      }
    };

    const resize = () => {
      if (disposed) return;
      width = Math.max(1, el.clientWidth);
      height = Math.max(1, el.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initParticles();
    };

    const draw = () => {
      if (disposed) return;
      rafRef.current = requestAnimationFrame(draw);

      const spd = speedRef.current;
      const reduced = reducedRef.current;
      const scrollActive = isScrollModeRef.current;
      if (!reduced) {
        timeRef.current += 0.016 * spd;
      }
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

      ctx.clearRect(0, 0, width, height);

      // Subtle Swiss architectural grid lines (pan laterally during Scroll Mode)
      const cols = 6;
      const rows = 4;
      const colStep = width / cols;
      const gridPan = sp * colStep * 2;
      const wrapX = (x: number) => ((x % width) + width) % width;

      ctx.strokeStyle = 'rgba(20, 20, 20, 0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = 0; c < cols; c++) {
        const gx = wrapX(colStep * c - gridPan);
        if (gx > 1 && gx < width - 1) {
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, height);
        }
      }
      for (let r = 1; r < rows; r++) {
        const gy = (height / rows) * r;
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
      }
      ctx.stroke();

      // Registration crosshairs at intersections
      ctx.strokeStyle = scrollActive ? 'rgba(255, 59, 0, 0.34)' : 'rgba(255, 59, 0, 0.25)';
      ctx.beginPath();
      for (let c = 0; c < cols; c++) {
        const gx = wrapX(colStep * c - gridPan);
        if (gx <= 6 || gx >= width - 6) continue;
        for (let r = 1; r < rows; r++) {
          const gy = (height / rows) * r;
          ctx.moveTo(gx - 5, gy);
          ctx.lineTo(gx + 5, gy);
          ctx.moveTo(gx, gy - 5);
          ctx.lineTo(gx, gy + 5);
        }
      }
      ctx.stroke();

      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      const pointerActive = mouseRef.current.active && !reduced;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const driftX = reduced ? 0 : Math.sin(timeRef.current + p.phase) * 8;
        const driftY = reduced ? 0 : Math.cos(timeRef.current * 0.8 + p.phase) * 8;
        const scrollWaveX = scrollActive ? Math.sin(sp * Math.PI * 3 + p.phase) * 18 - sv * 42 : 0;
        const scrollWaveY = scrollActive ? Math.cos(sp * Math.PI * 2 + p.phase) * 12 : 0;
        const targetX = p.baseX + driftX + scrollWaveX;
        const targetY = p.baseY + driftY + scrollWaveY;

        if (pointerActive) {
          const dx = p.x - mx;
          const dy = p.y - my;
          const dist = Math.hypot(dx, dy) || 0.001;
          if (dist < 140) {
            const force = ((140 - dist) / 140) * 1.4;
            p.vx += (dx / dist) * force;
            p.vy += (dy / dist) * force;
          }
        }

        p.vx += (targetX - p.x) * 0.18;
        p.vy += (targetY - p.y) * 0.18;
        p.vx *= 0.84;
        p.vy *= 0.84;
        p.x += p.vx;
        p.y += p.vy;

        // Anchor spring line
        ctx.beginPath();
        ctx.moveTo(p.baseX, p.baseY);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = p.accent ? 'rgba(255, 59, 0, 0.28)' : 'rgba(20, 20, 20, 0.14)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Particle dot
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        const nearMouse = pointerActive && Math.hypot(p.x - mx, p.y - my) < 140;
        ctx.fillStyle = nearMouse || p.accent ? '#ff3b00' : 'rgba(20, 20, 20, 0.45)';
        ctx.fill();
      }
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(el);
    window.addEventListener('resize', resize);
    resize();
    draw();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, []);

  const currentEntry = visibleEntries[activeIndex] ?? visibleEntries[0];
  const rmClass = isReduced ? 'reduce-motion' : '';
  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <section
      ref={outerRef}
      role="region"
      aria-label={ariaLabel}
      aria-roledescription="typography gallery"
      tabIndex={-1}
      className={`relative w-full bg-[#f5f3ee] text-[#141414] ${
        isScrollMode ? 'min-h-[250vh] overflow-x-clip' : 'min-h-[720px] overflow-hidden'
      } ${rmClass}`}
      data-preview-ready="true"
    >
      <div
        ref={stageRef}
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip overflow-y-clip flex flex-col justify-between p-6 md:p-12'
            : 'relative w-full min-h-[720px] flex flex-col justify-between p-6 md:p-12'
        }
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block z-0 pointer-events-none"
          aria-hidden="true"
        />

        <div
          className="absolute inset-0 pointer-events-none z-[1] bg-[radial-gradient(circle_at_70%_35%,transparent_15%,rgba(245,243,238,0.65)_85%)]"
          aria-hidden="true"
        />

        {/* Top row: Swiss grid masthead + active specimen focal readout */}
        <div className="relative z-10 pointer-events-none grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <header className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <div className="inline-flex items-center gap-3 px-3 py-1 border border-[#141414]/20 bg-[#f5f3ee]/85 text-[0.72rem] font-mono font-bold tracking-[0.22em] uppercase text-[#ff3b00]">
                <span>GRID 081</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#ff3b00]" aria-hidden="true" />
                <span>SWISS INTERNATIONAL</span>
              </div>
              {isScrollMode && (
                <div className="inline-flex items-center gap-2.5 px-3 py-1 border border-[#141414]/25 bg-[#f5f3ee]/90 text-[0.7rem] font-mono font-bold tracking-[0.2em] uppercase text-[#141414]">
                  <span className="text-[#ff3b00]">SCROLL · {String(scrollPct).padStart(2, '0')}%</span>
                  <span className="w-16 h-[2px] bg-[#141414]/15 overflow-hidden">
                    <span
                      className="block h-full bg-[#ff3b00]"
                      style={{ width: `${scrollPct}%` }}
                    />
                  </span>
                  <span>
                    {String(activeIndex + 1).padStart(2, '0')}/{String(safeCount).padStart(2, '0')}
                  </span>
                </div>
              )}
            </div>
            <h2 className="text-[clamp(2.3rem,5vw,4.5rem)] font-black tracking-tighter text-[#141414] leading-[0.94] uppercase">
              Typographic<br />
              <span className="text-[#ff3b00] italic">Systems</span>
            </h2>
            <p className="mt-4 max-w-md text-[0.95rem] text-[#141414]/75 tracking-wide font-medium leading-relaxed">
              Variable-width optical typesetting with <code className="font-mono text-[#ff3b00]">clamp()</code> and an asymmetrical rational grid.
            </p>
          </header>

          {/* Active specimen feature panel */}
          <div
            className="lg:col-span-5 lg:text-right flex flex-col lg:items-end justify-between border-t-2 lg:border-t-0 lg:border-l-2 border-[#141414]/15 pt-4 lg:pt-0 lg:pl-8 pointer-events-auto"
            style={
              isScrollMode && !isReduced
                ? { transform: `translate3d(0, ${(scrollProgress - 0.5) * -14}px, 0)` }
                : undefined
            }
          >
            <div className="font-mono text-xs uppercase tracking-[0.25em] text-[#ff3b00] font-bold">
              SPECIMEN {String(activeIndex + 1).padStart(2, '0')} / {String(safeCount).padStart(2, '0')}
            </div>
            <h3
              id="typo-current-key"
              className="mt-3 text-[clamp(1.75rem,3.6vw,3.15rem)] font-black tracking-tighter text-[#141414] leading-none italic"
            >
              {currentEntry.k}
            </h3>
            <p
              id="typo-current-value"
              className="mt-3 text-[0.95rem] text-[#141414]/80 font-medium leading-relaxed max-w-sm"
            >
              {currentEntry.v}
            </p>
            <div className="mt-2 font-mono text-[0.72rem] uppercase tracking-[0.18em] text-[#141414]/55">
              {currentEntry.ref}
            </div>

            <div className="mt-5 flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous typeface"
                className="px-3 py-1.5 border border-[#141414]/30 bg-[#f5f3ee]/90 text-xs font-mono font-bold uppercase tracking-widest hover:border-[#ff3b00] hover:text-[#ff3b00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00] transition-colors cursor-pointer"
              >
                ← Prev
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next typeface"
                className="px-3 py-1.5 border border-[#141414] bg-[#141414] text-[#f5f3ee] text-xs font-mono font-bold uppercase tracking-widest hover:bg-[#ff3b00] hover:border-[#ff3b00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00] transition-colors cursor-pointer"
              >
                Next →
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Swiss specimen index strip / Scroll-scrubbed horizontal reel */}
        {isScrollMode ? (
          <nav
            className="relative z-10 mt-6 pt-5 border-t border-[#141414]/20 w-full overflow-hidden"
            role="tablist"
            aria-label="Typography entries reel"
          >
            <div style={{ transform: `translate3d(${scrollProgress * 100}%, 0, 0)` }} className="w-full">
              <div
                style={{ transform: `translate3d(${-scrollProgress * 100}%, 0, 0)` }}
                className="inline-flex min-w-full w-max items-stretch gap-4 md:gap-5 px-0.5 py-1"
              >
                {visibleEntries.map((entry, i) => {
                  const active = i === activeIndex;
                  const scale = isReduced ? 1 : active ? 1.02 : 0.98;
                  return (
                    <button
                      key={entry.k}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-controls={`typo-${i}`}
                      data-index={String(i)}
                      onClick={() => goToIndex(i)}
                      className={`group w-[235px] sm:w-[270px] shrink-0 text-left p-4 border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00] cursor-pointer ${
                        active
                          ? 'border-[#ff3b00] bg-[#f5f3ee] shadow-[5px_5px_0_0_#ff3b00]'
                          : 'border-[#141414]/20 bg-[#f5f3ee]/92 hover:border-[#141414]/55'
                      }`}
                      style={{ transform: `scale(${scale})` }}
                    >
                      <div className="flex items-center justify-between font-mono text-[0.65rem] tracking-[0.2em] text-[#ff3b00] font-bold mb-1.5">
                        <span>0{i + 1}</span>
                        <span className="text-[#141414]/55">WT {entry.weight}</span>
                      </div>
                      <span
                        id={`typo-${i}`}
                        className={`block text-[clamp(0.9rem,1.25vw,1.1rem)] tracking-tighter leading-tight ${
                          active ? 'font-black text-[#141414]' : 'font-bold text-[#141414]/85'
                        }`}
                      >
                        {entry.k}
                      </span>
                      <span
                        className={`block mt-2 text-[0.7rem] font-mono tracking-wider transition-colors duration-200 ${
                          active ? 'text-[#141414]/85' : 'text-[#141414]/65 group-hover:text-[#141414]'
                        }`}
                      >
                        {entry.ref}
                      </span>
                      <span
                        className={`block h-[2px] mt-3 transition-all duration-300 ${
                          active ? 'bg-[#ff3b00] w-full' : 'bg-[#141414]/15 w-8 group-hover:w-14'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </nav>
        ) : (
          <nav
            className="relative z-10 mt-10 pt-6 border-t border-[#141414]/20 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4"
            role="tablist"
            aria-label="Typography entries"
          >
            {visibleEntries.map((entry, i) => {
              const active = i === activeIndex;
              return (
                <button
                  key={entry.k}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={`typo-${i}`}
                  data-index={String(i)}
                  onClick={() => goToIndex(i)}
                  className={`group text-left p-3 border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f5f3ee] cursor-pointer ${
                    active
                      ? 'border-[#ff3b00] bg-[#f5f3ee] shadow-[4px_4px_0_0_#ff3b00]'
                      : 'border-[#141414]/20 bg-[#f5f3ee]/92 hover:border-[#141414]/55'
                  }`}
                >
                  <span className="block font-mono text-[0.65rem] tracking-[0.2em] text-[#ff3b00] font-bold mb-1">
                    0{i + 1}
                  </span>
                  <span
                    id={`typo-${i}`}
                    className={`block text-[clamp(0.8rem,1.15vw,0.98rem)] tracking-tighter leading-tight ${
                      active ? 'font-black text-[#141414]' : 'font-bold text-[#141414]/85'
                    }`}
                  >
                    {entry.k}
                  </span>
                  <span
                    className={`block mt-2 text-[0.68rem] font-mono tracking-wider transition-colors duration-200 ${
                      active ? 'text-[#141414]/85' : 'text-[#141414]/65 group-hover:text-[#141414]'
                    }`}
                  >
                    {entry.ref}
                  </span>
                  <span
                    className={`block h-[2px] mt-3 transition-all duration-300 ${
                      active ? 'bg-[#ff3b00] w-full' : 'bg-[#141414]/15 w-8 group-hover:w-14'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </nav>
        )}

        <p className="sr-only" aria-live="polite">
          Entry {activeIndex + 1} of {safeCount}: {currentEntry.k}. Use arrow keys to navigate.
        </p>
      </div>
    </section>
  );
}

export default COMP081_SwissInternationalTypography;
