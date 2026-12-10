import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useReducedMotion } from '../../motion/useReducedMotion';

/**
 * COMP-096 — Asymmetric Compositions
 * Visual world: Mineral Stone #eae8e3 / Copper #c85a32 / Deep Charcoal #141413
 * Technique: Canvas 2D pre-stamped mineral washes + faceted copper & obsidian shards +
 * staggered asymmetric Swiss-editorial strata cards + SVG feTurbulence divider.
 */

interface COMP096Props {
  className?: string;
  height?: number;
  speed?: number;
}

type BalanceLayout = 'left-weight' | 'diagonal' | 'cluster';

interface MineralBlob {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  amp: number;
}

interface MineralShard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  w: number;
  h: number;
  phase: number;
  dark: boolean;
}

const STRATA_NOTES: Array<{
  code: string;
  name: string;
  ratio: string;
  layout: BalanceLayout;
  scrollTarget: number;
  copy: string;
}> = [
  {
    code: '01',
    name: 'BASALT SHARDS',
    ratio: '62 / 38 SPLIT',
    layout: 'left-weight',
    scrollTarget: 0,
    copy: 'High-density left mass balanced by diagonal mineral drift.',
  },
  {
    code: '02',
    name: 'COPPER ORE',
    ratio: '1 : 1.618',
    layout: 'diagonal',
    scrollTarget: 0.5,
    copy: 'Faceted metallic polygons accelerate along scroll velocity.',
  },
  {
    code: '03',
    name: 'TRAVERTINE',
    ratio: 'OFFSET AXIS',
    layout: 'cluster',
    scrollTarget: 1,
    copy: 'Asymmetric negative space frames tactile stone grain.',
  },
];

function findScrollContainer(el: HTMLElement | null): HTMLElement | null {
  if (!el) return null;
  const stage = el.closest<HTMLElement>('[data-showcase-scroll-stage="true"]');
  if (stage) return stage;
  let cur: HTMLElement | null = el.parentElement;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const oy = window.getComputedStyle(cur).overflowY;
    if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && cur.scrollHeight > cur.clientHeight + 4) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
}

function readScrollProgress(outer: HTMLElement, scroller: HTMLElement | null): { progress: number; scrollable: boolean } {
  const outerRect = outer.getBoundingClientRect();
  if (scroller) {
    const maxScroll = scroller.scrollHeight - scroller.clientHeight;
    if (maxScroll > 4) {
      if (scroller.scrollHeight <= outerRect.height + 260) {
        return { progress: Math.min(1, Math.max(0, scroller.scrollTop / maxScroll)), scrollable: true };
      }
      const scrollerRect = scroller.getBoundingClientRect();
      const travel = Math.max(1, outerRect.height - scrollerRect.height);
      return { progress: Math.min(1, Math.max(0, (scrollerRect.top - outerRect.top) / travel)), scrollable: true };
    }
  }
  const doc = document.scrollingElement || document.documentElement;
  const vh = window.innerHeight || 720;
  const maxDoc = doc.scrollHeight - vh;
  if (maxDoc > 4) {
    if (doc.scrollHeight <= outerRect.height + 260) {
      return { progress: Math.min(1, Math.max(0, (window.scrollY || doc.scrollTop) / maxDoc)), scrollable: true };
    }
    const travel = Math.max(1, outerRect.height - vh);
    return { progress: Math.min(1, Math.max(0, -outerRect.top / travel)), scrollable: true };
  }
  return { progress: 0, scrollable: false };
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP_096_AsymmetricCompositions({
  className = '',
  height,
  speed = 1.0,
}: COMP096Props): React.ReactElement {
  const uid = useId().replace(/:/g, '');
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const timeRef = useRef(0);
  const speedRef = useRef(speed);
  const pausedRef = useRef(false);
  const reducedRef = useRef(false);
  const layoutRef = useRef<BalanceLayout>('left-weight');
  const targetProgressRef = useRef(0);
  const progressRef = useRef(0);
  const wheelVelRef = useRef(0);
  const lastPctRef = useRef(0);
  const activeNoteRef = useRef(0);
  const pointerRef = useRef({ x: -9999, y: -9999, down: false, active: false });
  const resetFnRef = useRef<() => void>(() => {});

  const reducedMotion = useReducedMotion();
  const [layout, setLayout] = useState<BalanceLayout>('left-weight');
  const [activeNote, setActiveNote] = useState(0);
  const [progressPct, setProgressPct] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    layoutRef.current = layout;
  }, [layout]);

  useEffect(() => {
    activeNoteRef.current = activeNote;
  }, [activeNote]);

  const applyProgress = useCallback((next: number) => {
    const clamped = Math.min(1, Math.max(0, next));
    targetProgressRef.current = clamped;
    const pct = Math.round(clamped * 100);
    if (pct !== lastPctRef.current) {
      lastPctRef.current = pct;
      setProgressPct(pct);
    }
    const nextNote = clamped < 0.34 ? 0 : clamped < 0.72 ? 1 : 2;
    if (nextNote !== activeNoteRef.current) {
      activeNoteRef.current = nextNote;
      const nextLayout = STRATA_NOTES[nextNote].layout;
      layoutRef.current = nextLayout;
      setActiveNote(nextNote);
      setLayout(nextLayout);
    }
  }, []);

  const scrollToProgress = useCallback(
    (target: number) => {
      const clamped = Math.min(1, Math.max(0, target));
      const outer = sectionRef.current;
      const behavior: ScrollBehavior = reducedRef.current ? 'auto' : 'smooth';
      if (outer) {
        const scroller = findScrollContainer(outer);
        if (scroller) {
          const maxScroll = scroller.scrollHeight - scroller.clientHeight;
          if (maxScroll > 4) {
            const outerRect = outer.getBoundingClientRect();
            const top =
              scroller.scrollHeight <= outerRect.height + 260
                ? clamped * maxScroll
                : scroller.scrollTop +
                  (outerRect.top - scroller.getBoundingClientRect().top) +
                  clamped * Math.max(1, outerRect.height - scroller.clientHeight);
            scroller.scrollTo({ top, behavior });
            return;
          }
        }
        const doc = document.scrollingElement || document.documentElement;
        const vh = window.innerHeight || 720;
        const maxDoc = doc.scrollHeight - vh;
        if (maxDoc > 4) {
          const outerRect = outer.getBoundingClientRect();
          const top =
            doc.scrollHeight <= outerRect.height + 260
              ? clamped * maxDoc
              : (window.scrollY || doc.scrollTop) + outerRect.top + clamped * Math.max(1, outerRect.height - vh);
          window.scrollTo({ top, behavior });
          return;
        }
      }
      applyProgress(clamped);
    },
    [applyProgress],
  );

  useEffect(() => {
    const outer = sectionRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!outer || !stage || !canvas) return undefined;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    let width = 1;
    let heightPx = 1;
    let prevProgress = 0;

    // Offscreen pre-baked soft mineral wash sprite (eliminates per-frame createRadialGradient)
    const washSprite = document.createElement('canvas');
    washSprite.width = 160;
    washSprite.height = 160;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const wctx = washSprite.getContext('2d');
    if (wctx) {
      const grad = wctx.createRadialGradient(80, 80, 0, 80, 80, 80);
      grad.addColorStop(0, 'rgba(200, 90, 50, 0.34)');
      grad.addColorStop(0.55, 'rgba(200, 90, 50, 0.11)');
      grad.addColorStop(1, 'rgba(200, 90, 50, 0)');
      wctx.fillStyle = grad;
      wctx.fillRect(0, 0, 160, 160);
    }

    const blobs: MineralBlob[] = [];
    const shards: MineralShard[] = [];

    const initMinerals = () => {
      blobs.length = 0;
      shards.length = 0;
      const mode = layoutRef.current;

      for (let i = 0; i < 14; i++) {
        let bx = width * 0.25;
        let by = heightPx * 0.5;
        if (mode === 'left-weight') {
          const left = i < 10;
          bx = width * (left ? 0.14 + (i % 5) * 0.06 : 0.72 + (i % 3) * 0.08);
          by = heightPx * (0.2 + ((i * 37) % 60) / 100);
        } else if (mode === 'diagonal') {
          const t = i / 13;
          bx = width * (0.12 + t * 0.76);
          by = heightPx * (0.8 - t * 0.6);
        } else {
          const angle = (i / 14) * Math.PI * 2;
          bx = width * 0.62 + Math.cos(angle) * (width * 0.16);
          by = heightPx * 0.52 + Math.sin(angle) * (heightPx * 0.24);
        }

        blobs.push({
          x: bx,
          y: by,
          vx: Math.cos(i * 1.7) * 0.28,
          vy: Math.sin(i * 1.3) * 0.28,
          radius: 56 + (i % 5) * 24,
          phase: i * 0.62,
          amp: 16 + (i % 4) * 8,
        });
      }

      for (let i = 0; i < 28; i++) {
        const t = i / 27;
        const sx =
          mode === 'left-weight'
            ? width * (0.48 + ((i * 19) % 44) / 100)
            : width * (0.15 + t * 0.72);
        const sy = heightPx * (0.16 + ((i * 29) % 68) / 100);
        shards.push({
          x: sx,
          y: sy,
          vx: Math.sin(i * 2.1) * 0.35,
          vy: Math.cos(i * 1.7) * 0.3,
          rot: i * 0.7,
          vrot: i % 2 === 0 ? 0.012 : -0.012,
          w: 14 + (i % 5) * 7,
          h: 6 + (i % 4) * 4,
          phase: i * 0.5,
          dark: i % 4 === 0,
        });
      }
    };

    resetFnRef.current = initMinerals;

    const scroller = findScrollContainer(outer);

    const onScroll = () => {
      if (disposed) return;
      const { progress, scrollable } = readScrollProgress(outer, scroller ?? findScrollContainer(outer));
      if (scrollable) applyProgress(progress);
    };

    const onWheel = (e: WheelEvent) => {
      if (disposed || Math.abs(e.deltaY) < 0.01) return;
      const impulse = (Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 160)) / 420;
      wheelVelRef.current = Math.max(-1.2, Math.min(1.2, wheelVelRef.current + impulse));
      const { scrollable } = readScrollProgress(outer, scroller ?? findScrollContainer(outer));
      if (!scrollable || !e.isTrusted) {
        applyProgress(targetProgressRef.current + e.deltaY / 1100);
      }
    };

    const resize = () => {
      if (disposed) return;
      const rect = stage.getBoundingClientRect();
      width = Math.max(320, rect.width);
      heightPx = Math.max(480, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(heightPx * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initMinerals();
      onScroll();
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      pointerRef.current.x = e.clientX - rect.left;
      pointerRef.current.y = e.clientY - rect.top;
      pointerRef.current.active = true;
    };
    const onPointerDown = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      pointerRef.current.x = e.clientX - rect.left;
      pointerRef.current.y = e.clientY - rect.top;
      pointerRef.current.down = true;
      pointerRef.current.active = true;
    };
    const onPointerUp = () => {
      pointerRef.current.down = false;
    };
    const onPointerLeave = () => {
      pointerRef.current.down = false;
      pointerRef.current.active = false;
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(stage);
    ro?.observe(outer);
    const wheelTarget: EventTarget = scroller?.dataset.showcaseScrollStage === 'true' ? scroller : outer;
    scroller?.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    wheelTarget.addEventListener('wheel', onWheel as EventListener, { passive: true });
    window.addEventListener('resize', resize);
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    stage.addEventListener('pointerleave', onPointerLeave);
    resize();

    const stepMinerals = (scrollImpulse: number) => {
      const px = pointerRef.current;

      for (let i = 0; i < blobs.length; i++) {
        const b = blobs[i];
        if (px.active) {
          const dx = b.x - px.x;
          const dy = b.y - px.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < 220) {
            const push = ((220 - dist) / 220) * (px.down ? 1.4 : 0.45);
            b.vx += (dx / dist) * push;
            b.vy += (dy / dist) * push;
          }
        }
        b.vy -= scrollImpulse * (0.35 + (i % 4) * 0.18);
        b.vx *= 0.97;
        b.vy *= 0.97;
        b.x += b.vx;
        b.y += b.vy;
        if (b.x < -b.radius) b.x = width + b.radius;
        if (b.x > width + b.radius) b.x = -b.radius;
        if (b.y < -b.radius) b.y = heightPx + b.radius;
        if (b.y > heightPx + b.radius) b.y = -b.radius;
      }

      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        if (px.active) {
          const dx = s.x - px.x;
          const dy = s.y - px.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < 180) {
            const push = ((180 - dist) / 180) * (px.down ? 2.2 : 0.7);
            s.vx += (dx / dist) * push;
            s.vy += (dy / dist) * push;
            s.vrot += px.down ? 0.02 : 0.004;
          }
        }
        s.vy -= scrollImpulse * (0.75 + (i % 5) * 0.25);
        s.vrot += scrollImpulse * (i % 2 === 0 ? 0.018 : -0.018);
        s.vx *= 0.96;
        s.vy *= 0.96;
        s.vrot = s.vrot * 0.96 + (i % 2 === 0 ? 0.008 : -0.008) * 0.04;
        s.x += s.vx;
        s.y += s.vy;
        s.rot += s.vrot;
        if (s.x < -40) s.x = width + 40;
        if (s.x > width + 40) s.x = -40;
        if (s.y < -40) s.y = heightPx + 40;
        if (s.y > heightPx + 40) s.y = -40;
      }
    };

    const drawMinerals = (p: number) => {
      ctx.clearRect(0, 0, width, heightPx);
      const t = timeRef.current;

      // Architectural asymmetric construction lines glide with scroll axis
      ctx.strokeStyle = 'rgba(20, 20, 19, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(width * (0.62 - p * 0.22), 0);
      ctx.lineTo(width * (0.62 - p * 0.22), heightPx);
      ctx.moveTo(0, heightPx * (0.34 + p * 0.26));
      ctx.lineTo(width, heightPx * (0.34 + p * 0.26));
      ctx.stroke();

      // Stamp mineral watercolor blobs with layered scroll parallax
      for (let i = 0; i < blobs.length; i++) {
        const b = blobs[i];
        const parallaxY = (p - 0.5) * -65 * (0.45 + (i % 4) * 0.25);
        const parallaxX = (p - 0.5) * (i % 2 === 0 ? 32 : -24);
        const rx = Math.sin(t * 0.5 + b.phase) * b.amp * 0.5 + parallaxX;
        const ry = Math.cos(t * 0.4 + b.phase) * b.amp * 0.5 + parallaxY;
        const size = b.radius * 2;
        ctx.drawImage(washSprite, b.x + rx - b.radius, b.y + ry - b.radius, size, size);

        // Delicate mineral contour ring
        if (i % 3 === 0) {
          ctx.beginPath();
          ctx.arc(b.x + rx, b.y + ry, b.radius * 0.62, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(200, 90, 50, 0.22)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // Draw faceted copper & basalt shards with scroll depth parallax
      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        const depth = 0.5 + (i % 5) * 0.28;
        const sx = Math.sin(t * 0.6 + s.phase) * 10 + (p - 0.5) * (i % 2 === 0 ? 48 : -36) * depth;
        const sy = Math.cos(t * 0.5 + s.phase) * 8 + (p - 0.5) * -95 * depth;
        ctx.save();
        ctx.translate(s.x + sx, s.y + sy);
        ctx.rotate(s.rot + p * (i % 2 === 0 ? 0.9 : -0.9));
        ctx.beginPath();
        ctx.moveTo(-s.w * 0.55, -s.h * 0.4);
        ctx.lineTo(s.w * 0.5, -s.h * 0.25);
        ctx.lineTo(s.w * 0.3, s.h * 0.55);
        ctx.lineTo(-s.w * 0.35, s.h * 0.3);
        ctx.closePath();
        ctx.fillStyle = s.dark ? '#141413' : '#c85a32';
        ctx.fill();
        ctx.strokeStyle = '#141413';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }
    };

    const animate = () => {
      if (disposed) return;
      rafRef.current = requestAnimationFrame(animate);
      progressRef.current += (targetProgressRef.current - progressRef.current) * (reducedRef.current ? 1 : 0.14);
      wheelVelRef.current *= 0.9;
      const scrollDelta = progressRef.current - prevProgress;
      prevProgress = progressRef.current;

      if (!reducedRef.current && !pausedRef.current) {
        timeRef.current += 0.016 * speedRef.current;
        stepMinerals(scrollDelta * 32 + wheelVelRef.current * 0.45);
      }
      drawMinerals(progressRef.current);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      scroller?.removeEventListener('scroll', onScroll);
      document.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('scroll', onScroll);
      wheelTarget.removeEventListener('wheel', onWheel as EventListener);
      window.removeEventListener('resize', resize);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      stage.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [applyProgress]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key.toLowerCase() === 'p') {
      e.preventDefault();
      setPaused((p) => !p);
    }
  }, []);

  const linePct = 34 + Math.round(progressPct * 0.26);

  return (
    <section
      ref={sectionRef}
      data-preview-ready="true"
      data-component="COMP-096"
      className={`relative w-full min-h-[240vh] overflow-x-clip bg-[#eae8e3] text-[#141413] ${className}`.trim()}
      aria-label="Asymmetric compositions procedural mineral blobs with floating copper shards"
      role="region"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      {/* Sticky Mineral Stage */}
      <div
        ref={stageRef}
        className="sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden flex flex-col justify-between p-6 md:p-10"
        style={height ? { height: `max(640px, ${height}px)` } : undefined}
      >
        {/* Interactive Canvas 2D mineral shards & strata (z-0, unoccluded) */}
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" aria-hidden="true" />

        {/* Transparent SVG feTurbulence hairline accent */}
        <svg className="pointer-events-none absolute inset-0 z-[1] w-full h-full" aria-hidden="true">
          <defs>
            <filter id={`mineralLine-${uid}`}>
              <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" result="n" />
              <feDisplacementMap
                in="SourceGraphic"
                in2="n"
                scale={reducedMotion ? 0 : Math.round(8 + progressPct * 0.14)}
              />
            </filter>
          </defs>
          <line
            x1="4%"
            y1={`${linePct}%`}
            x2="96%"
            y2={`${linePct}%`}
            stroke="#c85a32"
            strokeOpacity="0.35"
            strokeWidth="1.5"
            filter={`url(#mineralLine-${uid})`}
          />
        </svg>

        {/* Top Asymmetric Bar */}
        <header className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center gap-3 bg-[#eae8e3]/90 px-3 py-1.5 border-l-2 border-[#c85a32]">
            <span className="font-mono text-xs font-bold uppercase tracking-[0.24em] text-[#c85a32]">
              FOLIO 096 · MINERAL STRATA
            </span>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 bg-[#eae8e3]/90 border border-[#141413]/20 p-1">
            <div className="hidden sm:flex items-center gap-2 px-2 font-mono text-[11px] font-bold text-[#141413]">
              <div className="w-20 h-1.5 bg-[#141413]/15 overflow-hidden" aria-hidden="true">
                <div className="h-full bg-[#c85a32] transition-[width] duration-75" style={{ width: `${progressPct}%` }} />
              </div>
              <span className="tabular-nums w-9 text-right">{progressPct}%</span>
            </div>
            {(['left-weight', 'diagonal', 'cluster'] as BalanceLayout[]).map((mode, idx) => {
              const active = layout === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setLayout(mode);
                    setActiveNote(idx);
                    layoutRef.current = mode;
                    resetFnRef.current();
                    scrollToProgress(STRATA_NOTES[idx].scrollTarget);
                  }}
                  aria-pressed={active}
                  className="px-3 py-1 font-mono text-xs uppercase tracking-wider transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c85a32]"
                  style={{
                    backgroundColor: active ? '#141413' : 'transparent',
                    color: active ? '#eae8e3' : '#141413',
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  {mode.replace('-', ' ')}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => resetFnRef.current()}
              className="px-3 py-1 border-l border-[#141413]/20 font-mono text-xs uppercase tracking-wider hover:text-[#c85a32] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c85a32]"
            >
              Rebalance
            </button>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-pressed={paused}
              className="px-3 py-1 bg-[#c85a32] text-[#fffdf9] font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#141413] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c85a32]"
            >
              {paused ? 'Resume' : 'Pause'}
            </button>
          </div>
        </header>

        {/* Asymmetric Split Editorial Stage */}
        <div className="relative z-10 pointer-events-none grid grid-cols-1 md:grid-cols-12 gap-8 items-end my-auto py-8">
          <div className="md:col-span-7 bg-[#eae8e3]/80 backdrop-blur-xs p-5 border-l-4 border-[#141413]">
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-[#c85a32]">
              62 / 38 GOLDEN COUNTERWEIGHT · SCROLL {progressPct}%
            </div>
            <h2 className="mt-2 text-[clamp(2.1rem,5vw,3.9rem)] font-serif italic font-black tracking-tight text-[#141413] leading-[0.95] uppercase">
              ASYMMETRIC
              <br />
              COMPOSITION
            </h2>
            <p className="mt-4 max-w-md text-sm md:text-base text-[#141413]/80 leading-relaxed">
              Monumental stone weight anchored left while faceted copper ore shards cascade across open negative space.
            </p>
          </div>

          <div className="md:col-span-5 pointer-events-auto flex flex-col gap-2.5 md:pl-6">
            {STRATA_NOTES.map((item, idx) => {
              const selected = idx === activeNote;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => {
                    setActiveNote(idx);
                    setLayout(item.layout);
                    layoutRef.current = item.layout;
                    resetFnRef.current();
                    scrollToProgress(item.scrollTarget);
                  }}
                  aria-pressed={selected}
                  className="text-left p-3.5 border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c85a32]"
                  style={{
                    borderColor: selected ? '#c85a32' : 'rgba(20,20,19,0.2)',
                    backgroundColor: selected ? 'rgba(234,232,227,0.95)' : 'rgba(234,232,227,0.78)',
                    transform: `translateX(${idx * -10}px)`,
                  }}
                >
                  <div className="flex items-center justify-between font-mono text-[11px] font-bold tracking-wider">
                    <span style={{ color: selected ? '#c85a32' : '#141413' }}>
                      {item.code} / {item.name}
                    </span>
                    <span className="text-[#141413]/65">{item.ratio}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#141413]/80 leading-snug">{item.copy}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Mineral Telemetry */}
        <footer className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 border-t border-[#141413]/15 pt-4">
          <span className="bg-[#eae8e3]/85 px-2.5 py-1 font-mono text-xs text-[#c85a32] uppercase tracking-widest">
            {reducedMotion
              ? 'reduced motion · scroll to step strata'
              : 'scroll or hold pointer to scatter shards · press p to pause'}
          </span>
          <span className="bg-[#eae8e3]/85 px-2.5 py-1 font-mono text-xs font-bold text-[#141413]/75 uppercase tracking-wider tabular-nums">
            STRATA {progressPct}% · 28 SHARDS
          </span>
        </footer>
      </div>

      {/* Scrolled Mineral Strata Checkpoints */}
      <div className="relative z-10 pointer-events-none px-6 md:px-10 py-[12vh] pb-[18vh] space-y-[24vh]">
        {STRATA_NOTES.map((item, idx) => {
          const active = idx === activeNote;
          return (
            <article
              key={item.code}
              className="pointer-events-auto max-w-sm ml-auto border p-5 backdrop-blur-xs transition-colors"
              style={{
                borderColor: active ? '#c85a32' : 'rgba(20,20,19,0.22)',
                backgroundColor: active ? 'rgba(234,232,227,0.96)' : 'rgba(234,232,227,0.85)',
              }}
            >
              <div className="flex items-center justify-between font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#c85a32]">
                <span>
                  {item.code} · {item.name}
                </span>
                <span className="text-[#141413]/70">{item.ratio}</span>
              </div>
              <p className="mt-2 text-sm text-[#141413]/85 leading-relaxed">{item.copy}</p>
              <button
                type="button"
                onClick={() => {
                  setActiveNote(idx);
                  setLayout(item.layout);
                  layoutRef.current = item.layout;
                  scrollToProgress(item.scrollTarget);
                }}
                className="mt-3 px-3 py-1 font-mono text-[11px] uppercase tracking-wider border border-[#141413]/30 text-[#141413] hover:bg-[#141413] hover:text-[#eae8e3] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c85a32]"
              >
                Align {Math.round(item.scrollTarget * 100)}%
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default COMP_096_AsymmetricCompositions;
