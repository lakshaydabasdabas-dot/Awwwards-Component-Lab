import * as React from 'react';

/**
 * COMP-262 — Retro-Futurism Typography
 *
 * Synthwave CRT typographic terminal with a Canvas 2D perspective vector
 * horizon grid & scanline sweep, chrome-to-cyan headline with chromatic magenta
 * drop shadow, interactive glitch chips, visible editorial copy, and full
 * keyboard + state-pill support.
 */

type State = 'idle' | 'loading' | 'empty' | 'error';

interface RetroFuturismTypographyProps {
  className?: string;
  initialState?: State;
}

const HEADLINE = 'NEON_84';
const SUBHEAD = 'RETRO FUTURE INTERFACE';
// <----INSERT YOUR TYPOGRAPHY / COPY----->
const CHIPS = ['GRID', 'CYCLE', 'SCAN', 'VOID', 'NEON', 'CYBER'] as const;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function RetroFuturismTypography({
  className = '',
  initialState = 'idle',
}: RetroFuturismTypographyProps) {
  const [state, setState] = React.useState<State>(initialState);
  const [glitch, setGlitch] = React.useState(false);
  const [activeChip, setActiveChip] = React.useState<string>('GRID');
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

  // Canvas 2D synthwave perspective horizon floor & CRT scan sweep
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

    let disposed = false;
    let rafId = 0;
    let t = 0;

    const draw = () => {
      if (disposed) return;
      t += 0.016;
      const w = canvas.clientWidth || 960;
      const h = canvas.clientHeight || 680;
      ctx.clearRect(0, 0, w, h);

      const px = pointerRef.current.x;
      const py = pointerRef.current.y;
      const horizonY = h * (0.56 + (py - 0.5) * 0.08);
      const vanishX = w * (0.5 + (px - 0.5) * 0.14);

      // Ambient horizon glow
      const grad = ctx.createRadialGradient(vanishX, horizonY, 10, vanishX, horizonY, w * 0.55);
      grad.addColorStop(0, 'rgba(244, 63, 158, 0.22)');
      grad.addColorStop(0.5, 'rgba(34, 211, 238, 0.08)');
      grad.addColorStop(1, 'rgba(5, 6, 20, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Perspective radiating grid lines
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.22)';
      ctx.lineWidth = 1;
      for (let i = -10; i <= 10; i++) {
        ctx.beginPath();
        ctx.moveTo(vanishX, horizonY);
        ctx.lineTo(vanishX + i * (w * 0.14), h);
        ctx.stroke();
      }

      // Scrolling horizontal depth rails
      const scroll = reducedMotion ? 0 : (t * 0.65) % 1;
      for (let r = 0; r < 10; r++) {
        const depth = (r + scroll) / 10;
        const y = horizonY + Math.pow(depth, 2.2) * (h - horizonY);
        ctx.strokeStyle = `rgba(34, 211, 238, ${0.08 + depth * 0.24})`;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Horizon baseline
      ctx.strokeStyle = 'rgba(244, 63, 158, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(w, horizonY);
      ctx.stroke();

      // Travelling CRT scanline beam
      if (!reducedMotion) {
        const scanY = ((t * 90) % h);
        ctx.fillStyle = 'rgba(34, 211, 238, 0.09)';
        ctx.fillRect(0, scanY, w, 3);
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

  const glitchChar = (ch: string, idx: number) => {
    const glyphs = '#$%&0184*@';
    return idx % 2 === 0 ? glyphs[(idx * 3 + 2) % glyphs.length] : ch;
  };

  return (
    <section
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        pointerRef.current = {
          x: (e.clientX - rect.left) / rect.width,
          y: (e.clientY - rect.top) / rect.height,
        };
      }}
      className={`relative w-full min-h-[680px] flex flex-col justify-between overflow-hidden bg-[#050614] text-[#e6e6fa] px-6 py-10 md:px-14 md:py-12 ${className}`}
      role="region"
      aria-label="Retro-futurism typography composition"
      aria-live="polite"
    >
      {/* Perspective Vector Horizon Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0" aria-hidden="true" />

      {/* Subtle CRT scanline overlay */}
      <div
        className="pointer-events-none absolute inset-0 z-[1] opacity-35"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, transparent 0px, transparent 2px, rgba(0, 0, 0, 0.35) 2px, rgba(0, 0, 0, 0.35) 4px)',
        }}
        aria-hidden="true"
      />

      {/* Top Terminal Header */}
      <header className="relative z-10 max-w-5xl mx-auto w-full flex flex-wrap items-center justify-between gap-4 pointer-events-none">
        <span className="text-[11px] font-mono tracking-[0.3em] uppercase text-[#22d3ee]">
          TERMINAL_84 // MODE: {activeChip}
        </span>
        <div className="flex flex-wrap gap-2 pointer-events-auto">
          {(['idle', 'loading', 'empty', 'error'] as State[]).map((s, idx) => (
            <button
              key={s}
              type="button"
              onClick={() => setState(s)}
              aria-pressed={state === s}
              className={`px-3 py-1 rounded text-[10px] font-mono tracking-[0.22em] uppercase border transition-colors cursor-pointer ${
                state === s
                  ? 'bg-[#22d3ee] text-[#050614] border-[#22d3ee] font-bold'
                  : 'bg-[#050614]/75 text-[#a5f3fc] border-[#22d3ee]/30 hover:border-[#f43f9e]'
              }`}
            >
              {idx + 1}·{s}
            </button>
          ))}
        </div>
      </header>

      {/* Center Composition */}
      <div className="relative z-10 my-auto py-8 max-w-5xl mx-auto w-full pointer-events-none">
        {state === 'loading' && (
          <div className="pointer-events-auto mx-auto max-w-md p-10 rounded-xl bg-[#050614]/90 border border-[#22d3ee]/40 backdrop-blur-md flex flex-col items-center gap-4 text-center">
            <div className="w-10 h-10 border-4 border-[#22d3ee]/30 border-t-[#f43f9e] rounded-full animate-spin" />
            <p className="text-xs font-mono tracking-[0.3em] uppercase text-[#22d3ee]">
              Booting horizon grid…
            </p>
          </div>
        )}

        {state === 'empty' && (
          <div className="pointer-events-auto mx-auto max-w-md p-10 rounded-xl bg-[#050614]/90 border border-[#22d3ee]/30 backdrop-blur-md text-center">
            <p className="text-2xl font-mono text-[#22d3ee]/60 mb-2">∅</p>
            <h3 className="text-sm font-mono tracking-[0.28em] uppercase mb-2">NO SIGNAL</h3>
            <p className="text-xs text-[#94a3b8] mb-5">Grid uninitialised.</p>
            <button
              type="button"
              onClick={() => setState('idle')}
              className="px-5 py-2 rounded bg-[#22d3ee] text-[#050614] text-xs font-mono font-bold uppercase tracking-[0.2em] cursor-pointer"
            >
              Restore Grid
            </button>
          </div>
        )}

        {state === 'error' && (
          <div className="pointer-events-auto mx-auto max-w-md p-10 rounded-xl bg-[#050614]/95 border border-[#f43f9e] backdrop-blur-md text-center">
            <p className="text-xs font-mono tracking-[0.3em] uppercase text-[#f43f9e] font-bold mb-2">
              CRT FAILURE
            </p>
            <p className="text-sm text-[#e2e8f0] mb-5">Cathode sync destabilized.</p>
            <button
              type="button"
              onClick={() => setState('idle')}
              className="px-5 py-2 rounded bg-[#f43f9e] text-white text-xs font-mono font-bold uppercase tracking-[0.2em] cursor-pointer"
            >
              Reboot Tube
            </button>
          </div>
        )}

        {state === 'idle' && (
          <div>
            <h1
              className="pointer-events-auto inline-block text-[clamp(3.6rem,11vw,7.5rem)] font-black leading-none tracking-tighter text-transparent bg-clip-text select-none cursor-pointer"
              style={{
                backgroundImage: 'linear-gradient(180deg, #ffffff 0%, #a5f3fc 52%, #22d3ee 100%)',
                filter: 'drop-shadow(4px 4px 0px #f43f9e)',
              }}
              onMouseEnter={() => setGlitch(true)}
              onMouseLeave={() => setGlitch(false)}
              onFocus={() => setGlitch(true)}
              onBlur={() => setGlitch(false)}
              tabIndex={0}
              role="button"
              aria-label="Glitch chrome headline"
            >
              {glitch ? HEADLINE.split('').map(glitchChar).join('') : HEADLINE}
            </h1>

            <div className="mt-5 flex gap-3" aria-hidden="true">
              <div className="w-24 h-[2px] bg-[#22d3ee] shadow-[0_0_12px_rgba(34,211,238,0.7)]" />
              <div className="w-10 h-[2px] bg-[#f43f9e] shadow-[0_0_12px_rgba(244,63,158,0.7)]" />
            </div>

            <p className="mt-6 text-xs md:text-sm tracking-[0.42em] uppercase text-[#22d3ee] font-mono font-bold">
              {SUBHEAD}
            </p>

            {/* Visible body copy (fixed opacity bug) */}
            <p className="mt-5 text-sm md:text-base leading-relaxed text-[#cbd5e1] max-w-xl font-mono bg-[#050614]/65 p-4 rounded-lg border border-[#22d3ee]/15 backdrop-blur-sm">
              Welcome to 1984 — as imagined from 2025. <strong className="text-white">Chrome</strong>{' '}
              type, perspective grid horizons, and <strong className="text-[#22d3ee]">neon</strong>{' '}
              glow define this retro-futuristic typographic system while CRT scanlines sweep across
              the tube.
            </p>

            {/* Interactive vector chips */}
            <div className="mt-8 flex flex-wrap gap-3 pointer-events-auto">
              {CHIPS.map((word) => {
                const isSelected = activeChip === word;
                return (
                  <button
                    key={word}
                    type="button"
                    onClick={() => {
                      setActiveChip(word);
                      setGlitch((g) => !g);
                    }}
                    onMouseEnter={() => setGlitch(true)}
                    onMouseLeave={() => setGlitch(false)}
                    aria-pressed={isSelected}
                    className={`px-5 py-2 rounded text-[11px] tracking-[0.26em] uppercase font-mono font-bold border transition-all duration-200 cursor-pointer ${
                      isSelected
                        ? 'bg-[#f43f9e] text-[#050614] border-[#f43f9e] shadow-[0_0_20px_rgba(244,63,158,0.5)]'
                        : 'bg-[#050614]/70 border-[#22d3ee]/35 text-[#a5f3fc] hover:border-[#22d3ee] hover:text-white'
                    }`}
                  >
                    {word}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Footer Hints */}
      <footer className="relative z-10 max-w-5xl mx-auto w-full pt-4 border-t border-[#22d3ee]/20 flex flex-wrap items-center justify-between gap-2 text-[10px] tracking-[0.26em] uppercase text-[#93c5fd] font-mono pointer-events-none">
        <span>KEYS 1–4: STATES · HOVER HEADLINE: GLITCH · TAB: NAVIGATE</span>
        <span>VECTOR HORIZON ACTIVE</span>
      </footer>
    </section>
  );
}

export default RetroFuturismTypography;
