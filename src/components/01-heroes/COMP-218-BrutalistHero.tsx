import { useState, useCallback, useRef, useEffect } from 'react';

/**
 * COMP-002 · Brutalist Hero
 *
 * A brutalist hero section featuring:
 *  • Canvas 2D generative particle field & exposed structural grid with repulsive physics
 *  • Magnetic pointer crosshair with spring dampening
 *  • Monolithic asymmetric typography composition
 *  • Interactive feature switcher (click + arrow keys / j / k)
 *  • prefers-reduced-motion support
 *  • Zero-prop standalone mounting at frame 0
 */

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const FEATURES = [
  { label: '01', title: 'RAW STRUCTURE', desc: 'Exposed grid, honest materials, no ornament.' },
  { label: '02', title: 'MONOLITHIC SCALE', desc: 'Massive typography, imposing presence.' },
  { label: '03', title: 'FUNCTION FIRST', desc: 'Every element serves a purpose. Nothing decorative.' },
] as const;

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const h = () => setReduced(mq.matches);
    h();
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return reduced;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function BrutalistHero() {
  const reduced = usePrefersReducedMotion();

  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  const pointerRef = useRef({ x: 0.5, y: 0.5 });
  const targetPointerRef = useRef({ x: 0.5, y: 0.5 });
  const crosshairRef = useRef({ x: 320, y: 240 });
  const targetCrosshairRef = useRef({ x: 320, y: 240 });

  const [activeIdx, setActiveIdx] = useState(0);
  const [engaged, setEngaged] = useState(false);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return;
    targetPointerRef.current = {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    };
    targetCrosshairRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'j') {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % FEATURES.length);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'k') {
      e.preventDefault();
      setActiveIdx((i) => (i + FEATURES.length - 1) % FEATURES.length);
    } else if (e.key === 'Escape') {
      setActiveIdx(0);
    }
  }, []);

  // Canvas 2D generative particle field + exposed architectural grid
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const onResize = () => {
      if (disposed || !container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 680;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    onResize();
    window.addEventListener('resize', onResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);

    const w0 = container.clientWidth || 800;
    const h0 = container.clientHeight || 680;
    crosshairRef.current = { x: w0 * 0.65, y: h0 * 0.45 };
    targetCrosshairRef.current = { x: w0 * 0.65, y: h0 * 0.45 };

    const particles = Array.from({ length: 64 }, () => ({
      x: Math.random() * w0,
      y: Math.random() * h0,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.6,
      r: Math.random() * 2.2 + 1.2,
    }));

    const draw = () => {
      if (disposed) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 680;

      pointerRef.current.x = lerp(pointerRef.current.x, targetPointerRef.current.x, 0.12);
      pointerRef.current.y = lerp(pointerRef.current.y, targetPointerRef.current.y, 0.12);
      crosshairRef.current.x = lerp(crosshairRef.current.x, targetCrosshairRef.current.x, 0.15);
      crosshairRef.current.y = lerp(crosshairRef.current.y, targetCrosshairRef.current.y, 0.15);

      ctx.clearRect(0, 0, w, h);

      // Exposed structural grid lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      const step = 80;
      ctx.beginPath();
      for (let gx = step; gx < w; gx += step) {
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
      }
      for (let gy = step; gy < h; gy += step) {
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
      }
      ctx.stroke();

      // Particle field with repulsive pointer physics
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!reduced) {
          const dx = pointerRef.current.x * w - p.x;
          const dy = pointerRef.current.y * h - p.y;
          const dist = Math.hypot(dx, dy);
          const force = Math.max(0, 1 - dist / 180);
          p.vx -= (dx / (dist || 1)) * force * 0.9;
          p.vy -= (dy / (dist || 1)) * force * 0.9;
          p.vx = p.vx * 0.95 + (Math.random() - 0.5) * 0.04;
          p.vy = p.vy * 0.95 + (Math.random() - 0.5) * 0.04;
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0 || p.x > w) p.vx *= -1;
          if (p.y < 0 || p.y > h) p.vy *= -1;
        }

        ctx.fillStyle = i % 5 === 0 ? 'rgba(212, 175, 55, 0.45)' : 'rgba(255, 255, 255, 0.22)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Magnetic crosshair & force field ring
      const cx = crosshairRef.current.x;
      const cy = crosshairRef.current.y;
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy);
      ctx.lineTo(cx + 12, cy);
      ctx.moveTo(cx, cy - 12);
      ctx.lineTo(cx, cy + 12);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 72, 0, Math.PI * 2);
      ctx.stroke();

      if (!reduced) {
        rafRef.current = requestAnimationFrame(draw);
      }
    };
    draw();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
    };
  }, [reduced]);

  const feature = FEATURES[activeIdx];

  return (
    <section
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="Brutalist hero section"
      className={
        'relative overflow-hidden bg-[#0a0a0a] text-white min-h-[700px] flex items-center ' +
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]'
      }
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full p-8 md:p-16 max-w-[1400px] mx-auto">
        {/* Top structural coordinates */}
        <div className="flex items-center justify-between border-b border-white/15 pb-4 mb-10 text-[11px] font-mono uppercase tracking-[0.28em] text-white/60">
          <span>BRUTALISM · COMP-002</span>
          <span className="text-[#d4af37]">RAW GRID · 0{activeIdx + 1}/03</span>
        </div>

        {/* Main title — monolithic */}
        <h1
          className={
            'mb-10 text-6xl md:text-8xl lg:text-9xl font-[900] leading-none tracking-tighter text-white ' +
            (reduced ? '!tracking-normal' : '')
          }
        >
          BRUTALIST
        </h1>

        {/* Feature selector + asymmetric card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 border border-white/20 bg-[#0f0f10]/85 p-8 md:p-10 transition-colors duration-300 hover:border-[#d4af37]/60">
            <span className="text-xs font-mono font-bold uppercase tracking-[0.4em] text-[#d4af37] block mb-4">
              {feature.label} · ARCHITECTURE
            </span>
            <h2 className="text-2xl md:text-4xl font-[800] leading-tight text-white mb-4">
              {feature.title}
            </h2>
            <p className="text-white/75 leading-relaxed max-w-[44ch]">
              {feature.desc}
            </p>
          </div>

          <div className="lg:col-span-4 flex flex-col justify-between gap-2" role="tablist" aria-label="Brutalist principles">
            {FEATURES.map((item, idx) => {
              const isSelected = idx === activeIdx;
              return (
                <button
                  key={item.label}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveIdx(idx)}
                  className={
                    'w-full text-left px-5 py-4 border font-mono text-xs uppercase tracking-[0.2em] transition-colors ' +
                    (isSelected
                      ? 'border-[#d4af37] bg-[#d4af37]/15 text-white'
                      : 'border-white/15 bg-black/40 text-white/60 hover:border-white/40 hover:text-white')
                  }
                >
                  <span className="text-[#d4af37] mr-3">{item.label}</span>
                  {item.title}
                </button>
              );
            })}
          </div>
        </div>

        {/* CTA row */}
        <div className="mt-10 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => setEngaged((prev) => !prev)}
            className={
              'px-10 py-4 text-xs md:text-sm font-[900] uppercase tracking-widest text-black bg-white ' +
              'rounded-none transition-colors duration-300 hover:bg-[#d4af37] hover:text-black focus:outline-none focus:ring-2 focus:ring-[#d4af37]'
            }
          >
            {engaged ? 'STRUCTURE ACTIVE' : 'ENTER'}
          </button>
          <button
            type="button"
            onClick={() => setActiveIdx((i) => (i + 1) % FEATURES.length)}
            className={
              'px-10 py-4 text-xs md:text-sm font-[900] uppercase tracking-widest text-white/80 bg-transparent border border-white/25 rounded-none ' +
              'transition-colors duration-300 hover:border-white hover:text-white focus:outline-none focus:ring-2 focus:ring-white'
            }
          >
            EXPLORE NEXT
          </button>
          <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-white/50 ml-auto">
            Arrows / J·K to step
          </span>
        </div>
      </div>
    </section>
  );
}

export default BrutalistHero;
