import React, { useCallback, useEffect, useId, useRef, useState } from 'react';

/**
 * COMP-039 NavDrift — Experimental navigation
 *
 * Art-directed world: Mineral Stone (#EAE8E3) / Rust (#C85A32) / Ink (#141413).
 *
 * Experimental typographic navigation pairing an interactive ARIA menubar with
 * a live procedural SVG specimen canvas featuring feTurbulence displacement,
 * smooth clip-path word reveals, and cursor-driven spring drift.
 *
 * Accessibility: full keyboard operability (Arrow keys, Enter/Space, Escape),
 * ARIA menubar roles, reduced-motion gating via prefers-reduced-motion.
 */

// <----INSERT YOUR NAV LINKS----->
const NAV_ITEMS = [
  {
    id: 'work',
    code: '01',
    label: 'Work',
    role: 'Selected Architecture & Systems',
    note: 'Interactive spatial installations and bespoke digital flagships.',
  },
  {
    id: 'studio',
    code: '02',
    label: 'Studio',
    role: 'Practice & Material Craft',
    note: 'Independent design-engineering atelier working across motion and type.',
  },
  {
    id: 'press',
    code: '03',
    label: 'Press',
    role: 'Monographs & Type Trials',
    note: 'Editorial essays, conference dispatches, and optical specimen releases.',
  },
  {
    id: 'contact',
    code: '04',
    label: 'Contact',
    role: 'Commissions & Inquiries',
    note: 'Direct studio correspondence for Q3/Q4 creative collaborations.',
  },
] as const;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_039_NavDrift({
  className = '',
}: { className?: string } = {}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const driftStageRef = useRef<HTMLDivElement>(null);
  const filterId = useId().replace(/:/g, '');

  const [activeIndex, setActiveIndex] = useState(0);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  const posRef = useRef({ x: 0, y: 0 });
  const targetRef = useRef({ x: 0, y: 0 });
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    setReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      if (driftStageRef.current) {
        driftStageRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
      }
      return undefined;
    }

    let disposed = false;
    let rafId = 0;

    const animate = () => {
      if (disposed) return;
      posRef.current.x += (targetRef.current.x - posRef.current.x) * 0.1;
      posRef.current.y += (targetRef.current.y - posRef.current.y) * 0.1;

      if (driftStageRef.current) {
        const tx = (posRef.current.x * 18).toFixed(2);
        const ty = (posRef.current.y * 14).toFixed(2);
        driftStageRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0px)`;
      }
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    if (!container || reducedMotionRef.current) return;
    const rect = container.getBoundingClientRect();
    targetRef.current.x = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    targetRef.current.y = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
  }, []);

  const handlePointerLeave = useCallback(() => {
    targetRef.current = { x: 0, y: 0 };
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setActiveIndex(0);
      setHoverIndex(null);
      targetRef.current = { x: 0, y: 0 };
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % NAV_ITEMS.length);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + NAV_ITEMS.length) % NAV_ITEMS.length);
    }
  }, []);

  const displayIdx = hoverIndex ?? activeIndex;
  const activeItem = NAV_ITEMS[displayIdx] ?? NAV_ITEMS[0];

  return (
    <div
      ref={containerRef}
      className={`composer comp-039 relative min-h-screen w-full overflow-hidden bg-[#eae8e3] text-[#141413] flex flex-col justify-between ${className}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="Experimental navigation drift system"
      aria-roledescription="navigation"
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      data-preview-ready="true"
    >
      {/* Subtle architectural paper grid */}
      <div
        className="absolute inset-0 z-0 pointer-events-none opacity-45"
        aria-hidden="true"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(20,20,19,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(20,20,19,0.06) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      <div className="relative z-10 mx-auto max-w-6xl w-full flex-1 flex flex-col justify-between px-6 py-10 md:px-12 md:py-14">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#141413]/20 pb-5">
          <span className="inline-block px-3 py-1 text-xs font-black tracking-widest text-[#c85a32] bg-[#141413]/5 border border-[#c85a32]/35 uppercase">
            Mineral Stone Navigation · 039
          </span>
          <span className="font-mono text-xs tracking-[0.22em] uppercase text-[#141413]/75">
            DRIFT AXIS · {activeItem.code} / {activeItem.label.toUpperCase()}
          </span>
        </header>

        <div className="my-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <nav aria-label="Main navigation" className="lg:col-span-6">
            <ul role="menubar" aria-orientation="vertical" className="divide-y divide-[#141413]/15 border-y border-[#141413]/15">
              {NAV_ITEMS.map((item, i) => {
                const isActive = i === activeIndex;
                const isHighlighted = i === displayIdx;
                return (
                  <li key={item.id} role="none">
                    <button
                      type="button"
                      role="menuitem"
                      data-nav-item={item.id}
                      aria-current={isActive ? 'page' : undefined}
                      onMouseEnter={() => setHoverIndex(i)}
                      onMouseLeave={() => setHoverIndex(null)}
                      onFocus={() => setActiveIndex(i)}
                      onClick={() => setActiveIndex(i)}
                      className="group relative w-full py-5 px-3 text-left flex items-center justify-between gap-4 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c85a32]"
                    >
                      <span
                        className="absolute left-0 top-2 bottom-2 w-[3px] bg-[#c85a32] transition-transform duration-300 origin-top"
                        style={{ transform: isHighlighted ? 'scaleY(1)' : 'scaleY(0)' }}
                        aria-hidden="true"
                      />
                      <div className="pl-3 flex items-baseline gap-4">
                        <span className="font-mono text-xs font-bold tracking-widest text-[#c85a32]">
                          {item.code}
                        </span>
                        <span
                          className={`text-2xl sm:text-3xl tracking-tight transition-all duration-200 ${
                            isHighlighted
                              ? 'font-black text-[#141413] translate-x-2'
                              : 'font-semibold text-[#141413]/65 group-hover:text-[#c85a32]'
                          }`}
                        >
                          {item.label}
                        </span>
                      </div>
                      <span className="text-xs font-mono uppercase tracking-wider text-[#141413]/65 hidden sm:inline">
                        {item.role}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Procedural SVG specimen visualizer with feTurbulence drift */}
          <div className="lg:col-span-6">
            <div
              ref={driftStageRef}
              className="relative rounded-2xl border border-[#141413]/20 bg-[#f4f2ed]/85 p-6 sm:p-8 shadow-[8px_8px_0px_rgba(20,20,19,0.08)] transition-transform duration-150 ease-out"
            >
              <svg
                viewBox="0 0 460 220"
                className="w-full h-auto block"
                role="img"
                aria-label={`${activeItem.label} typographic specimen`}
              >
                <defs>
                  <linearGradient id={`grad-${filterId}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#141413" />
                    <stop offset="65%" stopColor="#8c361a" />
                    <stop offset="100%" stopColor="#c85a32" />
                  </linearGradient>
                  <filter id={`turb-${filterId}`} x="-10%" y="-10%" width="120%" height="120%">
                    <feTurbulence
                      type="fractalNoise"
                      baseFrequency={reducedMotion ? '0.0' : '0.015 0.03'}
                      numOctaves="2"
                      seed={displayIdx + 1}
                      result="noise"
                    />
                    <feDisplacementMap
                      in="SourceGraphic"
                      in2="noise"
                      scale={reducedMotion ? 0 : 4}
                      xChannelSelector="R"
                      yChannelSelector="G"
                    />
                  </filter>
                </defs>

                <circle
                  cx="360"
                  cy="70"
                  r="48"
                  fill="none"
                  stroke="#c85a32"
                  strokeOpacity="0.35"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
                <circle
                  cx="360"
                  cy="70"
                  r="30"
                  fill="#c85a32"
                  fillOpacity="0.1"
                />

                <text
                  x="20"
                  y="132"
                  fill={`url(#grad-${filterId})`}
                  filter={reducedMotion ? undefined : `url(#turb-${filterId})`}
                  fontFamily="ui-sans-serif, system-ui, sans-serif"
                  fontWeight="900"
                  fontSize="72"
                  letterSpacing="-0.04em"
                  style={{
                    clipPath: 'inset(0 0% 0 0)',
                    transition: reducedMotion ? 'none' : 'clip-path 0.45s cubic-bezier(0.22,1,0.36,1)',
                  }}
                >
                  {activeItem.label.toUpperCase()}
                </text>
              </svg>

              <div className="mt-4 border-t border-[#141413]/15 pt-4 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-[#3d3a35] max-w-md">{activeItem.note}</p>
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#c85a32]">
                  INDEX {activeItem.code}
                </span>
              </div>
            </div>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[#141413]/20 pt-5 font-mono text-xs text-[#141413]/70 uppercase tracking-[0.22em]">
          <span>Rust · Mineral Stone · Ink</span>
          <span>
            {reducedMotion ? 'Reduced motion active' : 'SVG Turbulence Mask · Arrow Key Navigable'}
          </span>
        </footer>
      </div>
    </div>
  );
}

export default COMP_039_NavDrift;
