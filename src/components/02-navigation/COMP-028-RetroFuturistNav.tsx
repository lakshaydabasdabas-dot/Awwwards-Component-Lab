import React, {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';

/**
 * COMP-028 RetroFuturistNav — Kinetic Menu Architect
 *
 * Retro-futurist navigation built on SVG `<feTurbulence>` /
 * `<feDisplacementMap>` glitch filtering, CRT scanlines, perspective horizon
 * vector wireframe, and chromatic ghost split. Obsidian Indigo / Mercury / Cyan.
 */

interface COMP_028_RetroFuturistNavProps {
  className?: string;
  navLinks?: Array<{ label: string; href: string }>;
  onLinkClick?: (href: string) => void;
  reducedMotion?: boolean;
}

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_LINKS: NonNullable<COMP_028_RetroFuturistNavProps['navLinks']> = [
  { label: 'TERMINAL 01', href: '/terminal-01' },
  { label: 'TERMINAL 02', href: '/terminal-02' },
  { label: 'TERMINAL 03', href: '/terminal-03' },
  { label: 'TERMINAL 04', href: '/terminal-04' },
];

// <----INSERT YOUR NAV LINKS----->
const TERMINAL_LOGS = [
  { status: 'SIGNAL LOCK 99.4%', detail: 'CORE TELEMETRY STREAM // VECTOR GRID ACTIVE' },
  { status: 'PHOSPHOR SYNC 60HZ', detail: 'CHROMATIC DISPLACEMENT BUFFER // CALIBRATED' },
  { status: 'UPLINK CHANNEL 03', detail: 'ENCRYPTED ARCHIVE BUS // LOW LATENCY' },
  { status: 'AUX DIAGNOSTICS', detail: 'CRT SCANBEAM SWEEP // NOMINAL OUTPUT' },
];

export function COMP_028_RetroFuturistNav(
  props: COMP_028_RetroFuturistNavProps = {},
): React.ReactElement {
  const {
    className = '',
    navLinks = DEFAULT_LINKS,
    onLinkClick,
    reducedMotion: propReducedMotion,
  } = props;

  const uid = useId().replace(/:/g, '');
  const glitchFilterId = `retro-glitch-${uid}`;
  const scanPatternId = `retro-scan-${uid}`;

  const [osReducedMotion, setOsReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const reducedMotion = propReducedMotion ?? osReducedMotion;

  const [activeIdx, setActiveIdx] = useState(0);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [glitchPulse, setGlitchPulse] = useState(false);

  const containerRef = useRef<HTMLElement>(null);
  const dispRef = useRef<SVGFEDisplacementMapElement>(null);
  const turbRef = useRef<SVGFETurbulenceElement>(null);
  const beamRef = useRef<SVGRectElement>(null);
  const rafRef = useRef<number>(0);
  const manualGlitchRef = useRef(0);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setOsReducedMotion(e.matches);
    setOsReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const triggerGlitch = useCallback(() => {
    if (reducedMotion) return;
    manualGlitchRef.current = 18;
    setGlitchPulse(true);
  }, [reducedMotion]);

  // 60fps SVG filter displacement + CRT scanbeam sweep without React re-render churn.
  useEffect(() => {
    if (reducedMotion) return undefined;

    let disposed = false;
    let nextAuto = performance.now() + 2200;

    const animate = (now: number) => {
      if (disposed) return;

      if (now >= nextAuto) {
        manualGlitchRef.current = Math.max(manualGlitchRef.current, 12);
        nextAuto = now + 2600 + Math.random() * 2400;
      }

      if (manualGlitchRef.current > 0.2) {
        manualGlitchRef.current *= 0.86;
        if (dispRef.current) {
          dispRef.current.setAttribute('scale', manualGlitchRef.current.toFixed(2));
        }
        if (turbRef.current) {
          const f = 0.02 + Math.random() * 0.04;
          turbRef.current.setAttribute('baseFrequency', `${f.toFixed(4)} 0.14`);
        }
      } else {
        if (dispRef.current) dispRef.current.setAttribute('scale', '0');
        setGlitchPulse((prev) => (prev ? false : prev));
      }

      if (beamRef.current) {
        const yPct = ((now * 0.018) % 110) - 5;
        beamRef.current.setAttribute('y', `${yPct.toFixed(2)}%`);
      }

      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
    };
  }, [reducedMotion]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveIdx((i) => (i + 1) % navLinks.length);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveIdx((i) => (i - 1 + navLinks.length) % navLinks.length);
      } else if (e.key.toLowerCase() === 'g') {
        triggerGlitch();
      }
    },
    [navLinks.length, triggerGlitch],
  );

  const activeLink = navLinks[activeIdx] ?? navLinks[0];
  const activeLog = TERMINAL_LOGS[activeIdx % TERMINAL_LOGS.length];

  const handleStageCursorMove = (e: React.PointerEvent<HTMLElement>) => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    el.style.backgroundImage = `radial-gradient(540px circle at ${(nx * 100).toFixed(1)}% ${(ny * 100).toFixed(1)}%, rgba(217, 255, 63, 0.16), rgba(0, 212, 255, 0.08) 45%, transparent 75%)`;
    const rx = ((0.5 - ny) * 8).toFixed(2);
    const ry = ((nx - 0.5) * 10).toFixed(2);
    const tx = ((nx - 0.5) * 20).toFixed(1);
    const ty = ((ny - 0.5) * 16).toFixed(1);
    el.querySelectorAll<HTMLElement>(':scope > div, :scope > header, :scope > ul').forEach((child) => {
      if (getComputedStyle(child).position === 'fixed') return;
      child.style.transform = `perspective(1200px) rotateX(${rx}deg) rotateY(${ry}deg) translate3d(${tx}px, ${ty}px, 0)`;
      child.style.transition = 'transform 120ms ease-out';
    });
  };
  const handleStageCursorLeave = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.backgroundImage = '';
    el.querySelectorAll<HTMLElement>(':scope > div, :scope > header, :scope > ul').forEach((child) => {
      child.style.transform = '';
      child.style.transition = 'transform 360ms ease-out';
    });
  };
  return (
    <nav
      onPointerMove={handleStageCursorMove}
      onPointerLeave={handleStageCursorLeave}
      ref={containerRef}
      onKeyDown={handleKeyDown}
      className={[
        'relative min-h-screen w-full overflow-hidden bg-[#06070A] text-[#F5F3EE]',
        'font-mono selection:bg-[#22D3EE] selection:text-[#06070A] flex flex-col justify-between',
        className,
      ].filter(Boolean).join(' ')}
      aria-label="Main navigation"
    >
      {/* Retro-futurist SVG CRT perspective grid, scanlines & glitch filter at z-0 */}
      <svg
        className="absolute inset-0 w-full h-full z-0 pointer-events-none"
        viewBox="0 0 1200 800"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <filter id={glitchFilterId} x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence
              ref={turbRef}
              type="fractalNoise"
              baseFrequency="0.02 0.12"
              numOctaves={2}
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

          <pattern id={scanPatternId} width="4" height="4" patternUnits="userSpaceOnUse">
            <rect width="4" height="1.5" fill="#22D3EE" fillOpacity="0.08" />
          </pattern>

          <radialGradient id={`crtGlow-${uid}`} cx="50%" cy="48%" r="60%">
            <stop offset="0%" stopColor="#6366F1" stopOpacity="0.24" />
            <stop offset="55%" stopColor="#22D3EE" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#06070A" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="1200" height="800" fill={`url(#crtGlow-${uid})`} />

        {/* Perspective Horizon Grid */}
        <g stroke="#22D3EE" strokeOpacity="0.18" strokeWidth="1">
          <line x1="0" y1="470" x2="1200" y2="470" strokeOpacity="0.35" />
          <line x1="0" y1="500" x2="1200" y2="500" />
          <line x1="0" y1="540" x2="1200" y2="540" />
          <line x1="0" y1="595" x2="1200" y2="595" />
          <line x1="0" y1="670" x2="1200" y2="670" />
          <line x1="0" y1="765" x2="1200" y2="765" />

          <line x1="600" y1="470" x2="600" y2="800" />
          <line x1="600" y1="470" x2="360" y2="800" />
          <line x1="600" y1="470" x2="840" y2="800" />
          <line x1="600" y1="470" x2="120" y2="800" />
          <line x1="600" y1="470" x2="1080" y2="800" />
          <line x1="600" y1="470" x2="-180" y2="800" />
          <line x1="600" y1="470" x2="1380" y2="800" />
        </g>

        {/* Vector Horizon Sun / Reticle */}
        <circle cx="600" cy="470" r="145" fill="none" stroke="#6366F1" strokeOpacity="0.3" strokeWidth="1.5" />
        <circle cx="600" cy="470" r="105" fill="none" stroke="#22D3EE" strokeOpacity="0.22" strokeWidth="1" strokeDasharray="6 6" />

        {/* Scanlines + animated sweep beam */}
        <rect width="1200" height="800" fill={`url(#${scanPatternId})`} />
        <rect
          ref={beamRef}
          x="0"
          y="-5%"
          width="1200"
          height="24"
          fill="#22D3EE"
          fillOpacity={reducedMotion ? 0 : 0.08}
        />
      </svg>

      {/* Foreground Retro-Futurist HUD */}
      <div className="relative z-10 flex flex-col justify-between min-h-screen w-full px-6 py-8 md:px-14 md:py-12">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#22D3EE]/25 pb-5">
          <div>
            <h1 className="text-[clamp(1.25rem,2.6vw,2.1rem)] font-bold tracking-tight text-[#F5F3EE]">
              <span className="text-[#22D3EE]">RETRO.</span>TERM
            </h1>
            <p className="mt-1 text-[11px] text-[#A5B4FC] tracking-[0.25em] uppercase">
              RETRO-FUTURIST INTERFACE // CRT-028
            </p>
          </div>

          <button
            type="button"
            onClick={triggerGlitch}
            className="px-4 py-2 border border-[#22D3EE]/60 text-xs tracking-[0.2em] uppercase text-[#67E8F9] hover:bg-[#22D3EE] hover:text-[#06070A] transition-colors cursor-pointer"
          >
            Trigger Glitch
          </button>
        </header>

        <div
          className="my-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-8"
          style={{ filter: glitchPulse && !reducedMotion ? `url(#${glitchFilterId})` : 'none' }}
        >
          <ul
            role="menubar"
            className="lg:col-span-7 flex flex-col items-start gap-4"
            aria-label="Navigation menu"
          >
            {navLinks.map((link, index) => {
              const isActive = activeIdx === index;
              const isHover = hoverIdx === index;
              return (
                <li key={link.href} role="none">
                  <a
                    href={link.href}
                    role="menuitem"
                    aria-current={isActive ? 'page' : undefined}
                    onMouseEnter={() => {
                      setHoverIdx(index);
                      if (!reducedMotion) {
                        manualGlitchRef.current = Math.max(manualGlitchRef.current, 9);
                        setGlitchPulse(true);
                      }
                    }}
                    onMouseLeave={() => setHoverIdx(null)}
                    onFocus={() => setActiveIdx(index)}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveIdx(index);
                      triggerGlitch();
                      onLinkClick?.(link.href);
                    }}
                    className="group relative inline-flex items-center gap-4 px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] cursor-pointer"
                  >
                    <span className="text-xs tracking-[0.22em] text-[#A5B4FC]">
                      {`[${isActive ? '*' : ' '}]`}
                    </span>
                    <span className="relative text-[clamp(1.4rem,3.6vw,2.7rem)] font-bold tracking-[0.12em]">
                      {/* Chromatic ghost echo */}
                      {(isActive || isHover) && !reducedMotion && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 text-[#818CF8]/75 translate-x-[2px] -translate-y-[1px] select-none pointer-events-none"
                        >
                          {link.label}
                        </span>
                      )}
                      <span
                        className="relative transition-colors duration-200"
                        style={{ color: isActive || isHover ? '#FFFFFF' : '#67E8F9' }}
                      >
                        {link.label}
                      </span>
                    </span>
                    <span
                      className="h-[2px] w-10 bg-[#22D3EE] transition-transform duration-300 origin-left"
                      style={{ transform: isActive || isHover ? 'scaleX(1)' : 'scaleX(0)' }}
                      aria-hidden="true"
                    />
                  </a>
                </li>
              );
            })}
          </ul>

          {/* Terminal Telemetry HUD Panel */}
          <aside className="lg:col-span-5 border border-[#22D3EE]/40 bg-[#0A0D18]/85 backdrop-blur-sm p-6 md:p-7">
            <div className="flex items-center justify-between text-[11px] tracking-[0.22em] text-[#A5B4FC] border-b border-[#22D3EE]/25 pb-3">
              <span>{activeLog.status}</span>
              <span>PORT {activeLink.href}</span>
            </div>
            <h2 className="mt-4 text-2xl font-bold tracking-widest text-[#22D3EE]">
              {activeLink.label}
            </h2>
            <p className="mt-3 text-xs leading-relaxed tracking-[0.16em] text-[#E2E8F0]">
              {activeLog.detail}
            </p>
            <div className="mt-5 pt-4 border-t border-[#22D3EE]/25 flex items-center justify-between text-[11px] tracking-[0.18em] text-[#67E8F9]">
              <span>PRESS [G] TO GLITCH</span>
              <span>ARROWS TO SWITCH</span>
            </div>
          </aside>
        </div>

        <footer className="border-t border-[#22D3EE]/25 pt-4 flex flex-wrap items-center justify-between gap-4 text-[11px] tracking-[0.2em] uppercase text-[#A5B4FC]">
          <span>SVG FETURBULENCE CRT PHOSPHOR</span>
          <span>prefers-reduced-motion: {reducedMotion ? 'on' : 'off'}</span>
        </footer>
      </div>
    </nav>
  );
}

export default COMP_028_RetroFuturistNav;
