import React, { useEffect, useRef, useState } from 'react';

/**
 * COMP-155 — GenerativeProcedural
 * High-Fashion Lookbook Commerce | Editorial / Generative and procedural visuals
 *
 * Museum-grade Canvas 2D generative system.
 * - Procedural particle field with deterministic curl-style noise flow
 * - Lush persistent bioluminescent trails
 * - Smooth generative botanical radial branching tendrils (zero per-frame random flicker)
 * - Botanical Deep Green #0B1712 / Sage #8FD694 studio palette
 * - Zero props. Instant mount at frame 0. Full keyboard ARIA. 390px mobile.
 */

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
};

function latticeNoise(x: number, y: number): number {
  return (
    Math.sin(x * 0.012 + y * 0.015) * 0.5 +
    Math.sin(x * 0.029 - y * 0.021) * 0.3 +
    Math.cos(x * 0.052 + y * 0.043) * 0.2
  );
}

const PARTICLE_COUNT = 180;
const VORTEX_RADIUS = 160;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_155_GenerativeProcedural({
  className = '',
  style = {},
}: {
  className?: string;
  style?: React.CSSProperties;
} = {}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [flowGain, setFlowGain] = useState<number>(1.0);
  const [branching, setBranching] = useState<boolean>(true);
  const flowGainRef = useRef(flowGain);
  const branchingRef = useRef(branching);
  useEffect(() => {
    flowGainRef.current = flowGain;
  }, [flowGain]);
  useEffect(() => {
    branchingRef.current = branching;
  }, [branching]);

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

    let width = 800;
    let height = 600;
    let seeded = false;
    const particles: Particle[] = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
      x: ((i * 0.6180339887) % 1) * width,
      y: ((i * 0.3819660113) % 1) * height,
      vx: 0,
      vy: 0,
      life: (i % 20) * 0.05,
      maxLife: 0.9 + (i % 5) * 0.25,
      size: 1.8 + (i % 4) * 0.9,
    }));

    const resize = () => {
      if (disposed || !canvas) return;
      const rect = canvas.parentElement?.getBoundingClientRect() || canvas.getBoundingClientRect();
      const prevW = width;
      const prevH = height;
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!seeded) {
        seeded = true;
        particles.forEach((p, i) => {
          p.x = ((i * 0.6180339887) % 1) * width;
          p.y = ((i * 0.3819660113) % 1) * height;
        });
      } else if (prevW > 0 && prevH > 0) {
        const sx = width / prevW;
        const sy = height / prevH;
        for (const p of particles) {
          p.x *= sx;
          p.y *= sy;
        }
      }
      ctx.fillStyle = '#0b1712';
      ctx.fillRect(0, 0, width, height);
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);
    window.addEventListener('resize', resize);
    resize();

    let mx = width * 0.5;
    let my = height * 0.5;
    let mouseActive = false;

    const host = canvas.parentElement ?? canvas;
    const onPointerMove = (e: PointerEvent | TouchEvent) => {
      const cx = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientX : (e as PointerEvent).clientX;
      const cy = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientY : (e as PointerEvent).clientY;
      const rect = canvas.getBoundingClientRect();
      mx = cx - rect.left;
      my = cy - rect.top;
      mouseActive = true;
    };
    const onPointerLeave = () => {
      mouseActive = false;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const step = 20;
      if (e.key === 'ArrowLeft') mx -= step;
      if (e.key === 'ArrowRight') mx += step;
      if (e.key === 'ArrowUp') my -= step;
      if (e.key === 'ArrowDown') my += step;
      mouseActive = true;
    };

    host.addEventListener('pointermove', onPointerMove as EventListener, { passive: true });
    host.addEventListener('touchmove', onPointerMove as EventListener, { passive: true });
    host.addEventListener('pointerleave', onPointerLeave);
    host.addEventListener('keydown', onKeyDown as EventListener);

    let time = 0;
    const animate = () => {
      if (disposed) return;
      time += 0.016 * flowGainRef.current;

      // Soft persistent fade for bioluminescent botanical ribbons
      ctx.fillStyle = 'rgba(11, 23, 18, 0.16)';
      ctx.fillRect(0, 0, width, height);

      if (!reducedRef.current) {
        for (const p of particles) {
          const angle = latticeNoise(p.x + time * 45, p.y - time * 30) * Math.PI * 2;
          let ax = Math.cos(angle) * 0.36 * flowGainRef.current;
          let ay = Math.sin(angle) * 0.36 * flowGainRef.current;

          if (mouseActive) {
            const vdx = p.x - mx;
            const vdy = p.y - my;
            const vdist = Math.hypot(vdx, vdy);
            if (vdist > 0.001 && vdist < VORTEX_RADIUS) {
              const force = (VORTEX_RADIUS - vdist) / VORTEX_RADIUS;
              ax += (-vdy / vdist) * force * 1.4;
              ay += (vdx / vdist) * force * 1.4;
            }
          }

          p.vx = (p.vx + ax) * 0.92;
          p.vy = (p.vy + ay) * 0.92;
          p.x += p.vx;
          p.y += p.vy;
          p.life += 0.007;

          if (p.life > p.maxLife || p.x < 0 || p.x > width || p.y < 0 || p.y > height) {
            p.x = mouseActive ? mx + (Math.random() - 0.5) * 90 : Math.random() * width;
            p.y = mouseActive ? my + (Math.random() - 0.5) * 90 : Math.random() * height;
            p.life = 0;
            p.vx = 0;
            p.vy = 0;
          }
        }
      }

      for (const p of particles) {
        const alpha = Math.max(0.15, Math.sin((p.life / p.maxLife) * Math.PI) * 0.85);
        ctx.fillStyle = `rgba(143, 214, 148, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.1, p.size * (0.45 + alpha * 0.55)), 0, Math.PI * 2);
        ctx.fill();
      }

      if (branchingRef.current) {
        const cx = width * 0.5;
        const cy = height * 0.5;
        const branches = 10;
        const maxR = Math.min(width, height) * 0.32;

        for (let b = 0; b < branches; b++) {
          const ang = (Math.PI * 2 * b) / branches + Math.sin(time * 0.7 + b) * 0.14;
          const len = maxR * (0.65 + 0.35 * Math.sin(time * 0.9 + b * 0.8));
          const bx = cx + Math.cos(ang) * len;
          const by = cy + Math.sin(ang) * len;

          ctx.strokeStyle = 'rgba(143, 214, 148, 0.36)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.quadraticCurveTo(
            cx + Math.cos(ang + 0.25) * (len * 0.55),
            cy + Math.sin(ang + 0.25) * (len * 0.55),
            bx,
            by
          );
          ctx.stroke();

          ctx.strokeStyle = 'rgba(74, 222, 128, 0.24)';
          ctx.lineWidth = 0.9;
          for (let s = -1; s <= 1; s += 2) {
            const sang = ang + s * (0.42 + Math.sin(time + b) * 0.12);
            const slen = len * 0.42;
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(sang) * slen, by + Math.sin(sang) * slen);
            ctx.stroke();
          }
        }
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

  return (
    <section
      className={`relative min-h-[680px] h-[80vh] w-full overflow-hidden bg-[#0b1712] text-[#e8f5e9] ${className}`}
      style={style}
      role="region"
      aria-label="Generative procedural particle flow — high-fashion lookbook commerce"
      tabIndex={0}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0 block"
        aria-hidden="true"
      />

      <div className="relative z-10 h-full mx-auto max-w-[1280px] p-6 sm:p-10 md:p-14 flex flex-col justify-between pointer-events-none">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-emerald-300/20 pb-4">
          <span className="text-xs font-mono font-bold tracking-[0.26em] uppercase text-[#8fd694]">
            10 · EDITORIAL · GENERATIVE FLORA
          </span>
          <span className="text-xs font-mono uppercase tracking-widest text-emerald-200/80">
            CURL FLOW · BOTANICAL L-FORM
          </span>
        </div>

        <div className="my-auto text-center">
          <h1
            className="m-0 font-serif font-black text-[#8fd694] uppercase leading-none drop-shadow-[0_4px_24px_rgba(11,23,18,0.9)]"
            style={{
              fontSize: 'clamp(3rem, 8.5vw, 6.5rem)',
              letterSpacing: '-0.05em',
            }}
          >
            GROW
          </h1>
          <p className="mt-4 text-xs sm:text-sm tracking-[0.22em] text-[#a7f3d0] uppercase font-semibold">
            HIGH-FASHION LOOKBOOK COMMERCE
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="pointer-events-auto flex flex-wrap items-center gap-4 bg-[#0b1712]/85 border border-emerald-300/25 rounded-2xl px-4 py-3 backdrop-blur-md">
            <div className="flex items-center gap-2.5">
              <label htmlFor="comp155-flow" className="text-xs font-mono uppercase tracking-wider text-emerald-200">
                Flow
              </label>
              <input
                id="comp155-flow"
                type="range"
                min="0.2"
                max="2.5"
                step="0.1"
                value={flowGain}
                onChange={(e) => setFlowGain(parseFloat(e.target.value))}
                className="w-28 cursor-pointer"
                style={{ accentColor: '#8fd694' }}
              />
              <span className="text-xs font-mono text-emerald-100">{flowGain.toFixed(1)}×</span>
            </div>
            <button
              type="button"
              onClick={() => setBranching((b) => !b)}
              aria-pressed={branching}
              className="px-3 py-1.5 rounded-lg border border-emerald-300/30 bg-emerald-400/10 text-xs font-mono uppercase tracking-wider text-[#8fd694] hover:border-emerald-300 cursor-pointer"
            >
              {branching ? 'Tendrils: On' : 'Tendrils: Off'}
            </button>
          </div>
          <p className="text-xs font-mono tracking-widest text-[#8fd694] uppercase bg-[#0b1712]/80 px-3.5 py-2 rounded-full border border-[#8fd694]/30 m-0">
            FLOW • VORTEX • ARROW KEYS
          </p>
        </div>
      </div>
    </section>
  );
}

export default COMP_155_GenerativeProcedural;
