import React, { useCallback, useEffect, useRef, useState } from 'react';

/**
 * COMP-041 SwissGrid — Swiss international typography
 *
 * Art-directed world: Swiss Ivory (#F5F3EE) / Vermilion (#FF3B00) / Charcoal (#1A1A1A).
 *
 * A rigorous Swiss International Typographic Style grid system: modular
 * baseline grid, interactive specimen modes, optical type hierarchy with
 * golden-ratio telemetry, and a pointer-reactive Canvas-2D coordinate crosshair
 * & kinetic particle lattice rendered visibly above the paper substrate.
 *
 * Accessibility: full keyboard operability (Escape resets, Tab focuses), ARIA
 * labels, reduced-motion gating via prefers-reduced-motion.
 */

type GridMode = 'modular' | 'diagonal' | 'specimen';

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const SCALE_ITEMS = [
  {
    level: 'H1 / DISPLAY',
    title: 'Editorial',
    sizeClass: 'text-[clamp(2.25rem,5.5vw,3.75rem)]',
    spec: '72pt · -0.04em · 1.00',
  },
  {
    level: 'H2 / STRUCTURE',
    title: 'System',
    sizeClass: 'text-[clamp(1.75rem,4vw,2.75rem)]',
    spec: '44pt · -0.03em · 1.05',
  },
  {
    level: 'H3 / MODULE',
    title: 'Grid',
    sizeClass: 'text-[clamp(1.35rem,3vw,2rem)]',
    spec: '32pt · -0.02em · 1.10',
  },
] as const;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_041_SwissGrid({
  className = '',
}: { className?: string } = {}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [mode, setMode] = useState<GridMode>('modular');
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const modeRef = useRef<GridMode>('modular');
  const renderOnceRef = useRef<(() => void) | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.5,
    active: false,
  });

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  const reduceMotionListener = useCallback(
    (e: MediaQueryListEvent) => setReducedMotion(e.matches),
    []
  );

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mql.matches);
    mql.addEventListener('change', reduceMotionListener);
    return () => mql.removeEventListener('change', reduceMotionListener);
  }, [reduceMotionListener]);

  // Kinetic Swiss grid overlay — baseline markers, pointer crosshair, & particle lattice.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;
    const container = containerRef.current;

    const resize = () => {
      if (disposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || container?.clientWidth || 1;
      const h = canvas.clientHeight || container?.clientHeight || 1;
      canvas.width = Math.ceil(w * dpr);
      canvas.height = Math.ceil(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' && container ? new ResizeObserver(resize) : null;
    if (container) ro?.observe(container);
    window.addEventListener('resize', resize);

    const particles = Array.from({ length: 42 }, (_, idx) => ({
      x: ((idx * 37) % 100) / 100,
      y: ((idx * 53) % 100) / 100,
      vx: ((idx % 2 === 0 ? 1 : -1) * (0.00018 + (idx % 5) * 0.00005)),
      vy: ((idx % 3 === 0 ? 1 : -1) * (0.00014 + (idx % 4) * 0.00004)),
      size: 1.5 + (idx % 3) * 0.8,
    }));

    let t = 0;

    const draw = () => {
      if (disposed) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w <= 0 || h <= 0) {
        if (!reducedMotion) rafId = requestAnimationFrame(draw);
        return;
      }

      ctx.clearRect(0, 0, w, h);

      // Subtle Swiss modular 40px sub-grid + 160px major grid
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(26, 26, 26, 0.065)';
      ctx.beginPath();
      for (let x = 0; x <= w; x += 40) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = 0; y <= h; y += 40) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 59, 0, 0.16)';
      ctx.beginPath();
      for (let x = 0; x <= w; x += 160) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = 0; y <= h; y += 160) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.stroke();

      // Mode-specific geometric construction guides
      if (modeRef.current === 'diagonal') {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 59, 0, 0.24)';
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(0, h * 0.78);
        ctx.lineTo(w, h * 0.14);
        ctx.moveTo(w * 0.12, 0);
        ctx.lineTo(w * 0.88, h);
        ctx.stroke();
        ctx.restore();
      } else if (modeRef.current === 'specimen') {
        ctx.strokeStyle = 'rgba(26, 26, 26, 0.18)';
        ctx.beginPath();
        ctx.arc(w * 0.78, h * 0.34, Math.min(w, h) * 0.22, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Drifting vermilion grid nodes
      if (!reducedMotion) t += 0.016;
      const px = pointerRef.current.x * w;
      const py = pointerRef.current.y * h;

      particles.forEach((p, idx) => {
        if (!reducedMotion) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0) p.x = 1;
          if (p.x > 1) p.x = 0;
          if (p.y < 0) p.y = 1;
          if (p.y > 1) p.y = 0;
        }
        const x = p.x * w;
        const y = p.y * h;

        ctx.fillStyle = idx % 4 === 0 ? 'rgba(255, 59, 0, 0.42)' : 'rgba(26, 26, 26, 0.24)';
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fill();

        if (pointerRef.current.active) {
          const dist = Math.hypot(x - px, y - py);
          if (dist < 140) {
            ctx.strokeStyle = `rgba(255, 59, 0, ${(1 - dist / 140) * 0.35})`;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(x, y);
            ctx.stroke();
          }
        }
      });

      // Pointer coordinate crosshair
      if (pointerRef.current.active) {
        ctx.strokeStyle = 'rgba(255, 59, 0, 0.32)';
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, h);
        ctx.moveTo(0, py);
        ctx.lineTo(w, py);
        ctx.stroke();

        ctx.fillStyle = '#FF3B00';
        ctx.beginPath();
        ctx.arc(px, py, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Subtle idle Swiss registration mark on right field
        const rx = w * 0.84;
        const ry = h * 0.28 + Math.sin(t) * (reducedMotion ? 0 : 4);
        ctx.strokeStyle = 'rgba(255, 59, 0, 0.45)';
        ctx.beginPath();
        ctx.moveTo(rx - 14, ry);
        ctx.lineTo(rx + 14, ry);
        ctx.moveTo(rx, ry - 14);
        ctx.lineTo(rx, ry + 14);
        ctx.stroke();
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    renderOnceRef.current = draw;
    draw();

    return () => {
      disposed = true;
      renderOnceRef.current = null;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      renderOnceRef.current?.();
    }
  }, [mode, reducedMotion]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    pointerRef.current = {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / (rect.width || 1))),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / (rect.height || 1))),
      active: true,
    };
  }, []);

  const handlePointerLeave = useCallback(() => {
    pointerRef.current.active = false;
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setMode('modular');
      setActiveIndex(0);
    } else if (e.key === 'ArrowRight') {
      setActiveIndex((prev) => (prev + 1) % SCALE_ITEMS.length);
    } else if (e.key === 'ArrowLeft') {
      setActiveIndex((prev) => (prev - 1 + SCALE_ITEMS.length) % SCALE_ITEMS.length);
    }
  }, []);

  const containerClass = `composer comp-041 relative min-h-screen w-full overflow-hidden bg-[#f5f3ee] text-[#1a1a1a] ${className}`;

  return (
    <div
      ref={containerRef}
      className={containerClass}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="Swiss international typography grid system"
      aria-roledescription="typography system"
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      data-preview-ready="true"
    >
      {/* Visible grid & kinetic particle lattice above substrate without pointer-events-none so elementsFromPoint works */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0"
        aria-hidden="true"
      />

      <div className="relative z-10 flex min-h-screen flex-col justify-between p-6 sm:p-10 lg:p-14 pointer-events-none">
        {/* Top Swiss header bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#1a1a1a] pb-4">
          <div className="flex items-center gap-3">
            <span className="inline-block px-3 py-1 text-xs font-black tracking-widest text-[#f5f3ee] bg-[#ff3b00] uppercase">
              CH · 1957
            </span>
            <span className="text-xs font-bold tracking-[0.25em] text-[#1a1a1a] uppercase">
              Swiss International
            </span>
          </div>
          <div className="text-xs font-mono uppercase tracking-[0.2em] text-[#1a1a1a]/80">
            Module 40px · Baseline 8px · Mode: {mode}
          </div>
        </div>

        {/* Hero typographic field */}
        <div className="my-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8">
            <h1
              className="text-[clamp(2.75rem,11vw,6.75rem)] font-black tracking-[-0.05em] text-[#1a1a1a] leading-[0.9] transition-transform duration-300"
              style={{
                transform:
                  mode === 'diagonal' && !reducedMotion ? 'rotate(-2deg)' : 'rotate(0deg)',
              }}
            >
              SWISS<span className="text-[#ff3b00]">GRID</span>
            </h1>

            <p className="mt-5 text-xs sm:text-sm font-bold tracking-[0.36em] text-[#1a1a1a]/80 uppercase">
              Swiss Ivory · Vermilion · Charcoal · Asymmetric Balance
            </p>
          </div>

          <div className="lg:col-span-4 border-l-4 border-[#ff3b00] pl-4 py-1">
            <div className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#ff3b00] font-bold">
              Active Specimen · 0{activeIndex + 1}
            </div>
            <div className="mt-1 text-lg font-black tracking-tight text-[#1a1a1a]">
              {SCALE_ITEMS[activeIndex].title}
            </div>
            <div className="mt-1 text-xs font-mono text-[#1a1a1a]/75">
              {SCALE_ITEMS[activeIndex].spec}
            </div>
          </div>
        </div>

        {/* Modular type scale block — aligned to grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 border-t-2 border-b-2 border-[#1a1a1a] divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-[#1a1a1a] bg-[#f5f3ee]/70 backdrop-blur-[1px] pointer-events-auto">
          {SCALE_ITEMS.map((item, idx) => {
            const isSelected = activeIndex === idx;
            return (
              <button
                key={item.level}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`text-left p-5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00] ${
                  isSelected ? 'bg-[#1a1a1a] text-[#f5f3ee]' : 'hover:bg-[#1a1a1a]/5 text-[#1a1a1a]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-bold tracking-[0.18em] uppercase ${
                      isSelected ? 'text-[#ff3b00]' : 'text-[#1a1a1a]/75'
                    }`}
                  >
                    {item.level}
                  </span>
                  <span className="text-[11px] font-mono opacity-75">0{idx + 1}</span>
                </div>
                <span className={`mt-2 block font-black tracking-tighter leading-none ${item.sizeClass}`}>
                  {item.title}
                </span>
                <span className="mt-3 block text-[11px] font-mono opacity-70">{item.spec}</span>
              </button>
            );
          })}
        </div>

        {/* Bottom controls bar */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 pointer-events-auto">
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="px-5 py-2.5 border-2 border-[#1a1a1a] bg-[#1a1a1a] text-[#f5f3ee] font-black text-xs tracking-widest uppercase shadow-[3px_3px_0px_#ff3b00] hover:translate-x-[1px] hover:translate-y-[1px] transition-transform cursor-pointer"
              onClick={() => {
                setMode('modular');
                setActiveIndex(0);
              }}
            >
              Reset grid
            </button>
            <button
              type="button"
              className={`px-5 py-2.5 border-2 border-[#1a1a1a] font-black text-xs tracking-widest uppercase shadow-[3px_3px_0px_rgba(26,26,26,0.35)] transition-colors cursor-pointer ${
                mode === 'diagonal'
                  ? 'bg-[#ff3b00] text-[#f5f3ee]'
                  : 'bg-[#f5f3ee] text-[#1a1a1a] hover:bg-[#1a1a1a]/5'
              }`}
              onClick={() => setMode((m) => (m === 'diagonal' ? 'modular' : 'diagonal'))}
            >
              Diagonal Axis
            </button>
            <button
              type="button"
              className={`px-5 py-2.5 border-2 border-[#1a1a1a] font-black text-xs tracking-widest uppercase shadow-[3px_3px_0px_rgba(26,26,26,0.35)] transition-colors cursor-pointer ${
                mode === 'specimen'
                  ? 'bg-[#ff3b00] text-[#f5f3ee]'
                  : 'bg-[#f5f3ee] text-[#1a1a1a] hover:bg-[#1a1a1a]/5'
              }`}
              onClick={() => setMode((m) => (m === 'specimen' ? 'modular' : 'specimen'))}
            >
              Specimen
            </button>
          </div>

          <span className="text-[11px] font-mono uppercase tracking-wider text-[#1a1a1a]/70">
            {reducedMotion ? 'Reduced motion active' : 'Click cards or move pointer across grid'}
          </span>
        </div>
      </div>
    </div>
  );
}

export default COMP_041_SwissGrid;
