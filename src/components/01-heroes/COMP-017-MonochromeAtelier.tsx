import * as React from 'react';

/**
 * COMP-017 MonochromeAtelier — Monochromatic visual systems hero.
 * Palette: single-hue indigo (#0f172a / #3b82f6 / #93c5fd / #bfdbfe / #eff6ff).
 * Kinetic 3D-style card built purely in CSS transforms + perspective driven via DOM ref,
 * iridescent fresnel accent via conic gradients, clamp typography,
 * interactive monochrome token inspector, full keyboard ARIA, prefers-reduced-motion support.
 */

export interface COMP_017_MonochromeAtelierProps {
  className?: string;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const INDIGO_TOKENS = [
  { name: 'BASE / 950', hex: '#0F172A', lightText: true },
  { name: 'CORE / 500', hex: '#3B82F6', lightText: false },
  { name: 'MIST / 300', hex: '#93C5FD', lightText: false },
  { name: 'TINT / 50', hex: '#EFF6FF', lightText: false },
];

// <----INSERT YOUR CHART DATA----->
const ELEVATIONS = ['PERSPECTIVE 1200', 'FRESNEL DEPTH +60', 'MONOLITH STATIC'];

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_017_MonochromeAtelier({ className = '' }: COMP_017_MonochromeAtelierProps = {}) {
  const [showTokens, setShowTokens] = React.useState(false);
  const [presetIdx, setPresetIdx] = React.useState(0);
  const [reduced, setReduced] = React.useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  const cardWrapRef = React.useRef<HTMLDivElement>(null);
  const rafRef = React.useRef<number>(0);
  const targetRef = React.useRef({ x: 0, y: 0 });
  const currentRef = React.useRef({ x: 0, y: 0 });

  React.useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    setReduced(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  // Spring-lerp card tilt directly on DOM ref without 60fps React state re-renders
  React.useEffect(() => {
    const el = cardWrapRef.current;
    if (!el) return;
    if (reduced) {
      el.style.transform = 'perspective(1200px) rotateX(0deg) rotateY(0deg)';
      return;
    }

    let disposed = false;

    const move = (e: MouseEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      targetRef.current = { x: ny * 10, y: nx * 10 };
    };
    const touch = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      const nx = (t.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (t.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      targetRef.current = { x: ny * 10, y: nx * 10 };
    };
    const reset = () => {
      targetRef.current = { x: 0, y: 0 };
    };

    window.addEventListener('mousemove', move, { passive: true });
    window.addEventListener('touchmove', touch, { passive: true });
    window.addEventListener('mouseleave', reset);

    const loop = () => {
      if (disposed) return;
      const cur = currentRef.current;
      const tgt = targetRef.current;
      cur.x += (tgt.x - cur.x) * 0.12;
      cur.y += (tgt.y - cur.y) * 0.12;
      el.style.transform = `perspective(1200px) rotateX(${(-cur.x).toFixed(2)}deg) rotateY(${cur.y.toFixed(2)}deg)`;
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      window.removeEventListener('mousemove', move);
      window.removeEventListener('touchmove', touch);
      window.removeEventListener('mouseleave', reset);
      cancelAnimationFrame(rafRef.current);
    };
  }, [reduced]);

  return (
    <section
      className={`relative w-full min-h-screen flex items-center justify-center px-6 py-12 bg-[#0f172a] text-[#eff6ff] overflow-hidden selection:bg-[#3b82f6] selection:text-white ${className}`}
      role="region"
      aria-label="Monochrome Atelier — single-hue indigo monochromatic visual system hero"
    >
      {/* Background monochrome gradient rings (procedural, no images) */}
      <div className="absolute inset-0 z-0" aria-hidden="true">
        <div className="absolute top-[-20%] left-[-20%] w-[600px] h-[600px] md:w-[900px] md:h-[900px] bg-[#3b82f6]/12 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute bottom-[-15%] right-[-15%] w-[500px] h-[500px] md:w-[700px] md:h-[700px] bg-[#1e3a8a]/25 rounded-full blur-[120px] pointer-events-none" />
        <div
          className="absolute top-[8%] right-[8%] w-[280px] h-[280px] md:w-[420px] md:h-[420px] opacity-20 rounded-full blur-[64px] pointer-events-none"
          style={{
            background: 'conic-gradient(from 0deg, #3b82f6 0%, #bfdbfe 25%, #3b82f6 50%, #bfdbfe 75%, #3b82f6 100%)',
          }}
        />
      </div>

      {/* Kinetic 3D card — pure CSS perspective + rotateX/Y */}
      <div
        ref={cardWrapRef}
        className="relative z-10 mx-auto w-full max-w-3xl"
        style={{
          transformStyle: 'preserve-3d',
          transform: 'perspective(1200px) rotateX(0deg) rotateY(0deg)',
        }}
      >
        <div
          className="relative w-full rounded-2xl bg-[#1e293b]/65 border border-[#93c5fd]/25 p-7 md:p-11 backdrop-blur-md shadow-2xl shadow-black/50 overflow-hidden"
          style={{
            transform: `translateZ(${presetIdx === 1 ? 80 : 50}px) rotateX(${presetIdx === 2 ? 0 : 1.5}deg)`,
            transformStyle: 'preserve-3d',
            transition: reduced ? 'none' : 'transform 0.25s ease-out',
          }}
        >
          {/* Iridescent fresnel accent strip — conic gradient */}
          <div
            className="absolute top-0 left-0 right-0 h-1 opacity-90"
            style={{
              background: 'conic-gradient(from 90deg at 50% 50%, #3b82f6, #bfdbfe, #60a5fa, #3b82f6)',
              maskImage: 'radial-gradient(circle at center, #fff 45%, transparent 85%)',
            }}
            aria-hidden="true"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <span className="inline-block rounded px-3 py-1 text-[11px] font-bold tracking-widest uppercase text-[#bfdbfe] bg-[#3b82f6]/15 border border-[#93c5fd]/30">
              Monochrome system · Indigo
            </span>
            <span className="font-mono text-[11px] tracking-widest uppercase text-[#93c5fd]">
              {ELEVATIONS[presetIdx]}
            </span>
          </div>

          <h1
            className="text-[#eff6ff] italic tracking-tighter leading-none mb-5"
            style={{ fontSize: 'clamp(2rem, 5vw + 0.5rem, 3.5rem)', lineHeight: '1.02', letterSpacing: '-0.025em' }}
          >
            One <span className="text-[#60a5fa] not-italic font-bold">hue</span>, infinite depth
          </h1>
          <p className="text-base md:text-lg text-[#dbeafe] leading-relaxed max-w-xl mb-7">
            A single-hue indigo visual system built entirely in CSS: kinetic 3D card tilt driven by a spring-lerped
            cursor, conic-gradient iridescent fresnel accent, backdrop-blur depth, and variable clamp typography.
            Zero images, zero JavaScript animation libraries — just layered monochrome.
          </p>

          {showTokens && (
            <div className="mb-7 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {INDIGO_TOKENS.map((tok) => (
                <div
                  key={tok.name}
                  className="rounded-lg p-3 border border-white/15 font-mono text-[10px] tracking-wider uppercase"
                  style={{
                    backgroundColor: tok.hex,
                    color: tok.lightText ? '#EFF6FF' : '#0F172A',
                  }}
                >
                  <div className="font-bold">{tok.name}</div>
                  <div className="opacity-80 mt-0.5">{tok.hex}</div>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setPresetIdx((i) => (i + 1) % ELEVATIONS.length)}
              className="rounded-full px-7 py-3 text-xs md:text-sm font-bold uppercase tracking-widest text-[#0f172a] bg-[#60a5fa] hover:bg-[#93c5fd] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#bfdbfe] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0f172a]"
            >
              Explore the system
            </button>
            <button
              type="button"
              onClick={() => setShowTokens((v) => !v)}
              aria-pressed={showTokens}
              className="rounded-full px-7 py-3 text-xs md:text-sm font-bold uppercase tracking-widest text-[#bfdbfe] bg-[#3b82f6]/10 border border-[#93c5fd]/40 hover:bg-[#3b82f6]/25 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93c5fd]"
            >
              {showTokens ? 'Hide tokens' : 'Design tokens'}
            </button>
          </div>
        </div>
      </div>

      {/* Decorative indigo shard */}
      <div className="absolute bottom-0 left-0 w-72 h-72 bg-[#1e3a8a] opacity-40 -translate-y-10 -translate-x-10 rounded-[55%_45%_40%_60%/50%_50%_45%_55%] blur-3xl pointer-events-none" aria-hidden="true" />
    </section>
  );
}

export default COMP_017_MonochromeAtelier;
