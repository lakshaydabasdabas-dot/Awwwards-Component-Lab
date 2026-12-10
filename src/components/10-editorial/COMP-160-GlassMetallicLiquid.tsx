import * as React from 'react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-160 — Glass, Metallic & Liquid Material Treatments
 *
 * Mineral Stone (#eae8e3) / Copper (#c85a32) material system. Canvas 2D liquid
 * copper & pearl metaballs pre-baked as offscreen sprites for zero-allocation
 * 60fps flow, layered beneath frosted glass, brushed copper, and dark specular
 * material specimen cards with cursor attraction. Mounts interactive at frame 0.
 *
 * Palette (bespoke, zero showcase dark-lime cloning):
 *   bg:     #eae8e3 (Mineral Stone)
 *   ink:    #2d2926 (deep stone)
 *   accent: #c85a32 (Copper)
 *   glass:  rgba(255,255,255,0.58)
 *
 * @owner sub_6_w3
 * @category 10-editorial
 */

interface COMP160Props {
  className?: string;
  /** Number of liquid metaballs. */
  ballCount?: number;
  /** Liquid animation speed. */
  speed?: number;
}

type MaterialSpecimen = 'glass' | 'metal' | 'liquid';

const SPECIMENS: Array<{
  id: MaterialSpecimen;
  code: string;
  title: string;
  spec: string;
  body: string;
}> = [
  {
    id: 'glass',
    code: 'MAT-01',
    title: 'Frosted Glass',
    spec: 'BLUR 24PX · ALPHA 0.58',
    body: 'Backdrop-filter refraction over live liquid copper metaballs without flat opacity hacks.',
  },
  {
    id: 'metal',
    code: 'MAT-02',
    title: 'Brushed Metal',
    spec: 'ANISOTROPIC · HARD SHADOW',
    body: 'Directional brushed bronze-copper sheen paired with tactile chamfered drop shadow.',
  },
  {
    id: 'liquid',
    code: 'MAT-03',
    title: 'Liquid Mercury',
    spec: 'METABALL FIELD · TURBULENCE',
    body: 'Coalescing thermal copper droplets attracted smoothly to pointer velocity and viscosity.',
  },
];

function makeOrbSprite(inner: string, mid: string, outer: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  // <----INSERT YOUR SHADER / VISUAL EFFECT----->
  const gCtx = c.getContext('2d');
  if (!gCtx) return null;
  const grad = gCtx.createRadialGradient(128, 128, 8, 128, 128, 128);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.5, mid);
  grad.addColorStop(1, outer);
  gCtx.fillStyle = grad;
  gCtx.fillRect(0, 0, 256, 256);
  return c;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP160_GlassMetallicLiquid({
  className = '',
  ballCount = 7,
  speed = 1.0,
}: COMP160Props = {}): React.ReactElement {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = React.useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const sectionRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const filterId = React.useId().replace(/:/g, '');

  const [activeMat, setActiveMat] = React.useState<MaterialSpecimen>('glass');
  const [viscosity, setViscosity] = React.useState<number>(speed);

  React.useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(SPECIMENS.length - 1, Math.floor(scrollProgress * SPECIMENS.length));
    setActiveMat(SPECIMENS[idx].id);
  }, [isScrollMode, scrollProgress]);

  const activeMatRef = React.useRef<MaterialSpecimen>(activeMat);
  const viscosityRef = React.useRef<number>(viscosity);
  const ballCountRef = React.useRef<number>(ballCount);

  React.useEffect(() => {
    setViscosity(speed);
  }, [speed]);
  React.useEffect(() => {
    activeMatRef.current = activeMat;
  }, [activeMat]);
  React.useEffect(() => {
    viscosityRef.current = viscosity;
  }, [viscosity]);
  React.useEffect(() => {
    ballCountRef.current = ballCount;
  }, [ballCount]);

  const [reducedMotion, setReducedMotion] = React.useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const reducedRef = React.useRef(reducedMotion);
  React.useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let disposed = false;
    let rafId = 0;
    let width = 800;
    let height = 600;
    let time = 0;

    // Pre-bake offscreen radial metaball sprites once (zero per-frame gradient allocation)
    const copperSprite = makeOrbSprite(
      'rgba(200, 90, 50, 0.72)',
      'rgba(200, 90, 50, 0.28)',
      'rgba(200, 90, 50, 0)'
    );
    const darkSprite = makeOrbSprite(
      'rgba(45, 41, 38, 0.36)',
      'rgba(120, 82, 64, 0.14)',
      'rgba(45, 41, 38, 0)'
    );

    const balls: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      phase: number;
      dark: boolean;
    }> = [];

    const seedBalls = () => {
      balls.length = 0;
      const total = Math.max(3, ballCountRef.current);
      for (let i = 0; i < total; i++) {
        balls.push({
          x: ((i * 0.6180339 + 0.15) % 0.8 + 0.1) * width,
          y: ((i * 0.381966 + 0.12) % 0.76 + 0.12) * height,
          vx: (i % 2 === 0 ? 1 : -1) * (0.65 + (i % 3) * 0.3),
          vy: (i % 3 === 0 ? -1 : 1) * (0.55 + (i % 2) * 0.3),
          r: 115 + (i % 4) * 42,
          phase: i * 1.15,
          dark: i % 3 === 1,
        });
      }
    };

    const resize = () => {
      if (disposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = section.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (balls.length === 0) seedBalls();
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(section);
    window.addEventListener('resize', resize);

    let mx = width * 0.5;
    let my = height * 0.5;
    let pointerActive = false;

    const onMove = (e: PointerEvent | TouchEvent) => {
      const cx = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientX : (e as PointerEvent).clientX;
      const cy = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientY : (e as PointerEvent).clientY;
      const rect = section.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mx = cx - rect.left;
      my = cy - rect.top;
      pointerActive = true;
    };
    const onLeave = () => {
      pointerActive = false;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const step = 24;
      if (e.key === 'ArrowLeft') mx = Math.max(0, mx - step);
      if (e.key === 'ArrowRight') mx = Math.min(width, mx + step);
      if (e.key === 'ArrowUp') my = Math.max(0, my - step);
      if (e.key === 'ArrowDown') my = Math.min(height, my + step);
      pointerActive = true;
    };

    section.addEventListener('pointermove', onMove as EventListener, { passive: true });
    section.addEventListener('touchmove', onMove as EventListener, { passive: true });
    section.addEventListener('pointerleave', onLeave);
    section.addEventListener('keydown', onKeyDown as EventListener);

    const draw = () => {
      if (disposed) return;
      const spd = viscosityRef.current;
      if (!reducedRef.current) {
        time += 0.016 * spd;
      }

      ctx.fillStyle = '#eae8e3';
      ctx.fillRect(0, 0, width, height);

      // Subtle drafted hairline grid so frosted glass blur has crisp reference depth
      ctx.strokeStyle = 'rgba(45, 41, 38, 0.06)';
      ctx.lineWidth = 1;
      const step = 64;
      ctx.beginPath();
      for (let gx = step; gx < width; gx += step) {
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
      }
      for (let gy = step; gy < height; gy += step) {
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
      }
      ctx.stroke();

      // Update & draw liquid metaball sprites
      for (const b of balls) {
        if (!reducedRef.current) {
          b.x += b.vx * spd + Math.sin(time + b.phase) * 0.45;
          b.y += b.vy * spd + Math.cos(time * 0.8 + b.phase) * 0.45;

          if (pointerActive) {
            const dx = mx - b.x;
            const dy = my - b.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 12 && dist < 320) {
              const pull = ((320 - dist) / 320) * 0.09;
              b.vx += (dx / dist) * pull;
              b.vy += (dy / dist) * pull;
            }
          }

          const vel = Math.hypot(b.vx, b.vy);
          if (vel > 2.2) {
            b.vx = (b.vx / vel) * 2.2;
            b.vy = (b.vy / vel) * 2.2;
          }
          if (b.x < b.r * 0.25 || b.x > width - b.r * 0.25) b.vx *= -1;
          if (b.y < b.r * 0.25 || b.y > height - b.r * 0.25) b.vy *= -1;
        }

        const pulse = 1 + Math.sin(time * 1.4 + b.phase) * 0.08;
        const rad = b.r * pulse;
        const sprite = b.dark && activeMatRef.current !== 'liquid' ? darkSprite : copperSprite;
        if (sprite) {
          ctx.drawImage(sprite, b.x - rad, b.y - rad, rad * 2, rad * 2);
        }

        // Crisp specular rim arc on liquid droplets
        ctx.strokeStyle =
          activeMatRef.current === 'liquid'
            ? 'rgba(200, 90, 50, 0.42)'
            : 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(b.x, b.y, rad * 0.48, Math.PI * 1.15, Math.PI * 1.55);
        ctx.stroke();
      }

      if (!reducedRef.current) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      section.removeEventListener('pointermove', onMove as EventListener);
      section.removeEventListener('touchmove', onMove as EventListener);
      section.removeEventListener('pointerleave', onLeave);
      section.removeEventListener('keydown', onKeyDown as EventListener);
    };
  }, []);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#eae8e3]' : 'relative w-full'}
    >
    <section
      ref={sectionRef}
      className={[
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden rounded-3xl bg-[#eae8e3] text-[#2d2926] border border-[#2d2926]/15 shadow-2xl flex flex-col'
          : 'relative w-full min-h-[680px] md:h-[80vh] overflow-hidden rounded-3xl bg-[#eae8e3] text-[#2d2926] border border-[#2d2926]/15 shadow-2xl flex flex-col',
        className,
      ]
        .join(' ')
        .trim()}
      role="region"
      aria-label="Glass metallic liquid material treatments showcase"
      aria-roledescription="interactive material system"
      tabIndex={0}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0 pointer-events-auto"
        aria-hidden="true"
      />

      {/* Scoped liquid turbulence filter for decorative badge only (never full-section border) */}
      <svg className="sr-only" aria-hidden="true">
        <defs>
          <filter id={filterId} x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="turbulence" baseFrequency="0.03" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      <div className="relative z-10 flex-1 w-full mx-auto max-w-[1280px] p-6 sm:p-10 md:p-14 flex flex-col justify-between pointer-events-none">
        {/* Masthead */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2d2926]/15 pb-4">
          <span className="text-xs font-mono font-bold tracking-[0.26em] uppercase text-[#a34220]">
            {isScrollMode
              ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ${SPECIMENS.find((s) => s.id === activeMat)?.code ?? 'MAT'}`
              : '10 · EDITORIAL · MATERIAL STUDY'}
          </span>
          <span className="text-xs font-mono uppercase tracking-widest text-[#2d2926]/80">
            GLASS · BRUSHED COPPER · LIQUID FIELD
          </span>
        </div>

        {/* Material specimen cards */}
        <div className="my-auto grid grid-cols-1 md:grid-cols-3 gap-5 py-4">
          {SPECIMENS.map((item) => {
            const selected = activeMat === item.id;
            const surfaceClass =
              item.id === 'glass'
                ? 'bg-white/55 backdrop-blur-xl border-white/80 text-[#2d2926] shadow-[0_20px_45px_-15px_rgba(45,41,38,0.16)]'
                : item.id === 'metal'
                ? 'bg-gradient-to-br from-[#ede2d8] via-[#d7c4b4] to-[#bfa795] border-[#a99382] text-[#2d2926] shadow-[0_8px_0_0_rgba(45,41,38,0.42)]'
                : 'bg-[#2d2926]/92 backdrop-blur-md border-[#c85a32]/50 text-[#eae8e3] shadow-[0_20px_45px_-15px_rgba(200,90,50,0.3)]';

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveMat(item.id)}
                aria-pressed={selected}
                className={[
                  'pointer-events-auto relative text-left p-6 sm:p-7 rounded-2xl border transition-all duration-200 cursor-pointer',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c85a32]',
                  surfaceClass,
                  selected ? 'ring-2 ring-[#c85a32] -translate-y-1' : 'hover:-translate-y-0.5',
                ].join(' ')}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className={`text-[10px] font-mono font-bold tracking-[0.22em] uppercase ${
                      item.id === 'liquid' ? 'text-[#ee8a62]' : 'text-[#a34220]'
                    }`}
                  >
                    {item.code}
                  </span>
                  {item.id === 'liquid' && (
                    <span
                      className="inline-block h-4 w-4 rounded-full bg-[#c85a32]"
                      style={{ filter: `url(#${filterId})` }}
                      aria-hidden="true"
                    />
                  )}
                </div>

                <h2
                  className={`m-0 text-xl sm:text-2xl font-black tracking-tight ${
                    item.id === 'glass'
                      ? 'text-[#c85a32]'
                      : item.id === 'liquid'
                      ? 'text-[#f6f1e7]'
                      : 'text-[#2d2926]'
                  }`}
                >
                  {item.title}
                </h2>
                <p
                  className={`mt-2.5 text-xs sm:text-sm leading-relaxed m-0 ${
                    item.id === 'liquid' ? 'text-[#eae8e3]/85' : 'text-[#2d2926]/85'
                  }`}
                >
                  {item.body}
                </p>
                <span
                  className={`mt-4 inline-block text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded border ${
                    item.id === 'liquid'
                      ? 'border-white/20 text-[#ee8a62]'
                      : 'border-[#2d2926]/20 text-[#2d2926]/75'
                  }`}
                >
                  {item.spec}
                </span>
              </button>
            );
          })}
        </div>

        {/* Bottom controls & metadata */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-xl border border-[#2d2926]/20 bg-white/75 px-4 py-2.5 backdrop-blur-md">
            <label
              htmlFor="comp160-speed"
              className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2d2926]"
            >
              Flow
            </label>
            <input
              id="comp160-speed"
              type="range"
              min="0.2"
              max="2.2"
              step="0.1"
              value={viscosity}
              onChange={(e) => setViscosity(parseFloat(e.target.value))}
              className="w-24 cursor-pointer"
              style={{ accentColor: '#c85a32' }}
            />
            <span className="text-[11px] font-mono font-semibold text-[#a34220]">
              {viscosity.toFixed(1)}×
            </span>
          </div>

          <p className="m-0 text-xs font-mono font-semibold tracking-wider text-[#2d2926] uppercase bg-white/80 px-3.5 py-2 rounded-full border border-[#c85a32]/40 backdrop-blur-sm">
            MOVE POINTER TO ATTRACT METABALLS
          </p>
        </div>
      </div>
    </section>
    </div>
  );
}

export default COMP160_GlassMetallicLiquid;
