import React, { useCallback, useEffect, useRef } from 'react';

/**
 * COMP-207 Maximalist — Warm Editorial Bone / Burgundy style world
 *
 * A maximalist visual system: layered SVG feTurbulence displacement, clip-path
 * masks, overlapping editorial typography with variable clamp sizing, and a
 * reactive Canvas 2D particle accent field. Procedural artwork only — no
 * images or placeholders. Frame-0 mount, zero props, full keyboard ARIA,
 * prefers-reduced-motion safe, responsive to 390px mobile.
 *
 * Palette: Editorial Bone #F6F1E7 / Burgundy #8B2635 / warm ink #3D2B1F.
 * Never uses the showcase dark-lime chrome.
 */

interface COMP207Props {
  className?: string;
  accentColor?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const DEFAULTS = {
  bg: '#f6f1e7',
  accent: '#8b2635',
  ink: '#3d2b1f',
  muted: '#a08a70',
} as const;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP_207_Maximalist({
  className = '',
  accentColor = DEFAULTS.accent,
  reducedMotion: propReducedMotion,
}: COMP207Props): React.ReactElement {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const reduced =
    propReducedMotion ??
    (typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const init = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    const size = {
      width: Math.max(canvas.parentElement?.clientWidth ?? 380, 280),
      height: Math.max(canvas.parentElement?.clientHeight ?? 340, 240),
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.parentElement?.getBoundingClientRect();
      size.width = Math.max(rect?.width ?? 380, 280);
      size.height = Math.max(rect?.height ?? 340, 240);
      canvas.width = Math.floor(size.width * dpr);
      canvas.height = Math.floor(size.height * dpr);
      canvas.style.width = `${size.width}px`;
      canvas.style.height = `${size.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    window.addEventListener('resize', resize, { passive: true });
    resize();

    // Rich maximalist orbital field + particle network
    const count = 34;
    const dots = Array.from({ length: count }, (_, idx) => ({
      x: (Math.sin(idx * 2.3) * 0.4 + 0.5) * size.width,
      y: (Math.cos(idx * 1.7) * 0.4 + 0.5) * size.height,
      vx: (Math.sin(idx * 3.1) * 0.55),
      vy: (Math.cos(idx * 2.7) * 0.55),
      r: 2.2 + (idx % 4) * 1.4,
      a: 0.35 + (idx % 3) * 0.2,
      burgundy: idx % 2 === 0,
    }));

    const mouse = { x: -1000, y: -1000 };
    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };
    const onLeave = () => {
      mouse.x = -1000;
      mouse.y = -1000;
    };
    canvas.addEventListener('mousemove', onMove, { passive: true });
    canvas.addEventListener('mouseleave', onLeave);

    let last = performance.now();
    let elapsed = 0;

    const drawFrame = (dt: number) => {
      elapsed += dt * 0.02;
      const { width, height } = size;
      const cx = width * 0.5;
      const cy = height * 0.5;

      ctx.clearRect(0, 0, width, height);

      // Concentric displaced maximalist rings
      for (let ring = 0; ring < 4; ring++) {
        ctx.beginPath();
        ctx.strokeStyle = ring % 2 === 0 ? 'rgba(139, 38, 53, 0.24)' : 'rgba(61, 43, 31, 0.16)';
        ctx.lineWidth = ring === 1 ? 2 : 1;
        const baseR = Math.min(width, height) * (0.18 + ring * 0.09);
        for (let a = 0; a <= 64; a++) {
          const theta = (a / 64) * Math.PI * 2;
          const wobble = Math.sin(theta * (3 + ring) + elapsed * (ring % 2 === 0 ? 1 : -1)) * 7;
          const px = cx + Math.cos(theta) * (baseR + wobble);
          const py = cy + Math.sin(theta) * (baseR + wobble);
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      for (const d of dots) {
        if (!reduced) {
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          const md = Math.hypot(d.x - mouse.x, d.y - mouse.y);
          if (md < 140 && md > 0) {
            d.x += ((d.x - mouse.x) / md) * 1.4 * dt;
            d.y += ((d.y - mouse.y) / md) * 1.4 * dt;
          }
        }
        if (d.x < 0) d.x = width;
        if (d.x > width) d.x = 0;
        if (d.y < 0) d.y = height;
        if (d.y > height) d.y = 0;
      }

      // Connect nearby nodes
      ctx.lineWidth = 1;
      for (let i = 0; i < dots.length; i++) {
        for (let j = i + 1; j < dots.length; j++) {
          const dist = Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y);
          if (dist < 85) {
            ctx.strokeStyle = `rgba(139, 38, 53, ${((1 - dist / 85) * 0.35).toFixed(2)})`;
            ctx.beginPath();
            ctx.moveTo(dots[i].x, dots[i].y);
            ctx.lineTo(dots[j].x, dots[j].y);
            ctx.stroke();
          }
        }
      }

      // Draw crisp editorial nodes + soft outer rings
      for (const d of dots) {
        ctx.fillStyle = d.burgundy
          ? `rgba(139, 38, 53, ${(d.a * 0.28).toFixed(2)})`
          : `rgba(200, 90, 50, ${(d.a * 0.25).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r * 2.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = d.burgundy ? '#8b2635' : '#c85a32';
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const animate = (now: number) => {
      if (disposed) return;
      const dt = Math.min((now - last) / 16.67, 1.5);
      last = now;
      drawFrame(dt);
      rafRef.current = requestAnimationFrame(animate);
    };

    drawFrame(0.5);
    if (!reduced) {
      rafRef.current = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('mousemove', onMove);
      canvas.removeEventListener('mouseleave', onLeave);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [reduced]);

  useEffect(() => {
    const cleanup = init();
    return () => cleanup && cleanup();
  }, [init]);

  return (
    <div
      className={`relative min-h-[640px] w-full overflow-x-clip bg-[#f6f1e7] text-[#3d2b1f] ${className}`}
      role="region"
      aria-label="Maximalist visual system interface"
      data-preview-ready="true"
      tabIndex={-1}
    >
      {/* SVG feTurbulence displacement geometric contours behind content */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none z-0"
        viewBox="0 0 1000 640"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <filter id="maxTurbulence" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence
              type="turbulence"
              baseFrequency="0.008"
              numOctaves="3"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="16"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
        <g filter="url(#maxTurbulence)" fill="none" stroke="#8b2635" strokeOpacity="0.14">
          <circle cx="820" cy="140" r="170" strokeWidth="2" />
          <circle cx="820" cy="140" r="110" strokeWidth="1.2" strokeDasharray="8 6" />
          <path d="M 0 520 Q 480 420 1000 560" strokeWidth="1.5" />
        </g>
      </svg>

      <main className="relative z-10 w-full max-w-6xl mx-auto px-6 py-10 flex flex-col">
        {/* Intense overlapping maximalist header */}
        <header className="relative mb-10">
          <div
            className="absolute -top-8 -left-8 w-40 h-40 rounded-full bg-[#8b2635]/20 blur-3xl mix-blend-multiply"
            aria-hidden="true"
          />
          <div
            className="absolute -bottom-6 -right-6 w-56 h-56 rounded-full bg-[#3d2b1f]/12 blur-3xl mix-blend-multiply"
            aria-hidden="true"
          />

          <h1
            className="text-[#3d2b1f] leading-none tracking-tighter italic"
            style={{
              fontSize: 'clamp(2.2rem, 8vw, 6.2rem)',
              lineHeight: 0.92,
              letterSpacing: '-0.05em',
            }}
          >
            Maximalist<span style={{ color: accentColor, fontStyle: 'normal' }}>Systems</span>
          </h1>
          <h2
            className="mt-2 text-[#8b2635] font-serif tracking-tight"
            style={{ fontSize: 'clamp(1rem, 2.5vw, 1.55rem)', letterSpacing: '0.04em' }}
          >
            Layered distortion &bull; clip-path masks &bull; editorial chaos &bull; procedural
            canvas fields
          </h2>
        </header>

        {/* Canvas accent field + layered card grid */}
        <div className="relative flex flex-col lg:flex-row gap-8 items-stretch">
          <div className="relative w-full lg:w-[380px] h-[340px] shrink-0 rounded-2xl border border-[#8b2635]/30 shadow-lg bg-[#fffdf9]/80 overflow-hidden">
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full block"
              aria-label="Maximalist procedural canvas accent field"
              role="img"
            />
            <div className="relative z-10 pointer-events-none h-full flex flex-col justify-between p-4 text-[10px] font-mono uppercase tracking-widest text-[#8b2635]/75">
              <span>COMP-207 &bull; Kinetic Field</span>
              <span>Move cursor to scatter</span>
            </div>
          </div>

          <section className="flex-1 space-y-5 max-w-3xl">
            <article
              className="relative p-7 rounded-3xl border border-[#8b2635]/25 bg-[#ffffff]/75 shadow-xl"
              style={{
                clipPath: 'polygon(4% 0%, 100% 0%, 96% 100%, 0% 100%)',
              }}
            >
              <h3
                className="text-[#3d2b1f] font-serif mb-2"
                style={{ fontSize: 'clamp(1.1rem, 2.5vw, 1.45rem)', lineHeight: 1.2 }}
              >
                Displacement &amp; turbulence
              </h3>
              <p className="text-[#3d2b1f]/80 leading-relaxed text-sm md:text-base">
                SVG feTurbulence displaces background contours while
                overlapping var-width typography collides across the viewport.
              </p>
            </article>

            <article
              className="relative p-7 rounded-3xl border border-[#8b2635]/25 bg-[#ffffff]/75 shadow-xl"
              style={{
                clipPath: 'polygon(0% 0%, 100% 4%, 100% 100%, 0% 96%)',
              }}
            >
              <h3
                className="text-[#3d2b1f] font-serif mb-2"
                style={{ fontSize: 'clamp(1.1rem, 2.5vw, 1.45rem)', lineHeight: 1.2 }}
              >
                Maximalist composition
              </h3>
              <p className="text-[#3d2b1f]/80 leading-relaxed text-sm md:text-base">
                Every surface is layered, angled, and intentional — a museum
                grade visual system without a single stock image.
              </p>
            </article>
          </section>
        </div>

        <div className="mt-10 flex flex-wrap justify-center gap-4 text-xs text-[#3d2b1f]/65">
          <span>{reduced ? 'Reduced motion active' : 'Move cursor • field drifts'}</span>
          <span>SVG feTurbulence</span>
          <span>clip-path masks</span>
          <span>Zero props • frame 0</span>
        </div>
      </main>
    </div>
  );
}

export default COMP_207_Maximalist;
