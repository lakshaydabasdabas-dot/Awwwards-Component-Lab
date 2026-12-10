import * as React from 'react';

/**
 * COMP-259 — Maximalist Visual Systems Typography
 *
 * High-energy maximalist visual system on deep cobalt-noir (#0b091a) with
 * coral, cyan, marigold, and ultramarine chromatic contrast, interactive
 * Canvas 2D halftone & geometric burst field, full-fit kinetic display type,
 * staggered non-overlapping badge collage, and infinite marquee ribbon.
 */

type State = 'idle' | 'loading' | 'empty' | 'error';

interface MaximalistTypographyProps {
  className?: string;
  initialState?: State;
}

const HEADLINE = 'MAXIMALISM';
const SUBHEAD = 'MORE IS MORE. MORE IS EVERYTHING.';
// <----INSERT YOUR TYPOGRAPHY / COPY----->
const ACCENTS = ['EXCESS', 'LAYER', 'COLLIDE', 'OVERFLOW', 'SATURATE', 'REPEAT'] as const;
const BADGE_PALETTE = [
  { bg: '#ffb800', ink: '#0b091a', rot: -3 },
  { bg: '#ff3d5a', ink: '#ffffff', rot: 2 },
  { bg: '#00e5ff', ink: '#0b091a', rot: -2 },
  { bg: '#6d4aff', ink: '#ffffff', rot: 3 },
  { bg: '#ff70a6', ink: '#0b091a', rot: -1.5 },
  { bg: '#38bdf8', ink: '#0b091a', rot: 2.5 },
] as const;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function MaximalistTypography({
  className = '',
  initialState = 'idle',
}: MaximalistTypographyProps) {
  const [state, setState] = React.useState<State>(initialState);
  const [activeBadge, setActiveBadge] = React.useState<string>('LAYER');
  const [tilt, setTilt] = React.useState({ x: 0, y: 0 });
  const [marqueeOffset, setMarqueeOffset] = React.useState(0);
  const [reducedMotion, setReducedMotion] = React.useState(false);

  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const pointerRef = React.useRef({ x: 0.5, y: 0.5 });

  React.useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, State> = {
        '1': 'idle',
        '2': 'loading',
        '3': 'empty',
        '4': 'error',
      };
      if (map[e.key]) setState(map[e.key]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Bounded RAF marquee ribbon with clean cancellation
  React.useEffect(() => {
    if (reducedMotion || state !== 'idle') return;
    let rafId = 0;
    let offset = 0;
    const step = () => {
      offset = (offset + 0.6) % 420;
      setMarqueeOffset(offset);
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion, state]);

  // Canvas 2D chromatic halftone & orbital burst field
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

    const shapes = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 97) % 100,
      y: (i * 53) % 100,
      r: 8 + (i % 5) * 7,
      speed: 0.4 + (i % 4) * 0.25,
      color: BADGE_PALETTE[i % BADGE_PALETTE.length].bg,
      kind: i % 3,
    }));

    let disposed = false;
    let rafId = 0;
    let t = 0;

    const draw = () => {
      if (disposed) return;
      t += 0.016;
      const w = canvas.clientWidth || 960;
      const h = canvas.clientHeight || 680;
      ctx.clearRect(0, 0, w, h);

      // Halftone dot matrix
      ctx.fillStyle = 'rgba(0, 229, 255, 0.12)';
      for (let x = 24; x < w; x += 36) {
        for (let y = 24; y < h; y += 36) {
          ctx.beginPath();
          ctx.arc(x, y, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const mx = pointerRef.current.x * w;
      const my = pointerRef.current.y * h;

      // Floating maximalist geometric tokens
      for (const s of shapes) {
        const px = (s.x / 100) * w + Math.sin(t * s.speed + s.y) * 14 + (mx - w * 0.5) * 0.14;
        const py = (s.y / 100) * h + Math.cos(t * s.speed + s.x) * 14 + (my - h * 0.5) * 0.14;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(t * 0.3 * s.speed);
        ctx.globalAlpha = 0.16;
        ctx.strokeStyle = s.color;
        ctx.fillStyle = s.color;
        ctx.lineWidth = 2;

        if (s.kind === 0) {
          ctx.beginPath();
          ctx.arc(0, 0, s.r, 0, Math.PI * 2);
          ctx.stroke();
        } else if (s.kind === 1) {
          ctx.strokeRect(-s.r * 0.7, -s.r * 0.7, s.r * 1.4, s.r * 1.4);
        } else {
          ctx.beginPath();
          ctx.moveTo(-s.r * 0.6, 0);
          ctx.lineTo(s.r * 0.6, 0);
          ctx.moveTo(0, -s.r * 0.6);
          ctx.lineTo(0, s.r * 0.6);
          ctx.stroke();
        }
        ctx.restore();
      }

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
  }, [reducedMotion]);

  const marqueeItems = [...ACCENTS, ...ACCENTS, ...ACCENTS];

  return (
    <section
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = (e.clientX - rect.left) / rect.width;
        const ny = (e.clientY - rect.top) / rect.height;
        pointerRef.current = { x: nx, y: ny };
        if (!reducedMotion) {
          setTilt({ x: (nx - 0.5) * 10, y: (ny - 0.5) * 8 });
        }
      }}
      className={`relative w-full min-h-[680px] flex flex-col justify-between overflow-hidden bg-[#0b091a] text-[#fff8eb] px-6 py-8 md:px-12 md:py-10 ${className}`}
      role="region"
      aria-label="Maximalist visual systems typography composition"
      aria-live="polite"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0" aria-hidden="true" />

      {/* Marquee Ribbon + State Switcher */}
      <header className="relative z-10 flex flex-col gap-4 pointer-events-none">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] font-mono font-bold tracking-[0.28em] uppercase text-[#00e5ff]">
            CHROMA SYSTEM · ACTIVE MODE: {activeBadge}
          </span>
          <div className="flex flex-wrap gap-2 pointer-events-auto">
            {(['idle', 'loading', 'empty', 'error'] as State[]).map((s, idx) => (
              <button
                key={s}
                type="button"
                onClick={() => setState(s)}
                aria-pressed={state === s}
                className={`px-3 py-1 text-[10px] font-mono font-bold tracking-[0.2em] uppercase border transition-colors cursor-pointer ${
                  state === s
                    ? 'bg-[#ffb800] text-[#0b091a] border-[#ffb800]'
                    : 'bg-[#151133]/80 text-[#e2e8f0] border-white/20 hover:border-[#00e5ff]'
                }`}
              >
                {idx + 1}·{s}
              </button>
            ))}
          </div>
        </div>

        <div className="relative overflow-hidden py-2.5 border-y border-[#ffb800]/35 bg-[#151133]/85 backdrop-blur-sm">
          <div
            className="flex items-center gap-8 whitespace-nowrap text-xs font-mono font-black tracking-[0.3em] uppercase"
            style={{ transform: `translateX(-${marqueeOffset}px)` }}
            aria-hidden="true"
          >
            {marqueeItems.map((word, idx) => (
              <span
                key={`${word}-${idx}`}
                style={{ color: BADGE_PALETTE[idx % BADGE_PALETTE.length].bg }}
              >
                {word} •
              </span>
            ))}
          </div>
        </div>
      </header>

      {/* Main Maximalist Collage */}
      <div className="relative z-10 my-auto py-6 max-w-6xl mx-auto w-full pointer-events-none">
        {state === 'loading' && (
          <div className="pointer-events-auto mx-auto max-w-md p-10 rounded-2xl bg-[#151133]/90 border-2 border-[#00e5ff] text-center flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-4 border-[#ffb800]/30 border-t-[#ff3d5a] rounded-full animate-spin" />
            <p className="text-xs font-mono tracking-[0.3em] uppercase text-[#00e5ff] font-bold">
              Stacking chromatic layers…
            </p>
          </div>
        )}

        {state === 'empty' && (
          <div className="pointer-events-auto mx-auto max-w-md p-10 rounded-2xl bg-[#151133]/90 border-2 border-[#ffb800] text-center">
            <p className="text-2xl text-[#ffb800] mb-2">✧</p>
            <h3 className="text-lg font-black tracking-wider uppercase mb-2">Canvas Empty</h3>
            <p className="text-sm text-[#cbd5e1] mb-4">Maximalism demands abundance.</p>
            <button
              type="button"
              onClick={() => setState('idle')}
              className="px-5 py-2 bg-[#ffb800] text-[#0b091a] text-xs font-mono font-black uppercase tracking-[0.2em] cursor-pointer"
            >
              Restore Collage
            </button>
          </div>
        )}

        {state === 'error' && (
          <div className="pointer-events-auto mx-auto max-w-md p-10 rounded-2xl bg-[#151133]/95 border-2 border-[#ff3d5a] text-center">
            <p className="text-xs font-mono tracking-[0.3em] uppercase text-[#ff3d5a] font-black mb-2">
              OVERFLOW EXCEPTION
            </p>
            <h3 className="text-lg font-black mb-2">Chromatic Saturation Hit 100%</h3>
            <button
              type="button"
              onClick={() => setState('idle')}
              className="mt-3 px-5 py-2 bg-[#ff3d5a] text-white text-xs font-mono font-black uppercase tracking-[0.2em] cursor-pointer"
            >
              Reboot Collage
            </button>
          </div>
        )}

        {state === 'idle' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Full-fit Oversized Display Headline */}
            <div
              className="lg:col-span-12"
              style={{
                transform: reducedMotion
                  ? 'none'
                  : `rotate(${tilt.x * 0.18}deg) translate(${tilt.x * 0.8}px, ${tilt.y * 0.6}px)`,
                transition: 'transform 140ms ease-out',
              }}
            >
              <h1
                className="text-[clamp(3rem,9.2vw,7.4rem)] font-black leading-[0.9] tracking-tighter text-transparent bg-clip-text select-none"
                style={{
                  backgroundImage:
                    'linear-gradient(90deg, #ffb800 0%, #ff3d5a 45%, #00e5ff 85%, #a78bfa 100%)',
                  filter: 'drop-shadow(4px 4px 0px rgba(0, 229, 255, 0.75))',
                }}
              >
                {HEADLINE}
              </h1>
            </div>

            {/* Expressive Staggered Badge Cluster (readable, non-overlapping) */}
            <div className="lg:col-span-5 flex flex-wrap gap-3 pointer-events-auto">
              {ACCENTS.map((word, i) => {
                const pal = BADGE_PALETTE[i % BADGE_PALETTE.length];
                const isActive = activeBadge === word;
                return (
                  <button
                    key={word}
                    type="button"
                    onClick={() => setActiveBadge(word)}
                    aria-pressed={isActive}
                    className="px-4 py-2 text-xs font-mono font-black tracking-[0.24em] uppercase border-2 transition-transform duration-200 hover:scale-105 cursor-pointer"
                    style={{
                      backgroundColor: pal.bg,
                      color: pal.ink,
                      borderColor: isActive ? '#ffffff' : 'rgba(255,255,255,0.28)',
                      transform: reducedMotion ? 'none' : `rotate(${pal.rot}deg)`,
                      boxShadow: isActive ? '0 0 24px rgba(255,255,255,0.45)' : '4px 4px 0 #05040d',
                    }}
                  >
                    {word}
                  </button>
                );
              })}
            </div>

            {/* Editorial Copy Column */}
            <div className="lg:col-span-7 space-y-3 bg-[#151133]/75 border border-white/15 p-5 rounded-xl backdrop-blur-sm">
              <p className="text-xs font-mono font-bold tracking-[0.26em] uppercase text-[#ffb800]">
                {SUBHEAD}
              </p>
              <p className="text-sm md:text-base leading-relaxed text-[#f1f5f9]">
                <strong className="text-[#ffb800]">Maximalist</strong> typography refuses
                restraint. Letters stack, collide, and command every surface. Color clashes with
                intention — turning <strong className="text-[#ff3d5a]">abundance</strong> into an
                expressive architectural visual system.
              </p>
            </div>

            {/* Tilted Pull-Quote Callout */}
            <div
              className="lg:col-span-12 relative bg-[#151133]/90 border-2 border-[#00e5ff]/50 p-6 md:p-8 rounded-xl shadow-[8px_8px_0_#ff3d5a]"
              style={{ transform: reducedMotion ? 'none' : 'rotate(-0.8deg)' }}
            >
              <span
                className="absolute -top-3.5 -left-3.5 w-8 h-8 rounded-full bg-[#ff3d5a] text-white flex items-center justify-center text-xs font-black shadow-lg"
                aria-hidden="true"
              >
                ✧
              </span>
              <p className="text-lg md:text-xl italic font-serif text-[#fff8eb] leading-relaxed">
                ‘Excess is not a flaw — it is a system. Every layer, every clash, every deliberate
                collision encodes rhythm.’
              </p>
              <p className="mt-2 text-[11px] font-mono tracking-[0.3em] uppercase text-[#00e5ff] font-bold">
                — SYSTEM EXCESS, VOL. III
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Footer Hints */}
      <footer className="relative z-10 pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono tracking-[0.25em] uppercase text-[#94a3b8] pointer-events-none">
        <span>KEYS 1–4: STATES · CLICK BADGES: FOCUS LAYER</span>
        <span>REDUCED MOTION: FREEZES LOOPS</span>
      </footer>
    </section>
  );
}

export default MaximalistTypography;
