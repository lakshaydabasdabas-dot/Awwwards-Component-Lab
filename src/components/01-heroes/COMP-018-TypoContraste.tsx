import * as React from 'react';

/**
 * COMP-018 TypoContraste — High-contrast typography hero.
 * Palette: black / white / Vermilion #FF3B00.
 * SVG <feTurbulence> displacement distortion on a scoped procedural filter,
 * variable clamp editorial type, interactive specimen mode, high-contrast accessibility,
 * full keyboard ARIA, prefers-reduced-motion support.
 */

export interface COMP_018_TypoContrasteProps {
  className?: string;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_018_TypoContraste({ className = '' }: COMP_018_TypoContrasteProps = {}) {
  const uid = React.useId().replace(/:/g, '');
  const filterId = `typo-turb-${uid}`;
  const noiseId = `typo-noise-${uid}`;
  const gradId = `typo-grad-${uid}`;

  const [distort, setDistort] = React.useState(false);
  const [specimenMode, setSpecimenMode] = React.useState(false);
  const [reduced, setReduced] = React.useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  const turbRef = React.useRef<SVGFETurbulenceElement>(null);
  const dispRef = React.useRef<SVGFEDisplacementMapElement>(null);
  const rafRef = React.useRef<number>(0);
  const distortRef = React.useRef(distort);
  const pointerRef = React.useRef({ x: 0, y: 0, active: false });
  distortRef.current = distort;

  React.useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    setReduced(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  // Bounded sinusoidal turbulence drift + smooth displacement scale ramp
  React.useEffect(() => {
    if (reduced) {
      dispRef.current?.setAttribute('scale', '0');
      return;
    }
    let disposed = false;
    let currentScale = 0;

    const loop = (now: number) => {
      if (disposed) return;
      const t = now * 0.0018;
      const p = pointerRef.current;
      const targetScale = distortRef.current ? 18 : p.active ? 5 + Math.abs(p.x) * 7 : 0;
      currentScale += (targetScale - currentScale) * 0.16;

      if (turbRef.current) {
        const bx = 0.016 + Math.sin(t) * 0.005 + p.x * 0.004;
        const by = 0.012 + Math.cos(t * 0.8) * 0.004 + p.y * 0.004;
        turbRef.current.setAttribute('baseFrequency', `${bx.toFixed(4)} ${by.toFixed(4)}`);
      }
      if (dispRef.current) {
        dispRef.current.setAttribute('scale', currentScale.toFixed(2));
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
    };
  }, [reduced]);

  return (
    <section
      onPointerMove={(e) => {
        if (reduced) return;
        const r = e.currentTarget.getBoundingClientRect();
        if (r.width && r.height) {
          pointerRef.current = { x: ((e.clientX - r.left) / r.width - 0.5) * 2, y: ((e.clientY - r.top) / r.height - 0.5) * 2, active: true };
        }
      }}
      onPointerLeave={() => { pointerRef.current = { x: 0, y: 0, active: false }; }}
      className={`relative w-full min-h-screen flex flex-col justify-center bg-black text-white overflow-hidden selection:bg-[#FF3B00] selection:text-black ${className}`}
      role="region"
      aria-label="Typo Contraste — high-contrast typography hero with SVG turbulence distortion"
    >
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <filter id={filterId} x="-25%" y="-25%" width="150%" height="150%">
            <feTurbulence
              ref={turbRef}
              type="turbulence"
              baseFrequency="0.016 0.012"
              numOctaves={3}
              result="noise"
            />
            <feDisplacementMap
              ref={dispRef}
              in="SourceGraphic"
              in2="noise"
              scale={0}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Background: high-contrast black with subtle SVG pattern */}
      <div className="absolute inset-0 z-0" aria-hidden="true">
        <svg className="w-full h-full block" preserveAspectRatio="none">
          <defs>
            <pattern id={noiseId} width="100" height="100" patternUnits="userSpaceOnUse">
              <rect width="100" height="100" fill={`url(#${gradId})`} opacity="0.04" />
            </pattern>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="100%">
              <stop offset="0%" stopColor="white" stopOpacity="0.08" />
              <stop offset="100%" stopColor="white" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${noiseId})`} />
        </svg>
      </div>

      {/* Vermilion accent block top-right */}
      <div
        className="absolute top-0 right-0 w-48 h-48 md:w-72 md:h-72 bg-[#FF3B00] opacity-90 -translate-y-8 translate-x-6 md:-translate-y-12 md:translate-x-8 rounded-[60%_40%_30%_50%/50%_60%_40%_50%] blur-2xl pointer-events-none"
        aria-hidden="true"
      />

      <div className="sr-only" aria-live="polite">
        Typo Contraste — high-contrast typography hero. Black background, white variable clamp type, SVG feTurbulence distortion on hover.
      </div>

      {/* Editorial copy — high-contrast black/white with vermilion accents */}
      <div className="relative z-10 mx-auto w-full max-w-5xl px-6 py-16 md:px-12">
        <p className="inline-block rounded px-3 py-1 text-[10px] font-bold tracking-widest uppercase text-[#FF3B00] bg-white mb-7">
          Editorial voice
        </p>
        <h1
          tabIndex={0}
          className="text-white italic tracking-tighter leading-none mb-7 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00]"
          style={{
            fontSize: 'clamp(2.5rem, 7vw + 0.5rem, 5.25rem)',
            lineHeight: '0.92',
            letterSpacing: '-0.04em',
            filter: !reduced ? `url(#${filterId})` : 'none',
          }}
          onMouseEnter={() => setDistort(true)}
          onMouseLeave={() => setDistort(false)}
          onFocus={() => setDistort(true)}
          onBlur={() => setDistort(false)}
        >
          Contrast <span className="text-[#FF3B00] not-italic font-black">is the</span> message
        </h1>

        {specimenMode ? (
          <div className="mb-8 border border-white/25 bg-white/5 p-5 max-w-2xl font-mono text-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-2.5 text-[#FF3B00] font-bold tracking-widest uppercase">
              <span>SPECIMEN // CLAMP(2.5REM, 7VW, 5.25REM)</span>
              <span>CONTRAST 21:1 (#FFF / #000)</span>
            </div>
            <p className="tracking-widest uppercase text-white/90">
              ABCDEFGHIJKLMNOPQRSTUVWXYZ · 0123456789 · #FF3B00 VERMILION
            </p>
            <button
              type="button"
              onClick={() => setDistort((v) => !v)}
              aria-pressed={distort}
              className="px-3 py-1.5 border border-[#FF3B00] text-[#FF3B00] hover:bg-[#FF3B00] hover:text-black transition-colors uppercase tracking-wider cursor-pointer"
            >
              {distort ? 'Turbulence: Active' : 'Pulse Turbulence'}
            </button>
          </div>
        ) : (
          <p className="text-base md:text-xl text-[#e5e5e5] leading-relaxed max-w-lg md:max-w-xl mb-9">
            A high-contrast typography system in pure black, white, and vermilion. Variable clamp type scales
            fluidly across breakpoints without media queries. An SVG <code>feTurbulence</code> displacement filter
            distorts the headline on hover and focus — tactile, kinetic, unforgiving.
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setSpecimenMode(false);
              setDistort((d) => !d);
            }}
            className="inline-block rounded px-8 py-3.5 text-xs md:text-sm font-bold uppercase tracking-widest text-black bg-white hover:bg-[#FF3B00] transition-colors duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00] focus-visible:ring-offset-2 focus-visible:ring-offset-black"
          >
            Read the manifesto
          </button>
          <button
            type="button"
            onClick={() => setSpecimenMode((s) => !s)}
            aria-pressed={specimenMode}
            className="inline-block rounded px-8 py-3.5 text-xs md:text-sm font-bold uppercase tracking-widest text-white bg-transparent border border-white/60 hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {specimenMode ? 'Close specimen' : 'Specimen sheet'}
          </button>
        </div>
      </div>

      {/* Vermilion bottom accent bar */}
      <div className="absolute bottom-0 left-0 right-0 h-[5px] md:h-[8px] bg-[#FF3B00] w-full" aria-hidden="true" />
    </section>
  );
}

export default COMP_018_TypoContraste;
