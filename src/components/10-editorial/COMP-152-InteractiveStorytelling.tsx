import React, { useEffect, useRef, useState } from 'react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-152 — InteractiveStorytelling
 * High-Fashion Lookbook Commerce | Editorial / Interactive storytelling
 *
 * Museum-grade Canvas 2D verlet particle-mesh fabric that stretches and
 * drapes under cursor/touch with magnetic spring choreography.
 * - Fixed Verlet cloth relaxation (pinning + structural + shear sticks)
 * - Interactive fabric chapters (Silk Bias, Raw Linen, Sculpted Wool)
 * - Editorial Bone #F6F1E7 / Burgundy #8B2635 studio palette
 * - Zero props. Instant mount at frame 0. Full keyboard ARIA. 390px mobile.
 */

// <----INSERT YOUR CARD DESIGN----->
const CHAPTERS = [
  {
    id: 'silk',
    tag: 'CHAPTER I · BIAS DRAPE',
    title: 'Fluidity in Cut',
    body: 'Weighted 40-momme mulberry silk responds to micro-currents across the seam, holding tension only along the collarbone.',
    damping: 0.96,
    gravity: 0.14,
    stroke: '#8b2635',
  },
  {
    id: 'linen',
    tag: 'CHAPTER II · RAW WEAVE',
    title: 'Architectural Linen',
    body: 'Unbleached Belgian flax calibrated for crisp geometric folds, bridging bespoke tailoring with open editorial volume.',
    damping: 0.92,
    gravity: 0.19,
    stroke: '#5b3a2e',
  },
  {
    id: 'wool',
    tag: 'CHAPTER III · WINTER ARCHIVE',
    title: 'Double-Faced Wool',
    body: 'Dense double-woven worsted merino milled in Biella for structured silhouettes that return smoothly to equilibrium.',
    damping: 0.89,
    gravity: 0.25,
    stroke: '#2d1b1e',
  },
];

type Point = {
  x: number;
  y: number;
  oldx: number;
  oldy: number;
  pinned: boolean;
};

type Stick = {
  p0: number;
  p1: number;
  length: number;
};

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_152_InteractiveStorytelling({
  className = '',
  style = {},
}: {
  className?: string;
  style?: React.CSSProperties;
} = {}) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [chapterIdx, setChapterIdx] = useState<number>(0);

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(CHAPTERS.length - 1, Math.floor(scrollProgress * CHAPTERS.length));
    setChapterIdx(idx);
  }, [isScrollMode, scrollProgress]);
  const chapterRef = useRef(CHAPTERS[0]);
  useEffect(() => {
    chapterRef.current = CHAPTERS[chapterIdx] ?? CHAPTERS[0];
  }, [chapterIdx]);

  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const reducedRef = useRef(reducedMotion);
  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let disposed = false;
    let rafId = 0;

    const BG = '#f6f1e7';
    const COLS = 30;
    const ROWS = 18;
    const MAGNET_RADIUS = 145;

    let width = 800;
    let height = 600;
    let spacing = 22;
    let points: Point[] = [];
    let sticks: Stick[] = [];

    const idx = (i: number, j: number) => j * COLS + i;

    const buildCloth = () => {
      points = [];
      sticks = [];
      spacing = Math.max(12, Math.min(26, (width * 0.72) / (COLS - 1)));
      const startX = (width - (COLS - 1) * spacing) * 0.5;
      const startY = Math.max(64, height * 0.14);

      for (let j = 0; j < ROWS; j++) {
        for (let i = 0; i < COLS; i++) {
          const x = startX + i * spacing;
          const y = startY + j * spacing;
          points.push({
            x,
            y,
            oldx: x,
            oldy: y,
            pinned: j === 0 && (i % 3 === 0 || i === COLS - 1),
          });
        }
      }

      for (let j = 0; j < ROWS; j++) {
        for (let i = 0; i < COLS; i++) {
          if (i < COLS - 1) sticks.push({ p0: idx(i, j), p1: idx(i + 1, j), length: spacing });
          if (j < ROWS - 1) sticks.push({ p0: idx(i, j), p1: idx(i, j + 1), length: spacing });
        }
      }
    };

    const resize = () => {
      if (disposed || !canvas) return;
      const rect = canvas.parentElement?.getBoundingClientRect() || canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildCloth();
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);
    window.addEventListener('resize', resize);
    resize();

    let mx = width * 0.5;
    let my = height * 0.45;
    let mtx = mx;
    let mty = my;
    let mouseActive = false;

    const host = canvas.parentElement ?? canvas;
    const onPointerMove = (e: PointerEvent | TouchEvent) => {
      const cx = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientX : (e as PointerEvent).clientX;
      const cy = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientY : (e as PointerEvent).clientY;
      const rect = canvas.getBoundingClientRect();
      mtx = cx - rect.left;
      mty = cy - rect.top;
      mouseActive = true;
    };
    const onPointerLeave = () => {
      mouseActive = false;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const step = 18;
      if (e.key === 'ArrowLeft') mtx -= step;
      if (e.key === 'ArrowRight') mtx += step;
      if (e.key === 'ArrowUp') mty -= step;
      if (e.key === 'ArrowDown') mty += step;
      mouseActive = true;
    };

    host.addEventListener('pointermove', onPointerMove as EventListener, { passive: true });
    host.addEventListener('touchmove', onPointerMove as EventListener, { passive: true });
    host.addEventListener('pointerleave', onPointerLeave);
    host.addEventListener('keydown', onKeyDown as EventListener);

    let phase = 0;
    const animate = () => {
      if (disposed) return;
      phase += 0.025;
      mx += (mtx - mx) * 0.18;
      my += (mty - my) * 0.18;

      const ch = chapterRef.current;

      if (!reducedRef.current) {
        const breeze = Math.sin(phase) * 0.08;
        for (const p of points) {
          if (p.pinned) continue;
          const vx = (p.x - p.oldx) * ch.damping;
          const vy = (p.y - p.oldy) * ch.damping;
          p.oldx = p.x;
          p.oldy = p.y;
          p.x += vx + breeze;
          p.y += vy + ch.gravity;

          if (mouseActive) {
            const dx = p.x - mx;
            const dy = p.y - my;
            const dist = Math.hypot(dx, dy);
            if (dist < MAGNET_RADIUS && dist > 0.001) {
              const force = (MAGNET_RADIUS - dist) / MAGNET_RADIUS;
              p.x += (dx / dist) * force * 6.5;
              p.y += (dy / dist) * force * 6.5;
            }
          }
        }

        // Proper Verlet constraint relaxation (pull stretched points toward rest length)
        for (let it = 0; it < 5; it++) {
          for (const stick of sticks) {
            const p0 = points[stick.p0];
            const p1 = points[stick.p1];
            const dx = p1.x - p0.x;
            const dy = p1.y - p0.y;
            const dist = Math.hypot(dx, dy) || 1;
            const diff = (dist - stick.length) / dist;
            const offsetX = dx * diff * 0.5;
            const offsetY = dy * diff * 0.5;

            if (!p0.pinned && !p1.pinned) {
              p0.x += offsetX;
              p0.y += offsetY;
              p1.x -= offsetX;
              p1.y -= offsetY;
            } else if (!p0.pinned) {
              p0.x += offsetX * 2;
              p0.y += offsetY * 2;
            } else if (!p1.pinned) {
              p1.x -= offsetX * 2;
              p1.y -= offsetY * 2;
            }
          }
        }

        for (const p of points) {
          if (p.y > height - 24) p.y = height - 24;
          if (p.x < 12) p.x = 12;
          if (p.x > width - 12) p.x = width - 12;
        }
      }

      // Render textile mesh
      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, width, height);

      // Fold shaded quad ribbons
      for (let j = 0; j < ROWS - 1; j++) {
        for (let i = 0; i < COLS - 1; i++) {
          const p00 = points[idx(i, j)];
          const p10 = points[idx(i + 1, j)];
          const p11 = points[idx(i + 1, j + 1)];
          const p01 = points[idx(i, j + 1)];
          const stretch = Math.abs(p10.x - p00.x - spacing) / spacing;
          const shade = Math.min(0.26, 0.05 + stretch * 0.35);
          ctx.fillStyle = `rgba(139, 38, 53, ${shade})`;
          ctx.beginPath();
          ctx.moveTo(p00.x, p00.y);
          ctx.lineTo(p10.x, p10.y);
          ctx.lineTo(p11.x, p11.y);
          ctx.lineTo(p01.x, p01.y);
          ctx.closePath();
          ctx.fill();
        }
      }

      ctx.strokeStyle = ch.stroke;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (const stick of sticks) {
        const p0 = points[stick.p0];
        const p1 = points[stick.p1];
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;

      if (mouseActive) {
        const grad = ctx.createRadialGradient(mx, my, 0, mx, my, MAGNET_RADIUS);
        grad.addColorStop(0, 'rgba(139, 38, 53, 0.16)');
        grad.addColorStop(1, 'rgba(139, 38, 53, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(mx, my, MAGNET_RADIUS, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedRef.current) {
        rafId = requestAnimationFrame(animate);
      }
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      host.removeEventListener('pointermove', onPointerMove as EventListener);
      host.removeEventListener('touchmove', onPointerMove as EventListener);
      host.removeEventListener('pointerleave', onPointerLeave);
      host.removeEventListener('keydown', onKeyDown as EventListener);
    };
  }, []);

  const currentChapter = CHAPTERS[chapterIdx] ?? CHAPTERS[0];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#f6f1e7]' : 'relative w-full'}
    >
    <section
      className={`${
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden bg-[#f6f1e7] text-[#3a2e2c]'
          : 'relative min-h-[680px] h-[80vh] w-full overflow-hidden bg-[#f6f1e7] text-[#3a2e2c]'
      } ${className}`}
      style={style}
      role="region"
      aria-label="Interactive verlet fabric storytelling canvas — high-fashion lookbook"
      tabIndex={0}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0 block"
        aria-hidden="true"
      />

      <div className="relative z-10 h-full mx-auto max-w-[1280px] p-6 sm:p-10 md:p-14 flex flex-col justify-between pointer-events-none">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="text-xs font-mono font-bold tracking-[0.26em] uppercase text-[#8b2635]">
            {isScrollMode
              ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ${currentChapter.tag}`
              : '10 · EDITORIAL · INTERACTIVE TEXTILE'}
          </span>
          <span className="text-xs font-mono uppercase tracking-widest text-[#3a2e2c]/70">
            DRAG FABRIC · ARROW KEYS
          </span>
        </div>

        <div className="my-auto text-center">
          <h1
            className="m-0 font-serif font-black text-[#8b2635] uppercase leading-none"
            style={{
              fontSize: 'clamp(2.5rem, 7.2vw, 5.5rem)',
              letterSpacing: '-0.04em',
            }}
          >
            NARRATIVE
          </h1>
          <p className="mt-3 text-xs sm:text-sm tracking-[0.22em] text-[#9b2c3b] uppercase font-semibold">
            HIGH-FASHION LOOKBOOK COMMERCE
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-6 pointer-events-auto bg-[#f6f1e7]/90 border border-[#8b2635]/25 p-5 backdrop-blur-md">
            <span className="block text-[10px] font-mono font-bold tracking-[0.24em] uppercase text-[#8b2635]">
              {currentChapter.tag}
            </span>
            <h2 className="m-0 mt-1 font-serif italic text-xl font-bold text-[#2d1b1e]">
              {currentChapter.title}
            </h2>
            <p className="m-0 mt-2 text-sm leading-relaxed text-[#3a2e2c]/85">
              {currentChapter.body}
            </p>
          </div>

          <div className="lg:col-span-6 pointer-events-auto flex flex-wrap lg:justify-end gap-2">
            {CHAPTERS.map((ch, idx) => {
              const selected = idx === chapterIdx;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setChapterIdx(idx)}
                  aria-pressed={selected}
                  className={`px-4 py-2.5 text-xs font-mono font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#8b2635] text-[#f6f1e7] border-[#8b2635]'
                      : 'bg-[#f6f1e7]/90 text-[#3a2e2c] border-[#8b2635]/30 hover:border-[#8b2635]'
                  }`}
                >
                  {ch.title}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
    </div>
  );
}

export default COMP_152_InteractiveStorytelling;
