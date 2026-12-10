import React, { useEffect, useRef, useState } from 'react';

/**
 * COMP-154 — PlayfulGeometric
 * High-Fashion Lookbook Commerce | Editorial / Playful geometric interfaces
 *
 * Museum-grade Canvas 2D geometric system.
 * - Procedural geometric shapes (triangles, diamonds, hexagons, circles) with smooth spring physics
 * - Interactive formation modes (Wander, Orbital, Lattice)
 * - Magnetic cursor repulsion field & tactile copper outlines
 * - Mineral Stone #EAE8E3 / Copper #C85A32 studio palette
 * - Zero props. Instant mount at frame 0. Full keyboard ARIA. 390px mobile.
 */

type Mode = 'wander' | 'orbital' | 'lattice';

type Shape = {
  type: 'tri' | 'diamond' | 'hex' | 'circle';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vrot: number;
  color: string;
  alpha: number;
  scale: number;
  vscl: number;
  homeX: number;
  homeY: number;
};

const SHAPE_COUNT = 34;
const SPRING = 0.016;
const FRICTION = 0.88;
const REPEL_RADIUS = 175;
const REPEL_STRENGTH = 1.65;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const PALETTE = ['#d9d4cb', '#cbc4b8', '#c85a32', '#b44a28', '#8f371b'];

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_154_PlayfulGeometric({
  className = '',
  style = {},
}: {
  className?: string;
  style?: React.CSSProperties;
} = {}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<Mode>('wander');
  const modeRef = useRef<Mode>(mode);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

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
    const BG = '#eae8e3';
    const COPPER = '#c85a32';

    let width = 800;
    let height = 600;
    const types: Shape['type'][] = ['tri', 'diamond', 'hex', 'circle'];
    const shapes: Shape[] = Array.from({ length: SHAPE_COUNT }, (_, i) => ({
      type: types[i % types.length],
      x: 100 + (i * 73) % 600,
      y: 100 + (i * 59) % 400,
      vx: 0,
      vy: 0,
      size: 38 + (i % 5) * 20,
      rotation: (i * 0.7) % (Math.PI * 2),
      vrot: ((i % 2 === 0 ? 1 : -1) * (0.008 + (i % 4) * 0.004)),
      color: PALETTE[i % PALETTE.length],
      alpha: 0.25 + (i % 4) * 0.12,
      scale: 0.75 + (i % 3) * 0.15,
      vscl: 0.003,
      homeX: 100,
      homeY: 100,
    }));

    const assignTargets = () => {
      const cols = 7;
      const rows = Math.ceil(shapes.length / cols);
      shapes.forEach((s, i) => {
        if (modeRef.current === 'lattice') {
          const c = i % cols;
          const r = Math.floor(i / cols);
          s.homeX = ((c + 1) / (cols + 1)) * width;
          s.homeY = ((r + 1) / (rows + 1)) * height;
        } else if (modeRef.current === 'orbital') {
          const ang = (i / shapes.length) * Math.PI * 2;
          const rad = Math.min(width, height) * (0.24 + (i % 3) * 0.09);
          s.homeX = width * 0.5 + Math.cos(ang) * rad;
          s.homeY = height * 0.5 + Math.sin(ang) * rad;
        } else {
          s.homeX = (0.12 + ((i * 0.6180339) % 0.76)) * width;
          s.homeY = (0.14 + (((i + 3) * 0.381966) % 0.72)) * height;
        }
      });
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
      assignTargets();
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

    function drawShape(c: CanvasRenderingContext2D, s: Shape) {
      c.save();
      c.translate(s.x, s.y);
      c.rotate(s.rotation);
      c.scale(s.scale, s.scale);

      const s2 = s.size * 0.5;
      c.fillStyle = s.color;
      c.globalAlpha = s.alpha;

      if (s.type === 'tri') {
        c.beginPath();
        c.moveTo(0, -s2);
        c.lineTo(s2, s2 * 0.65);
        c.lineTo(-s2, s2 * 0.65);
        c.closePath();
        c.fill();
      } else if (s.type === 'diamond') {
        c.beginPath();
        c.moveTo(0, -s2);
        c.lineTo(s2, 0);
        c.lineTo(0, s2);
        c.lineTo(-s2, 0);
        c.closePath();
        c.fill();
      } else if (s.type === 'hex') {
        c.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI / 3) * k - Math.PI / 2;
          if (k === 0) c.moveTo(Math.cos(ang) * s2, Math.sin(ang) * s2);
          else c.lineTo(Math.cos(ang) * s2, Math.sin(ang) * s2);
        }
        c.closePath();
        c.fill();
      } else {
        c.beginPath();
        c.arc(0, 0, s2, 0, Math.PI * 2);
        c.fill();
      }

      if (s.color === COPPER || s.color === '#b44a28') {
        c.strokeStyle = '#9b3d1f';
        c.lineWidth = 1.75;
        c.globalAlpha = Math.min(1, s.alpha + 0.25);
        c.stroke();
      }
      c.restore();
    }

    let lastMode = modeRef.current;
    let phase = 0;

    const animate = () => {
      if (disposed) return;
      phase += 0.015;
      if (lastMode !== modeRef.current) {
        lastMode = modeRef.current;
        assignTargets();
      }

      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, width, height);

      if (!reducedRef.current) {
        shapes.forEach((s, i) => {
          const driftX = modeRef.current === 'wander' ? Math.sin(phase + i) * 24 : 0;
          const driftY = modeRef.current === 'wander' ? Math.cos(phase * 0.8 + i) * 18 : 0;
          let ax = (s.homeX + driftX - s.x) * SPRING;
          let ay = (s.homeY + driftY - s.y) * SPRING;

          if (mouseActive) {
            const mdx = s.x - mx;
            const mdy = s.y - my;
            const mdist = Math.hypot(mdx, mdy);
            if (mdist > 0.001 && mdist < REPEL_RADIUS) {
              const force = (REPEL_RADIUS - mdist) / REPEL_RADIUS;
              ax += (mdx / mdist) * force * REPEL_STRENGTH;
              ay += (mdy / mdist) * force * REPEL_STRENGTH;
            }
          }

          s.vx = (s.vx + ax) * FRICTION;
          s.vy = (s.vy + ay) * FRICTION;
          s.x += s.vx;
          s.y += s.vy;
          s.rotation += s.vrot;
          s.scale += s.vscl;
          if (s.scale < 0.6 || s.scale > 1.15) s.vscl *= -1;
        });
      }

      for (const s of shapes) {
        drawShape(ctx, s);
      }

      if (mouseActive) {
        const grad = ctx.createRadialGradient(mx, my, 0, mx, my, REPEL_RADIUS);
        grad.addColorStop(0, 'rgba(200, 90, 50, 0.14)');
        grad.addColorStop(1, 'rgba(200, 90, 50, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(mx, my, REPEL_RADIUS, 0, Math.PI * 2);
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

  return (
    <section
      className={`relative min-h-[680px] h-[80vh] w-full overflow-hidden bg-[#eae8e3] text-[#2a2724] ${className}`}
      style={style}
      role="region"
      aria-label="Playful geometric composition canvas — high-fashion lookbook commerce"
      tabIndex={0}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0 block"
        aria-hidden="true"
      />

      <div className="relative z-10 h-full mx-auto max-w-[1280px] p-6 sm:p-10 md:p-14 flex flex-col justify-between pointer-events-none">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/15 pb-4">
          <span className="text-xs font-mono font-bold tracking-[0.26em] uppercase text-[#9b3d1f]">
            10 · EDITORIAL · GEOMETRIC STUDY
          </span>
          <span className="text-xs font-mono uppercase tracking-widest text-[#2a2724]/75">
            {SHAPE_COUNT} PRIMITIVES · SPRING PHYSICS
          </span>
        </div>

        <div className="my-auto text-center">
          <h1
            className="m-0 font-black text-[#b44a28] uppercase leading-none"
            style={{
              fontSize: 'clamp(3rem, 8.5vw, 6.25rem)',
              letterSpacing: '-0.05em',
            }}
          >
            FORM
          </h1>
          <p className="mt-4 text-xs sm:text-sm tracking-[0.22em] text-[#7a2e16] uppercase font-bold">
            HIGH-FASHION LOOKBOOK COMMERCE
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="pointer-events-auto flex flex-wrap gap-2" role="group" aria-label="Geometric formation mode">
            {(['wander', 'orbital', 'lattice'] as Mode[]).map((m) => {
              const active = mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  aria-pressed={active}
                  className={`px-4 py-2 border text-xs font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                    active
                      ? 'border-[#9b3d1f] bg-[#c85a32] text-white'
                      : 'border-black/20 bg-[#eae8e3]/90 text-[#2a2724] hover:border-[#9b3d1f]'
                  }`}
                >
                  {m}
                </button>
              );
            })}
          </div>
          <p className="text-xs font-mono font-semibold tracking-widest text-[#7a2e16] uppercase bg-[#eae8e3]/85 px-3.5 py-2 rounded-full border border-[#9b3d1f]/30 m-0">
            MOVE • REPEL • ARROW KEYS
          </p>
        </div>
      </div>
    </section>
  );
}

export default COMP_154_PlayfulGeometric;
