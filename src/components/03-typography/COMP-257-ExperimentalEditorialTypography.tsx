import * as React from 'react';

/**
 * COMP-257 — Experimental Editorial Typography
 *
 * Swiss / high-fashion editorial print composition on warm archival paper
 * (#f6f1e7) with international vermilion (#d9381e) accents, reactive Canvas 2D
 * typographic drafting grid, staggered column kinetics, interactive keyword
 * scramble chips, and full keyboard/reduced-motion support.
 */

type State = 'idle' | 'loading' | 'empty' | 'error';

interface ExperimentalEditorialTypographyProps {
  className?: string;
  initialState?: State;
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
// <----INSERT YOUR TYPOGRAPHY / COPY----->
const KEYWORDS = ['TYPOGRAPHY', 'MOTION', 'EDITORIAL', 'GRID', 'COUNTERFORM'] as const;
const HEADLINE = 'THE EDITORIAL';
const SUBHEAD = 'A kinetic composition of type, space, and tension.';

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function ExperimentalEditorialTypography({
  className = '',
  initialState = 'idle',
}: ExperimentalEditorialTypographyProps) {
  const [state, setState] = React.useState<State>(initialState);
  const [activeKeyword, setActiveKeyword] = React.useState<string | null>(null);
  const [scrambleAll, setScrambleAll] = React.useState(false);
  const [revealed, setRevealed] = React.useState(false);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const pointerRef = React.useRef({ x: -1, y: -1, active: false });

  const reducedMotion = React.useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  // Keyboard shortcuts: 1-4 states, Space/Enter scramble toggle
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, State> = {
        '1': 'idle',
        '2': 'loading',
        '3': 'empty',
        '4': 'error',
      };
      if (map[e.key]) {
        setState(map[e.key]);
        setScrambleAll(false);
      } else if (e.key === ' ' && document.activeElement?.tagName !== 'BUTTON') {
        e.preventDefault();
        setScrambleAll((s) => !s);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Immediate smooth mount reveal
  React.useEffect(() => {
    if (reducedMotion || state !== 'idle') {
      setRevealed(true);
      return;
    }
    const raf = requestAnimationFrame(() => setRevealed(true));
    return () => cancelAnimationFrame(raf);
  }, [state, reducedMotion]);

  // Canvas 2D editorial baseline-grid & cursor crosshair field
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
    let time = 0;

    const draw = () => {
      if (disposed) return;
      time += 0.015;
      const w = canvas.clientWidth || 960;
      const h = canvas.clientHeight || 680;
      ctx.clearRect(0, 0, w, h);

      // Subtle architectural baseline grid
      const step = 48;
      ctx.strokeStyle = 'rgba(22, 19, 17, 0.055)';
      ctx.lineWidth = 1;
      for (let x = step; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = step; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Reactive editorial ink nodes at intersections near cursor
      const px = pointerRef.current.active ? pointerRef.current.x : w * 0.35 + Math.cos(time) * 60;
      const py = pointerRef.current.active ? pointerRef.current.y : h * 0.45 + Math.sin(time * 0.8) * 40;

      for (let x = step; x < w; x += step * 2) {
        for (let y = step; y < h; y += step * 2) {
          const dist = Math.hypot(px - x, py - y);
          if (dist < 180) {
            const strength = 1 - dist / 180;
            ctx.fillStyle = `rgba(217, 56, 30, ${0.15 + strength * 0.45})`;
            ctx.beginPath();
            ctx.arc(x, y, 1.5 + strength * 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Subtle registration crosshair at active focus
      ctx.strokeStyle = 'rgba(217, 56, 30, 0.25)';
      ctx.beginPath();
      ctx.arc(px, py, 22 + Math.sin(time * 2) * 3, 0, Math.PI * 2);
      ctx.stroke();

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

  const scrambleText = (text: string, seedOffset: number): string =>
    text
      .split('')
      .map((ch, idx) =>
        ch === ' ' ? ' ' : LETTERS[(idx * 7 + seedOffset + Math.floor(Math.random() * 6)) % LETTERS.length],
      )
      .join('');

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
      className={`relative w-full min-h-[680px] flex flex-col justify-between overflow-hidden bg-[#f6f1e7] text-[#161311] px-6 py-10 md:px-14 md:py-12 ${className}`}
      role="region"
      aria-label="Experimental editorial typography composition"
      aria-live="polite"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0"
        aria-hidden="true"
      />

      {/* Editorial Folio Header */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-[#161311]/15 pb-4 pointer-events-none">
        <div className="flex items-center gap-3 text-[11px] font-mono tracking-[0.26em] uppercase text-[#5c554e]">
          <span className="inline-block px-2 py-0.5 bg-[#d9381e] text-[#fffdf9] font-bold">
            VOL. 04
          </span>
          <span>SWISS EDITORIAL TYPOGRAPHY</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
          {(['idle', 'loading', 'empty', 'error'] as State[]).map((s, idx) => (
            <button
              key={s}
              type="button"
              onClick={() => setState(s)}
              aria-pressed={state === s}
              className={`px-3 py-1 text-[10px] font-mono tracking-[0.2em] uppercase border transition-colors cursor-pointer ${
                state === s
                  ? 'bg-[#161311] text-[#f6f1e7] border-[#161311]'
                  : 'bg-[#f6f1e7]/80 text-[#5c554e] border-[#161311]/20 hover:border-[#d9381e] hover:text-[#d9381e]'
              }`}
            >
              {idx + 1}·{s}
            </button>
          ))}
        </div>
      </header>

      {/* Main Editorial Stage */}
      <div className="relative z-10 my-auto py-8 max-w-6xl mx-auto w-full pointer-events-none">
        {state === 'loading' && (
          <div className="pointer-events-auto mx-auto max-w-md py-16 px-8 border border-[#161311]/20 bg-[#fffdf9]/90 flex flex-col items-center text-center gap-4">
            <div className="flex gap-2">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="w-2.5 h-2.5 rounded-full bg-[#d9381e] animate-pulse"
                  style={{ animationDelay: `${i * 150}ms` }}
                />
              ))}
            </div>
            <p className="text-xs font-mono tracking-[0.28em] uppercase text-[#5c554e]">
              Setting lead type &amp; baseline grid…
            </p>
          </div>
        )}

        {state === 'empty' && (
          <div className="pointer-events-auto mx-auto max-w-md py-14 px-8 border border-[#161311]/20 bg-[#fffdf9]/90 text-center">
            <p className="text-3xl font-serif italic text-[#5c554e] mb-2">∅</p>
            <h3 className="text-lg font-bold tracking-tight mb-2">Blank Galley Proof</h3>
            <p className="text-sm text-[#5c554e] mb-5">
              No manuscript loaded on the editorial grid.
            </p>
            <button
              type="button"
              onClick={() => setState('idle')}
              className="px-5 py-2 text-xs font-mono uppercase tracking-[0.22em] bg-[#161311] text-[#f6f1e7] hover:bg-[#d9381e] transition-colors cursor-pointer"
            >
              Restore Composition
            </button>
          </div>
        )}

        {state === 'error' && (
          <div className="pointer-events-auto mx-auto max-w-md py-14 px-8 border-2 border-[#d9381e] bg-[#fffdf9]/95 text-center">
            <p className="text-xs font-mono tracking-[0.28em] uppercase text-[#d9381e] font-bold mb-2">
              TYPESETTING FAULT
            </p>
            <h3 className="text-lg font-bold tracking-tight mb-2">Column Overflow Detected</h3>
            <p className="text-sm text-[#5c554e] mb-5">
              Grid constraints exceeded tolerance. Reset press layout.
            </p>
            <button
              type="button"
              onClick={() => setState('idle')}
              className="px-5 py-2 text-xs font-mono uppercase tracking-[0.22em] bg-[#d9381e] text-white cursor-pointer"
            >
              Reset Press
            </button>
          </div>
        )}

        {state === 'idle' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Column 1: Drop-cap + Headline */}
            <div className="lg:col-span-6 relative">
              <span
                className="block text-[5.5rem] lg:text-[7.5rem] font-serif font-black italic leading-[0.8] tracking-tighter text-[#d9381e]/18 select-none"
                aria-hidden="true"
              >
                T
              </span>
              <h1
                className="mt-[-2rem] text-[2.75rem] lg:text-[4.4rem] font-black leading-[0.95] tracking-tighter text-[#161311]"
                style={{
                  clipPath:
                    revealed || reducedMotion
                      ? 'polygon(0 0, 100% 0, 100% 100%, 0 100%)'
                      : 'polygon(0 0, 100% 0, 100% 0, 0 0)',
                  transition: reducedMotion
                    ? 'none'
                    : 'clip-path 0.9s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {HEADLINE}
              </h1>
              <div className="mt-4 h-[2px] w-24 bg-[#d9381e]" />
            </div>

            {/* Column 2: Subhead + Body */}
            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs md:text-sm font-mono tracking-[0.24em] uppercase text-[#d9381e] font-bold">
                {SUBHEAD}
              </p>
              <p className="text-base md:text-lg leading-relaxed text-[#2d2824] max-w-xl">
                <strong className="font-semibold text-[#d9381e]">Experimental</strong> typography
                treats the page as a canvas rather than a container. Letters overlap, columns diverge,
                and meaning emerges from the interplay of form and counter-form through asymmetric
                hierarchy and editorial rhythm.
              </p>
            </div>

            {/* Pull Quote spanning full row */}
            <blockquote className="lg:col-span-12 relative pl-6 md:pl-8 border-l-4 border-[#d9381e] bg-[#fffdf8]/85 p-6 md:p-8 border-t border-r border-b border-t-[#161311]/10 border-r-[#161311]/10 border-b-[#161311]/10">
              <p className="text-xl md:text-2xl italic leading-relaxed text-[#161311] font-serif">
                ‘Meaning emerges not from the letter alone, but from the silence between letters —
                the counter, the gutter, the breath before the next word.’
              </p>
              <footer className="mt-3 text-[11px] font-mono tracking-[0.28em] uppercase text-[#5c554e]">
                — Editorial Notes, Vol. I
              </footer>
            </blockquote>

            {/* Interactive Keyword Chips */}
            <div className="lg:col-span-12 flex flex-wrap items-center gap-3 pointer-events-auto">
              {KEYWORDS.map((word, idx) => {
                const isScrambled = scrambleAll || activeKeyword === word;
                return (
                  <button
                    key={word}
                    type="button"
                    onMouseEnter={() => setActiveKeyword(word)}
                    onMouseLeave={() => setActiveKeyword(null)}
                    onFocus={() => setActiveKeyword(word)}
                    onBlur={() => setActiveKeyword(null)}
                    onClick={() => setActiveKeyword((cur) => (cur === word ? null : word))}
                    className={`px-4 py-2 rounded-full border text-xs font-mono font-semibold tracking-[0.18em] transition-all duration-200 cursor-pointer ${
                      isScrambled
                        ? 'bg-[#d9381e] text-[#fffdf9] border-[#d9381e] shadow-[0_6px_18px_rgba(217,56,30,0.28)]'
                        : 'bg-[#fffdf9]/80 border-[#161311]/25 text-[#161311] hover:border-[#d9381e] hover:text-[#d9381e]'
                    }`}
                    aria-label={`Highlight keyword: ${word}`}
                  >
                    {isScrambled ? scrambleText(word, idx) : word}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Keyboard Hint Footer */}
      <footer className="relative z-10 pt-4 border-t border-[#161311]/15 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#5c554e] pointer-events-none">
        <span>
          <strong className="text-[#d9381e]">KEYS 1–4:</strong> STATES ·{' '}
          <strong className="text-[#d9381e]">SPACE:</strong> SCRAMBLE ·{' '}
          <strong className="text-[#d9381e]">HOVER:</strong> GLYPH REMIX
        </span>
        <span>BASELINE GRID 48PX</span>
      </footer>
    </section>
  );
}

export default ExperimentalEditorialTypography;
