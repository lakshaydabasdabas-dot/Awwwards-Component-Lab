import * as React from 'react';

/**
 * COMP-006 — Organic & Fluid Layout Hero
 *
 * World: Botanical deep green — deep forest, soft sage, a Canvas 2D
 * verlet-integration soft-body mesh that ripples like water under the
 * pointer, overlaid with SVG <feTurbulence> liquid distortion. Breathing,
 * alive, organic.
 *
 * Palette: Botanical Deep Green #0B1712 / Mist #E8EFEA / Sage #8FD694
 */

interface COMP006Props {
  className?: string;
  headline?: string;
  subhead?: string;
  ctaLabel?: string;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP006_OrganicFluidLayoutHero({
  className = '',
  headline = 'ORGANIC.',
  subhead = 'Layouts that breathe.',
  ctaLabel = 'Enter the garden',
}: COMP006Props): React.JSX.Element {
  const containerRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [breezeBoost, setBreezeBoost] = React.useState(false);
  const breezeRef = React.useRef(1);

  const prefersReduced = React.useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  React.useEffect(() => {
    breezeRef.current = breezeBoost ? 2.4 : 1.0;
  }, [breezeBoost]);

  // ---- Canvas 2D verlet-integration soft-body mesh ----
  React.useEffect(() => {
    const el = containerRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;

    const cols = 16;
    const rows = 10;
    let w = el.clientWidth || 1280;
    let h = el.clientHeight || 720;
    let spacingX = w / (cols - 1);
    let spacingY = (h * 0.92) / (rows - 1);

    interface VerletNode {
      x: number;
      y: number;
      oldx: number;
      oldy: number;
      ax: number;
      ay: number;
      pinned: boolean;
    }

    const points: VerletNode[] = [];
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const px = i * spacingX;
        const py = j * spacingY + 24;
        points.push({ x: px, y: py, oldx: px, oldy: py, ax: px, ay: py, pinned: j === 0 });
      }
    }

    const resize = () => {
      if (disposed) return;
      const r = el.getBoundingClientRect();
      w = r.width || 1280;
      h = r.height || 720;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      spacingX = w / (cols - 1);
      spacingY = (h * 0.92) / (rows - 1);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const p = points[j * cols + i];
          p.ax = i * spacingX;
          p.ay = j * spacingY + 24;
          if (p.pinned) {
            p.x = p.ax;
            p.y = p.ay;
            p.oldx = p.ax;
            p.oldy = p.ay;
          }
        }
      }
    };
    resize();
    window.addEventListener('resize', resize);

    const constrain = () => {
      const stiffness = 0.72;
      for (let iter = 0; iter < 3; iter++) {
        for (let j = 0; j < rows; j++) {
          for (let i = 0; i < cols; i++) {
            const p = points[j * cols + i];
            if (p.pinned) continue;
            if (i > 0) {
              const q = points[j * cols + (i - 1)];
              const dx = p.x - q.x;
              const dy = p.y - q.y;
              const dist = Math.hypot(dx, dy) || 1;
              const diff = (dist - spacingX) / dist;
              if (!q.pinned) {
                q.x += dx * diff * 0.5 * stiffness;
                q.y += dy * diff * 0.5 * stiffness;
              }
              p.x -= dx * diff * 0.5 * stiffness;
              p.y -= dy * diff * 0.5 * stiffness;
            }
            if (j > 0) {
              const q = points[(j - 1) * cols + i];
              const dx = p.x - q.x;
              const dy = p.y - q.y;
              const dist = Math.hypot(dx, dy) || 1;
              const diff = (dist - spacingY) / dist;
              if (!q.pinned) {
                q.x += dx * diff * 0.5 * stiffness;
                q.y += dy * diff * 0.5 * stiffness;
              }
              p.x -= dx * diff * 0.5 * stiffness;
              p.y -= dy * diff * 0.5 * stiffness;
            }
          }
        }
      }
    };

    let mx = -9999;
    let my = -9999;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
    };
    const onLeave = () => {
      mx = -9999;
      my = -9999;
    };
    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave);

    const friction = 0.94;

    const draw = (now: number) => {
      if (disposed) return;
      ctx.clearRect(0, 0, w, h);

      const t = prefersReduced ? 0 : now * 0.0014;
      const windScale = breezeRef.current;

      for (let idx = 0; idx < points.length; idx++) {
        const p = points[idx];
        if (p.pinned) continue;
        const vx = (p.x - p.oldx) * friction;
        const vy = (p.y - p.oldy) * friction;
        p.oldx = p.x;
        p.oldy = p.y;

        const breeze = prefersReduced ? 0 : Math.sin(t + idx * 0.25) * 0.38 * windScale;
        const lift = prefersReduced ? 0 : Math.cos(t * 0.7 + idx * 0.18) * 0.22 * windScale;
        p.x += vx + breeze + (p.ax - p.x) * 0.025;
        p.y += vy + 0.14 + lift + (p.ay - p.y) * 0.025;

        const dx = mx - p.x;
        const dy = my - p.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < 170) {
          const force = (170 - dist) / 170;
          p.x -= (dx / dist) * force * 3.2;
          p.y -= (dy / dist) * force * 3.2;
        }
      }
      constrain();

      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      // Organic curved botanical tendrils
      ctx.strokeStyle = 'rgba(143, 214, 148, 0.28)';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < cols; i++) {
        ctx.beginPath();
        for (let j = 0; j < rows; j++) {
          const p = points[j * cols + i];
          if (j === 0) ctx.moveTo(p.x, p.y);
          else {
            const prev = points[(j - 1) * cols + i];
            ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + p.x) * 0.5, (prev.y + p.y) * 0.5);
          }
        }
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(232, 239, 234, 0.18)';
      ctx.lineWidth = 1.4;
      for (let j = 0; j < rows; j++) {
        ctx.beginPath();
        for (let i = 0; i < cols; i++) {
          const p = points[j * cols + i];
          if (i === 0) ctx.moveTo(p.x, p.y);
          else {
            const prev = points[j * cols + (i - 1)];
            ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + p.x) * 0.5, (prev.y + p.y) * 0.5);
          }
        }
        ctx.stroke();
      }

      // Dewdrop nodes
      ctx.fillStyle = 'rgba(143, 214, 148, 0.55)';
      for (const p of points) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.pinned ? 2.8 : 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };
    draw(performance.now());

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('resize', resize);
    };
  }, [prefersReduced]);

  return (
    <section
      ref={containerRef}
      className={[
        'relative isolate overflow-hidden bg-[#0B1712] text-[#E8EFEA] min-h-screen',
        'w-full flex items-center',
        className,
      ].join(' ')}
      aria-label="Hero section — Organic fluid layout"
    >
      {/* Hidden SVG turbulence filter definition */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="comp006-liquid-green" x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence
              type="turbulence"
              baseFrequency="0.008"
              numOctaves="2"
              result="noise"
              seed={7}
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale={breezeBoost ? 10 : 3}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 block w-full h-full"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full mx-auto max-w-[1280px] px-6 lg:px-12 py-20 pointer-events-none">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-end">
          <div className="lg:col-span-8 order-2 lg:order-1 min-w-0 pointer-events-auto">
            <span className="inline-block mb-8 tracking-[0.4em] uppercase text-xs font-mono text-[#8FD694] border-b border-[#8FD694]/40 pb-1.5">
              Nursery · Season 01
            </span>
            <h1
              className={`text-[#E8EFEA] font-serif font-bold leading-none ${prefersReduced ? '' : 'italic'}`}
              style={{
                fontSize: 'clamp(3rem, 9vw, 8.5rem)',
                lineHeight: 0.9,
                letterSpacing: '-0.05em',
                fontFamily:
                  'ui-serif, "Playfair Display", "Iowan Old Style", serif',
                filter: !prefersReduced && breezeBoost ? 'url(#comp006-liquid-green)' : undefined,
              }}
              aria-label={headline}
            >
              {headline}
            </h1>
            <p
              className="mt-7 text-[#E8EFEA]/85 leading-relaxed max-w-[46ch]"
              style={{ fontSize: 'clamp(1rem, 1.45vw, 1.25rem)' }}
            >
              {subhead}
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setBreezeBoost((b) => !b)}
                aria-pressed={breezeBoost}
                className="inline-flex items-center gap-3 border border-[#8FD694] bg-[#0B1712]/70 text-[#8FD694] font-serif font-medium px-9 py-4 text-base transition-colors hover:bg-[#8FD694] hover:text-[#0B1712] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8EFEA]"
                aria-label={ctaLabel}
              >
                {breezeBoost ? 'Calm the canopy' : ctaLabel}
                <span
                  className={`w-1.5 h-1.5 bg-[#E8EFEA] rotate-45 ${
                    prefersReduced ? '' : 'animate-pulse'
                  }`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 order-1 lg:order-2 pointer-events-auto">
            <div className="relative pl-5 py-3 bg-[#0B1712]/70 backdrop-blur-sm border-l-2 border-[#8FD694]">
              <p className="text-[#E8EFEA]/85 text-xs font-mono leading-relaxed max-w-[34ch]">
                Soft-body verlet canopy responds to pointer.<br />
                SVG turbulence ripples the botanical field.<br />
                {breezeBoost ? 'Wind surge: active · 2.4× tension' : 'Ambient breeze · equilibrium state'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default COMP006_OrganicFluidLayoutHero;
