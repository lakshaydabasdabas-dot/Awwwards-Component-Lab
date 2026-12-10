import * as React from 'react';

interface COMP138Props {
  className?: string;
  height?: string;
}

interface TypoWord {
  t: string;
  align: 'left' | 'center' | 'right';
  vermilion?: boolean;
  size: string;
  tracking: string;
  delay: number;
  tag: string;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const WORDS: TypoWord[] = [
  {
    t: 'MAISON',
    align: 'left',
    size: 'clamp(2.75rem, 6.2vw, 5.5rem)',
    tracking: '-0.04em',
    delay: 0,
    tag: '01 · OPTICAL',
  },
  {
    t: 'METRICS',
    align: 'right',
    vermilion: true,
    size: 'clamp(2.2rem, 5vw, 4.4rem)',
    tracking: '-0.035em',
    delay: 0.25,
    tag: '02 · PROPORTION',
  },
  {
    t: 'EDITORIAL',
    align: 'center',
    size: 'clamp(2.4rem, 5.6vw, 4.9rem)',
    tracking: '-0.03em',
    delay: 0.5,
    tag: '03 · CADENCE',
  },
  {
    t: 'HIGH CONTRAST',
    align: 'left',
    vermilion: true,
    size: 'clamp(1.9rem, 4.2vw, 3.8rem)',
    tracking: '-0.025em',
    delay: 0.75,
    tag: '04 · VERMILION',
  },
];

/**
 * COMP-138 — High-Contrast Typography
 * World: Swiss Ivory / Vermilion (#F5F3EE / #FF3B00)
 * Technique: clamp() variable optical typography, visible SVG feTurbulence /
 * feDisplacementMap architectural waves, staggered non-colliding editorial rows,
 * magnetic pointer drift.
 * Mounts at frame 0. Zero required props. Mobile 390px safe.
 */
// <----INSERT YOUR FORM INPUTS----->
export function COMP_138_HighContrastTypography({
  className = '',
  height = '90vh',
}: COMP138Props = {}): React.JSX.Element {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const rowRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const pointer = React.useRef({ x: 0, y: 0 });
  const targetPointer = React.useRef({ x: 0, y: 0 });

  const [distortion, setDistortion] = React.useState<boolean>(true);
  const [activeWordIdx, setActiveWordIdx] = React.useState<number>(0);

  const [reducedMotion, setReducedMotion] = React.useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, []);

  React.useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let disposed = false;
    let rafId = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      targetPointer.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      targetPointer.current.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    };
    const onPointerLeave = () => {
      targetPointer.current.x = 0;
      targetPointer.current.y = 0;
    };
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);

    const start = performance.now();
    const tick = () => {
      if (disposed) return;
      const t = (performance.now() - start) * 0.001;

      pointer.current.x += (targetPointer.current.x - pointer.current.x) * 0.18;
      pointer.current.y += (targetPointer.current.y - pointer.current.y) * 0.18;

      rowRefs.current.forEach((el, i) => {
        if (!el) return;
        const w = WORDS[i] ?? WORDS[0];
        if (reducedMotion) {
          el.style.transform = 'none';
          return;
        }
        const dir = i % 2 === 0 ? 1 : -1;
        const driftX = Math.sin(t * 0.8 + w.delay * 3) * 10 * dir + pointer.current.x * 16 * dir;
        const driftY = Math.cos(t * 0.65 + w.delay * 2) * 5 + pointer.current.y * 8;
        el.style.transform = `translate3d(${driftX.toFixed(2)}px, ${driftY.toFixed(2)}px, 0)`;
      });

      if (!reducedMotion) {
        rafId = requestAnimationFrame(tick);
      }
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [reducedMotion]);

  const activeWord = WORDS[activeWordIdx] ?? WORDS[0];

  return (
    <section
      ref={containerRef}
      data-preview-ready="true"
      aria-label="High-contrast optical typography specimen"
      role="region"
      className={`relative w-full min-h-[680px] flex flex-col overflow-hidden bg-[#f5f3ee] text-[#111111] ${className}`}
      style={{ height }}
    >
      {/* Visible architectural SVG feTurbulence / feDisplacementMap contour lines */}
      <svg
        className="absolute inset-0 w-full h-full block z-0 pointer-events-none"
        viewBox="0 0 1200 760"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <filter id="comp138-turbulence" x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence
              type="turbulence"
              baseFrequency="0.012"
              numOctaves="2"
              seed="7"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale={distortion && !reducedMotion ? 18 : 0}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
        <g filter={distortion && !reducedMotion ? 'url(#comp138-turbulence)' : undefined}>
          <circle
            cx="940"
            cy="220"
            r="175"
            fill="none"
            stroke="#ff3b00"
            strokeOpacity="0.24"
            strokeWidth="2.5"
          />
          <circle
            cx="940"
            cy="220"
            r="125"
            fill="none"
            stroke="#111111"
            strokeOpacity="0.14"
            strokeWidth="1.5"
          />
          <line
            x1="80"
            y1="145"
            x2="1120"
            y2="145"
            stroke="#111111"
            strokeOpacity="0.12"
            strokeWidth="1.5"
          />
          <line
            x1="80"
            y1="570"
            x2="1120"
            y2="570"
            stroke="#ff3b00"
            strokeOpacity="0.22"
            strokeWidth="1.5"
          />
        </g>
      </svg>

      {/* Main balanced Swiss editorial stage */}
      <div className="relative z-10 flex-1 w-full mx-auto max-w-[1160px] flex flex-col justify-between px-6 py-8 sm:px-12 sm:py-10">
        {/* Top Swiss index bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#111111]/15 pb-4">
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono font-bold tracking-[0.22em] uppercase text-[#d93200]">
              09 · High-Contrast Typography
            </span>
            <span className="hidden sm:inline text-xs font-mono text-[#111111]/60">
              {activeWord.tag}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setDistortion((d) => !d)}
            aria-pressed={distortion}
            className="px-3.5 py-1.5 text-xs font-mono font-bold uppercase tracking-wider border border-[#111111]/25 bg-white/80 hover:border-[#d93200] hover:text-[#d93200] transition-colors cursor-pointer"
          >
            {distortion ? 'SVG Turbulence: On' : 'SVG Turbulence: Off'}
          </button>
        </div>

        {/* Staggered optical typography rows — cleanly spaced with zero overlap */}
        <div className="my-auto py-4 flex flex-col gap-3 sm:gap-5">
          {WORDS.map((w, idx) => {
            const isActive = idx === activeWordIdx;
            const justifyClass =
              w.align === 'right'
                ? 'justify-end text-right'
                : w.align === 'center'
                ? 'justify-center text-center'
                : 'justify-start text-left';

            return (
              <div
                key={w.t}
                ref={(el) => {
                  rowRefs.current[idx] = el;
                }}
                className={`flex items-baseline gap-4 ${justifyClass}`}
                style={{ willChange: 'transform' }}
              >
                <button
                  type="button"
                  onClick={() => setActiveWordIdx(idx)}
                  aria-pressed={isActive}
                  className="group inline-flex items-baseline gap-3 bg-transparent border-0 p-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d93200]"
                >
                  <span
                    className="text-[11px] font-mono font-bold tracking-widest uppercase transition-colors"
                    style={{ color: isActive ? '#d93200' : 'rgba(17,17,17,0.55)' }}
                  >
                    {w.tag}
                  </span>
                  <span
                    className="font-serif font-black uppercase leading-[0.94] transition-transform duration-300 group-hover:translate-x-1"
                    style={{
                      fontSize: w.size,
                      letterSpacing: w.tracking,
                      color: w.vermilion ? '#e03500' : '#111111',
                      filter:
                        distortion && isActive && !reducedMotion
                          ? 'url(#comp138-turbulence)'
                          : 'none',
                    }}
                  >
                    {w.t}
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Bottom caption & optical specimen readout */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-t border-[#111111]/15 pt-4">
          <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#111111]/70">
            Active Focus: <strong className="text-[#d93200]">{activeWord.t}</strong> ·{' '}
            <span>{activeWord.size}</span>
          </div>
          <p className="m-0 text-xs sm:text-sm leading-relaxed max-w-[46ch] text-[#111111]/75 sm:text-right">
            Variable optical typography driven by <code className="font-mono">clamp()</code>,
            kinetic staggered rows, and SVG <code className="font-mono">feDisplacementMap</code>{' '}
            contours.
          </p>
        </div>
      </div>
    </section>
  );
}

export default COMP_138_HighContrastTypography;
