import * as React from 'react';

/**
 * COMP-261 — Organic and Fluid Layouts (Typography)
 *
 * Bioluminescent botanical fluid typography system featuring:
 * - Declarative Canvas 2D organic stream ribbons & cursor-attracted spore field
 * - Dedicated SVG gooey metaball cluster (keeping display typography razor-sharp)
 * - Asymmetric editorial composition with clickable flow & state controls
 * - Zero-prop standalone mount, strict reduced-motion & cleanup guarantees
 */

interface OrganicFluidTypographyProps {
  className?: string;
  headline?: string;
  subhead?: string;
  body?: string;
}

const HEADLINE = 'ORGANIC // FLUID // MOTION';
const SUBHEAD = 'Typography that breathes';
const BODY =
  'A fluid particle current drives the composition — letterforms rest over a bioluminescent stream that parts and swirls around your cursor in an asymmetrical editorial stage.';

function useReducedMotion(): boolean {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const h = () => setReduced(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return reduced;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function OrganicFluidTypography({
  className = '',
  headline: headlineProp,
  subhead: subheadProp,
  body: bodyProp,
}: OrganicFluidTypographyProps) {
  const headline = headlineProp ?? HEADLINE;
  const subhead = subheadProp ?? SUBHEAD;
  const body = bodyProp ?? BODY;

  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const pointerRef = React.useRef({ x: -1000, y: -1000, active: false });
  const pulseRef = React.useRef(0);
  const timerRef = React.useRef<number | null>(null);
  const reducedMotion = useReducedMotion();

  const [mode, setMode] = React.useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
  const [flowSeed, setFlowSeed] = React.useState(1);

  React.useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  // Declarative Canvas 2D organic fluid currents & particles
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const w = canvas.clientWidth || 960;
      const h = canvas.clientHeight || 680;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const w0 = canvas.clientWidth || 960;
    const h0 = canvas.clientHeight || 680;
    const palette = ['#34d399', '#2dd4bf', '#86efac', '#6ee7b7'];
    const particles = Array.from({ length: 76 }, (_, i) => ({
      x: ((i * 73 * flowSeed) % 100) * 0.01 * w0,
      y: ((i * 41 * flowSeed) % 100) * 0.01 * h0,
      vx: (Math.sin(i + flowSeed) * 0.45),
      vy: (Math.cos(i * 1.3 + flowSeed) * 0.45),
      r: 2 + (i % 5) * 1.1,
      phase: i * 0.45,
      color: palette[i % palette.length],
    }));

    let disposed = false;
    let rafId = 0;
    let t = 0;

    const draw = () => {
      if (disposed) return;
      t += 0.014;
      const w = canvas.clientWidth || 960;
      const h = canvas.clientHeight || 680;
      ctx.clearRect(0, 0, w, h);

      // Flowing stream curves
      for (let s = 0; s < 5; s++) {
        ctx.beginPath();
        ctx.strokeStyle = `rgba(45, 212, 191, ${0.08 + s * 0.02})`;
        ctx.lineWidth = 1.5;
        const baseY = h * (0.2 + s * 0.15);
        for (let x = 0; x <= w; x += 28) {
          const wave = Math.sin(x * 0.006 + t + s * 0.9 + flowSeed) * 28;
          const y = baseY + wave + Math.cos(x * 0.003 - t * 0.6) * 14;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      const px = pointerRef.current.active ? pointerRef.current.x : w * 0.5;
      const py = pointerRef.current.active ? pointerRef.current.y : h * 0.45;
      pulseRef.current *= 0.94;

      for (const p of particles) {
        const flowAngle =
          Math.sin(p.x * 0.004 + t * 0.7) * Math.PI +
          Math.cos(p.y * 0.004 - t * 0.5) * 0.8;
        p.x += p.vx + Math.cos(flowAngle) * 0.55;
        p.y += p.vy + Math.sin(flowAngle) * 0.55;
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10;
        if (p.y > h + 10) p.y = -10;

        if (pointerRef.current.active) {
          const dx = px - p.x;
          const dy = py - p.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < 210) {
            const pull = ((210 - dist) / 210) * (1.3 + pulseRef.current * 2);
            p.x += (dx / dist) * pull;
            p.y += (dy / dist) * pull;
          }
        }

        const alpha = 0.35 + Math.sin(t * 1.4 + p.phase) * 0.2;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [flowSeed, reducedMotion]);

  const handleRegenerate = () => {
    setMode('loading');
    pulseRef.current = 1.5;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setFlowSeed((s) => s + 1);
      setMode('idle');
    }, 550);
  };

  return (
    <section
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          active: true,
        };
      }}
      onPointerLeave={() => {
        pointerRef.current.active = false;
      }}
      className={`relative w-full min-h-[680px] flex flex-col justify-between p-6 md:p-14 bg-[#07140f] text-[#e6f7ef] overflow-hidden ${className}`}
      role="region"
      aria-label="Organic fluid typography composition"
    >
      {/* Canvas 2D fluid field (z-0, interactive to pointer, non-occluded) */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0" aria-hidden="true" />

      {/* Dedicated SVG gooey metaball cluster behind headline */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none z-[1] opacity-40"
        viewBox="0 0 800 500"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <filter id="gooey-organic-261">
            <feGaussianBlur in="SourceGraphic" stdDeviation="16" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"
              result="gooey"
            />
            <feBlend in="SourceGraphic" in2="gooey" />
          </filter>
        </defs>
        <g filter="url(#gooey-organic-261)">
          <circle cx="240" cy="210" r="64" fill="#10b981" fillOpacity="0.28" />
          <circle cx="330" cy="185" r="48" fill="#2dd4bf" fillOpacity="0.25" />
          <circle cx="520" cy="260" r="72" fill="#059669" fillOpacity="0.26" />
          <circle cx="590" cy="210" r="42" fill="#34d399" fillOpacity="0.22" />
        </g>
      </svg>

      {/* Top Navigation & State Controls */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 pointer-events-none">
        <span className="text-[11px] font-mono tracking-[0.28em] uppercase text-[#6ee7b7]">
          BIOLUMINESCENT FLOW · SEED #{flowSeed}
        </span>

        <div className="flex flex-wrap gap-2 pointer-events-auto">
          {(['idle', 'loading', 'empty', 'error'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              aria-pressed={mode === m}
              className={`px-3 py-1 rounded-full text-[10px] font-mono tracking-[0.2em] uppercase border transition-colors cursor-pointer ${
                mode === m
                  ? 'bg-[#34d399] text-[#07140f] border-[#34d399] font-bold'
                  : 'bg-[#07140f]/70 text-[#a7f3d0] border-[#34d399]/30 hover:border-[#34d399]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content Stage */}
      <div className="relative z-10 my-auto py-8 max-w-5xl mx-auto w-full text-center pointer-events-none">
        {mode === 'loading' && (
          <div className="pointer-events-auto mx-auto max-w-md p-10 rounded-3xl bg-[#07140f]/85 border border-[#34d399]/30 backdrop-blur-md flex flex-col items-center gap-4">
            <div className="w-16 h-1 bg-[#34d399] animate-pulse rounded-full" />
            <p className="text-xs font-mono tracking-[0.28em] uppercase text-[#a7f3d0]">
              Fluid field initialising…
            </p>
          </div>
        )}

        {mode === 'empty' && (
          <div className="pointer-events-auto mx-auto max-w-md p-10 rounded-3xl bg-[#07140f]/85 border border-[#34d399]/25 backdrop-blur-md flex flex-col items-center">
            <h2 className="text-4xl md:text-5xl font-light italic tracking-tight text-[#a7f3d0]">
              No current
            </h2>
            <p className="mt-3 text-sm text-[#94a3b8]">
              The fluid composition has no flow to render.
            </p>
            <button
              type="button"
              onClick={() => setMode('idle')}
              className="mt-7 px-7 py-3 rounded-full text-[11px] font-mono tracking-[0.22em] uppercase border border-[#34d399]/50 text-[#e6f7ef] hover:bg-[#34d399] hover:text-[#07140f] transition-colors cursor-pointer"
            >
              Start Flow
            </button>
          </div>
        )}

        {mode === 'error' && (
          <div className="pointer-events-auto mx-auto max-w-md p-10 rounded-3xl bg-[#07140f]/90 border border-[#fb7185]/60 backdrop-blur-md flex flex-col items-center">
            <h2 className="text-4xl md:text-5xl font-light italic tracking-tight text-[#fb7185]">
              Flow fault
            </h2>
            <p className="mt-3 text-sm text-[#cbd5e1]">
              Unable to stabilize the generative current. Retry to resume.
            </p>
            <button
              type="button"
              onClick={() => setMode('idle')}
              className="mt-7 px-7 py-3 rounded-full text-[11px] font-mono tracking-[0.22em] uppercase border border-[#fb7185] text-[#fb7185] hover:bg-[#fb7185] hover:text-[#07140f] transition-colors cursor-pointer"
            >
              Resume Flow
            </button>
          </div>
        )}

        {mode === 'idle' && (
          <div className="flex flex-col items-center">
            <h1 className="text-[clamp(2.6rem,7vw,5.6rem)] font-light leading-[0.98] tracking-tighter italic text-[#ecfdf5] drop-shadow-[0_6px_30px_rgba(52,211,153,0.28)]">
              {headline}
            </h1>
            <p className="mt-4 text-lg md:text-2xl font-light tracking-[0.24em] uppercase text-[#6ee7b7]">
              {subhead}
            </p>
            <p className="mt-6 text-sm md:text-base text-[#ccebe0]/85 max-w-xl leading-relaxed tracking-wide">
              {body}
            </p>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-6 pointer-events-auto">
              <button
                type="button"
                onClick={handleRegenerate}
                className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full text-[11px] font-mono font-bold tracking-[0.22em] uppercase border border-[#34d399]/60 bg-[#0d241c]/80 text-[#ecfdf5] hover:bg-[#34d399] hover:text-[#07140f] transition-colors cursor-pointer"
              >
                <span>Regenerate Flow</span>
                <span aria-hidden="true">▸</span>
              </button>
              <span className="text-[11px] font-mono tracking-[0.22em] uppercase text-[#6ee7b7]/80">
                {reducedMotion ? 'Reduced motion · Static field' : 'Fluid field · Cursor-reactive'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Footer Hint */}
      <footer className="relative z-10 pt-4 border-t border-[#34d399]/20 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono tracking-[0.24em] uppercase text-[#6ee7b7]/75 pointer-events-none">
        <span>SVG METABALL FILTER + CANVAS 2D STREAMLINES</span>
        <span>MOVE POINTER TO ATTRACT PARTICLES</span>
      </footer>
    </section>
  );
}

export default OrganicFluidTypography;
