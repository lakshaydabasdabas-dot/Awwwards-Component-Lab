import React, { useCallback, useEffect, useRef, useState } from 'react';

/**
 * COMP-042 BrutalistPress — Neo-brutalism
 *
 * Art-directed world: Bauhaus Cream (#FFFDF7) / Cobalt (#2563EB) / Ink (#141414).
 *
 * A neo-brutalist print & press studio: oversized asymmetric typography, hard
 * drop-shadows, thick ink borders, Bauhaus registration shapes, and a spring-
 * driven Canvas-2D particle & geometric stamp burst that reacts to every
 * press, click, and keyboard trigger.
 *
 * Accessibility: full keyboard operability (Escape resets, Space/Enter presses,
 * Tab focuses), ARIA labels, reduced-motion gating via prefers-reduced-motion.
 */

type PressPreset = 'cobalt' | 'overprint' | 'halftone';

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  color: string;
  shape: 'circle' | 'square' | 'cross';
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_042_BrutalistPress({
  className = '',
}: { className?: string } = {}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const rafRef = useRef<number>(0);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const targetRef = useRef<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const timeRef = useRef(0);
  const burstRef = useRef<BurstParticle[]>([]);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [pressCount, setPressCount] = useState(0);
  const [preset, setPreset] = useState<PressPreset>('cobalt');

  const presetRef = useRef<PressPreset>('cobalt');
  const renderOnceRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    presetRef.current = preset;
  }, [preset]);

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

  const spawnBurst = useCallback(
    (cx: number, cy: number, count: number) => {
      setPressCount((c) => c + 1);
      if (reducedMotion) return;
      const particles = burstRef.current;
      const shapes: Array<'circle' | 'square' | 'cross'> = ['square', 'circle', 'cross'];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = 2.5 + Math.random() * 6.5;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1.0,
          size: 3 + Math.random() * 5,
          color: i % 3 === 0 ? '#2563EB' : '#141414',
          shape: shapes[i % shapes.length],
        });
      }
      if (particles.length > 220) {
        particles.splice(0, particles.length - 220);
      }
    },
    [reducedMotion]
  );

  // Kinetic Bauhaus backdrop + interactive burst particles.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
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

    const draw = () => {
      if (disposed) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w <= 0 || h <= 0) {
        if (!reducedMotion) rafRef.current = requestAnimationFrame(draw);
        return;
      }

      if (!reducedMotion) {
        timeRef.current += 0.018;
        pointerRef.current.x += (targetRef.current.x - pointerRef.current.x) * 0.12;
        pointerRef.current.y += (targetRef.current.y - pointerRef.current.y) * 0.12;
      }

      // Drive CSS custom properties for smooth hardware-accelerated tilt without React re-renders
      if (containerRef.current) {
        const tx = (pointerRef.current.x - 0.5) * 14;
        const ty = (pointerRef.current.y - 0.5) * 14;
        containerRef.current.style.setProperty('--tilt-x', `${tx.toFixed(2)}px`);
        containerRef.current.style.setProperty('--tilt-y', `${ty.toFixed(2)}px`);
      }

      ctx.clearRect(0, 0, w, h);

      // Halftone / ink registration dot matrix on right side
      const dotSpacing = presetRef.current === 'halftone' ? 24 : 36;
      ctx.fillStyle = 'rgba(20, 20, 20, 0.08)';
      for (let x = dotSpacing / 2; x < w; x += dotSpacing) {
        for (let y = dotSpacing / 2; y < h; y += dotSpacing) {
          const dist = Math.hypot(x - pointerRef.current.x * w, y - pointerRef.current.y * h);
          const radius = dist < 140 ? 2.4 - (dist / 140) * 1.1 : 1.2;
          ctx.fillRect(x - radius * 0.5, y - radius * 0.5, radius, radius);
        }
      }

      // Bauhaus geometric print block on right-hand composition zone
      const gx = w * 0.76 + (pointerRef.current.x - 0.5) * -28;
      const gy = h * 0.42 + (pointerRef.current.y - 0.5) * -28;
      const radius = Math.min(w, h) * 0.18;

      ctx.save();
      ctx.fillStyle = presetRef.current === 'overprint' ? 'rgba(37, 99, 235, 0.85)' : '#2563EB';
      ctx.beginPath();
      ctx.arc(gx, gy, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#141414';
      ctx.lineWidth = 4;
      ctx.strokeRect(gx - radius * 0.72, gy - radius * 0.72, radius * 1.44, radius * 1.44);

      // Orbiting ink registration marks
      const t = timeRef.current;
      for (let i = 0; i < 6; i++) {
        const angle = t * 0.5 + (i * Math.PI) / 3;
        const ox = gx + Math.cos(angle) * (radius + 26);
        const oy = gy + Math.sin(angle) * (radius + 26);
        ctx.fillStyle = i % 2 === 0 ? '#141414' : '#2563EB';
        ctx.fillRect(ox - 4, oy - 4, 8, 8);
      }
      ctx.restore();

      // Burst particles
      const particles = burstRef.current;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        if (!reducedMotion) {
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.93;
          p.vy *= 0.93;
          p.life -= 0.024;
        }
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        if (p.shape === 'square') {
          ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
        } else if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(p.x - p.size * 0.5, p.y);
          ctx.lineTo(p.x + p.size * 0.5, p.y);
          ctx.moveTo(p.x, p.y - p.size * 0.5);
          ctx.lineTo(p.x, p.y + p.size * 0.5);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (!reducedMotion) {
        rafRef.current = requestAnimationFrame(draw);
      }
    };

    renderOnceRef.current = draw;
    draw();

    return () => {
      disposed = true;
      renderOnceRef.current = null;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      renderOnceRef.current?.();
    }
  }, [preset, reducedMotion]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    targetRef.current.x = (e.clientX - rect.left) / (rect.width || 1);
    targetRef.current.y = (e.clientY - rect.top) / (rect.height || 1);
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      spawnBurst(e.clientX - rect.left, e.clientY - rect.top, 28);
    },
    [spawnBurst]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        targetRef.current = { x: 0.5, y: 0.5 };
        setPreset('cobalt');
        setPressCount(0);
      } else if (e.key === ' ' || e.key === 'Enter') {
        if (e.target === containerRef.current) {
          e.preventDefault();
          const cx = (containerRef.current?.clientWidth || 400) * 0.5;
          const cy = (containerRef.current?.clientHeight || 400) * 0.5;
          spawnBurst(cx, cy, 32);
        }
      }
    },
    [spawnBurst]
  );

  const containerClass = `composer comp-042 relative min-h-screen w-full overflow-hidden bg-[#fffdf7] text-[#141414] select-none ${className}`;

  return (
    <div
      ref={containerRef}
      className={containerClass}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="Neo-brutalist press component with particle burst"
      aria-roledescription="brutalist editorial interface"
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      data-preview-ready="true"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0"
        aria-hidden="true"
      />

      <div className="relative z-10 flex min-h-screen flex-col justify-between p-6 sm:p-10 lg:p-14 pointer-events-none">
        {/* Top Stamp Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span
            className="px-4 py-2 border-4 border-[#141414] bg-[#141414] text-[#fffdf7] font-black text-xs sm:text-sm tracking-[0.16em] uppercase leading-none shadow-[5px_5px_0px_#2563eb]"
            style={{
              transform:
                'rotate(-4deg) translate3d(calc(var(--tilt-x, 0px) * 0.2), calc(var(--tilt-y, 0px) * 0.2), 0)',
            }}
          >
            PRESS START · EDITION 042
          </span>

          <div className="px-3 py-1.5 border-4 border-[#141414] bg-[#fffdf7] text-xs font-mono font-bold uppercase tracking-wider shadow-[4px_4px_0px_#141414]">
            IMPRESSIONS: {String(pressCount).padStart(3, '0')}
          </div>
        </div>

        {/* Main Brutalist Headline & Press Block */}
        <div className="my-8 max-w-2xl">
          <h1
            className="text-[clamp(3rem,11vw,6.25rem)] font-black tracking-[-0.04em] text-[#141414] leading-[0.88] uppercase"
            style={{
              transform:
                'rotate(-1.5deg) translate3d(calc(var(--tilt-x, 0px) * 0.35), calc(var(--tilt-y, 0px) * 0.35), 0)',
            }}
          >
            BRUTAL<span className="text-[#2563eb]">IST</span>
            <br />
            PRESS
          </h1>

          <p className="mt-6 inline-block border-2 border-[#141414] bg-[#fffdf7] px-3 py-1.5 text-xs font-black tracking-[0.28em] text-[#141414] uppercase">
            Bauhaus Cream · Cobalt · Raw Ink
          </p>
        </div>

        {/* Interactive Specimen Cards & Controls */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end pointer-events-auto">
          <div className="md:col-span-7 flex flex-wrap gap-3">
            <button
              type="button"
              className="px-6 py-3.5 border-4 border-[#141414] bg-[#141414] text-[#fffdf7] font-black text-sm tracking-widest uppercase shadow-[5px_5px_0px_#2563eb] active:translate-x-[2px] active:translate-y-[2px] transition-transform cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                const rect = containerRef.current?.getBoundingClientRect();
                spawnBurst((rect?.width || 600) * 0.72, (rect?.height || 600) * 0.42, 38);
              }}
            >
              STAMP PRESS
            </button>

            {(['cobalt', 'overprint', 'halftone'] as PressPreset[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPreset(item);
                }}
                className={`px-4 py-3.5 border-4 border-[#141414] font-black text-xs tracking-widest uppercase shadow-[4px_4px_0px_#141414] transition-colors cursor-pointer ${
                  preset === item
                    ? 'bg-[#2563eb] text-[#fffdf7]'
                    : 'bg-[#fffdf7] text-[#141414] hover:bg-[#141414]/5'
                }`}
              >
                {item}
              </button>
            ))}

            <button
              type="button"
              className="px-4 py-3.5 border-4 border-[#141414] bg-[#fffdf7] text-[#141414] font-black text-xs tracking-widest uppercase shadow-[4px_4px_0px_#141414] hover:bg-[#141414] hover:text-[#fffdf7] transition-colors cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                targetRef.current = { x: 0.5, y: 0.5 };
                setPreset('cobalt');
                setPressCount(0);
              }}
            >
              Reset view
            </button>
          </div>

          <div className="md:col-span-5 border-4 border-[#141414] bg-[#fffdf7] p-4 shadow-[6px_6px_0px_#141414]">
            <div className="flex items-center justify-between text-xs font-black uppercase tracking-widest">
              <span>PLATE: {preset}</span>
              <span className="text-[#2563eb]">4PX STROKE</span>
            </div>
            <p className="mt-2 text-xs font-medium leading-relaxed text-[#141414]/80">
              {reducedMotion
                ? 'Reduced motion active — animations paused.'
                : 'Click anywhere on the press sheet or hit STAMP PRESS to trigger ink registration bursts.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default COMP_042_BrutalistPress;
