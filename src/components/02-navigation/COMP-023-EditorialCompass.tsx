import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

export interface COMP023EditorialCompassProps {
  className?: string;
  title?: string;
  subtitle?: string;
  links?: Array<{ label: string; href: string; dir: 'n' | 'e' | 's' | 'w' }>;
  bone?: string;
  burgundy?: string;
}

// <----INSERT YOUR NAV LINKS----->
const DIR_ANGLES: Record<'n' | 'e' | 's' | 'w', { deg: number; label: string }> = {
  n: { deg: 0, label: 'NORTH · 000°' },
  e: { deg: 90, label: 'EAST · 090°' },
  s: { deg: 180, label: 'SOUTH · 180°' },
  w: { deg: 270, label: 'WEST · 270°' },
};

// <----INSERT YOUR NAV LINKS----->
export function COMP023EditorialCompass({
  className = '',
  title = 'Editorial Compass',
  subtitle = 'Experimental editorial navigation with SVG feTurbulence distortion and cardinal bearing physics.',
  links = [
    { label: 'Features', href: '/features', dir: 'n' },
    { label: 'Process', href: '/process', dir: 'e' },
    { label: 'Archive', href: '/archive', dir: 's' },
    { label: 'Studio', href: '/studio', dir: 'w' },
  ],
  bone = '#F6F1E7',
  burgundy = '#8B2635',
}: COMP023EditorialCompassProps) {
  const filterId = useId().replace(/:/g, '');
  const compassRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const needleRef = useRef<SVGGElement>(null);
  const turbRef = useRef<SVGFETurbulenceElement>(null);
  const dispRef = useRef<SVGFEDisplacementMapElement>(null);
  const rafRef = useRef<number>(0);

  const isScrollMode = useInteractionMode() === 'scroll';
  const scrollProgress = useScrollProgress(compassRef, isScrollMode);
  const scrollRef = useRef(0);
  scrollRef.current = scrollProgress;
  const isScrollModeRef = useRef(isScrollMode);
  isScrollModeRef.current = isScrollMode;

  const [activeIdx, setActiveIdx] = useState(0);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [bearingDeg, setBearingDeg] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  const pointerActiveRef = useRef(false);
  const hoverIdxRef = useRef<number | null>(null);
  hoverIdxRef.current = hoverIdx;
  const targetAngleRef = useRef(0);
  const currentAngleRef = useRef(0);
  const targetTurbulenceRef = useRef(0);
  const currentTurbulenceRef = useRef(0);

  useEffect(() => {
    if (!isScrollMode) return;
    pointerActiveRef.current = false;
    const deg = Math.round(scrollProgress * 360) % 360;
    targetAngleRef.current = deg;
    setBearingDeg(deg);
    const nextIdx = Math.min(links.length - 1, Math.floor(scrollProgress * links.length));
    setActiveIdx(nextIdx);
    targetTurbulenceRef.current = Math.sin(scrollProgress * Math.PI) * 14;
  }, [isScrollMode, scrollProgress, links.length]);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    setReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const activeLink = links[activeIdx] ?? links[0];
    if (!pointerActiveRef.current && !isScrollMode && activeLink) {
      targetAngleRef.current = DIR_ANGLES[activeLink.dir]?.deg ?? 0;
    }
  }, [activeIdx, links, isScrollMode]);

  useEffect(() => {
    const container = stageRef.current || compassRef.current;
    if (!container) return;

    let disposed = false;

    const onMove = (e: MouseEvent) => {
      const r = container.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const rad = Math.atan2(e.clientX - cx, -(e.clientY - cy));
      const deg = (rad * 180) / Math.PI;
      pointerActiveRef.current = true;
      targetAngleRef.current = deg;
      targetTurbulenceRef.current = 12;
      setBearingDeg(((Math.round(deg) % 360) + 360) % 360);
    };

    const onLeave = () => {
      pointerActiveRef.current = false;
      targetTurbulenceRef.current = 0;
    };

    container.addEventListener('mousemove', onMove);
    container.addEventListener('mouseleave', onLeave);

    if (reducedMotion) {
      if (needleRef.current) {
        needleRef.current.setAttribute('transform', `rotate(${targetAngleRef.current} 110 110)`);
      }
      return () => {
        disposed = true;
        container.removeEventListener('mousemove', onMove);
        container.removeEventListener('mouseleave', onLeave);
      };
    }

    const tick = (now: number) => {
      if (disposed) return;

      // Shortest angular interpolation
      let delta = ((targetAngleRef.current - currentAngleRef.current + 540) % 360) - 180;
      currentAngleRef.current += delta * 0.12;
      if (needleRef.current) {
        needleRef.current.setAttribute('transform', `rotate(${currentAngleRef.current.toFixed(2)} 110 110)`);
      }

      currentTurbulenceRef.current += (targetTurbulenceRef.current - currentTurbulenceRef.current) * 0.12;
      if (dispRef.current) {
        const hoverBoost = hoverIdxRef.current !== null ? 14 : 0;
        dispRef.current.setAttribute('scale', (currentTurbulenceRef.current * 0.45 + hoverBoost).toFixed(2));
      }
      if (turbRef.current) {
        const freq = 0.018 + Math.sin(now * 0.0012) * 0.004;
        turbRef.current.setAttribute('baseFrequency', `${freq.toFixed(4)} ${(freq * 1.4).toFixed(4)}`);
      }

      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      container.removeEventListener('mousemove', onMove);
      container.removeEventListener('mouseleave', onLeave);
      cancelAnimationFrame(rafRef.current);
    };
  }, [reducedMotion]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const dirMap: Record<string, 'n' | 'e' | 's' | 'w'> = {
        ArrowUp: 'n',
        ArrowRight: 'e',
        ArrowDown: 's',
        ArrowLeft: 'w',
      };
      const targetDir = dirMap[e.key];
      if (targetDir) {
        e.preventDefault();
        const found = links.findIndex((l) => l.dir === targetDir);
        if (found !== -1) {
          pointerActiveRef.current = false;
          setActiveIdx(found);
          setBearingDeg(DIR_ANGLES[targetDir].deg);
        }
      }
    },
    [links],
  );

  const linkByDir = (d: 'n' | 'e' | 's' | 'w') => {
    const idx = links.findIndex((l) => l.dir === d);
    return idx >= 0 ? { link: links[idx], idx } : null;
  };

  const renderCard = (d: 'n' | 'e' | 's' | 'w') => {
    const entry = linkByDir(d);
    if (!entry) return null;
    const { link, idx } = entry;
    const isActive = activeIdx === idx;
    const isHover = hoverIdx === idx;

    return (
      <a
        key={link.href}
        href={link.href}
        role="menuitem"
        aria-current={isActive ? 'page' : undefined}
        className="group relative flex flex-col items-center justify-center p-4 md:p-5 border-[3px] transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 cursor-pointer select-none"
        style={{
          backgroundColor: isActive ? burgundy : bone,
          borderColor: burgundy,
          color: isActive ? bone : burgundy,
          boxShadow: isHover || isActive ? '8px 8px 0px rgba(139,38,53,0.35)' : '5px 5px 0px rgba(139,38,53,0.22)',
          filter: isHover && !reducedMotion ? `url(#${filterId})` : 'none',
          transform: isHover && !reducedMotion ? 'translate(-2px, -2px)' : 'none',
        }}
        onMouseEnter={() => {
          setHoverIdx(idx);
          targetTurbulenceRef.current = 18;
        }}
        onMouseLeave={() => {
          setHoverIdx(null);
          targetTurbulenceRef.current = 0;
        }}
        onFocus={() => {
          pointerActiveRef.current = false;
          setActiveIdx(idx);
        }}
        onClick={(e) => {
          e.preventDefault();
          pointerActiveRef.current = false;
          setActiveIdx(idx);
          setBearingDeg(DIR_ANGLES[link.dir].deg);
        }}
      >
        <span className="font-mono text-[10px] tracking-[0.22em] uppercase opacity-75 mb-2">
          {DIR_ANGLES[link.dir].label}
        </span>
        <span className="text-xl md:text-2xl font-serif font-bold italic tracking-tight">
          {link.label}
        </span>
        <span className="mt-2 font-mono text-[10px] tracking-[0.18em] uppercase opacity-60">
          {link.href}
        </span>
      </a>
    );
  };

  const activeLink = links[activeIdx] ?? links[0];
  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <section
      ref={compassRef}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      className={`relative w-full ${isScrollMode ? 'min-h-[260vh] overflow-x-clip' : 'min-h-screen overflow-x-clip flex flex-col justify-between'} focus:outline-none ${className}`}
      style={{ backgroundColor: bone, color: '#332328' }}
      aria-label="Editorial Compass Navigation"
    >
      <div
        ref={stageRef}
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col justify-between'
            : 'relative min-h-screen w-full flex flex-col justify-between'
        }
      >
      {/* Real JSX SVG filter definition + architectural compass backdrop */}
      <svg className="absolute w-0 h-0 overflow-hidden" aria-hidden="true">
        <defs>
          <filter id={filterId} x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence
              ref={turbRef}
              type="turbulence"
              baseFrequency="0.018 0.024"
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
        </defs>
      </svg>

      {/* Top Editorial Masthead */}
      <header className="relative z-10 px-6 pt-5 pb-3 md:px-12 flex flex-wrap items-center justify-between gap-4 border-b" style={{ borderColor: 'rgba(139,38,53,0.18)' }}>
        <span
          className="inline-block px-4 py-1.5 rounded-full border text-[11px] font-bold tracking-[0.2em] uppercase"
          style={{ borderColor: burgundy, color: burgundy }}
        >
          Experimental Editorial
        </span>
        <span className="font-mono text-xs tracking-[0.22em] uppercase flex items-center gap-3" style={{ color: burgundy }}>
          {isScrollMode && (
            <span className="inline-flex items-center gap-2 font-bold">
              <span>SCROLL · {String(scrollPct).padStart(2, '0')}%</span>
              <span className="w-16 h-[2px] bg-[#8B2635]/20 overflow-hidden inline-block align-middle" aria-hidden="true">
                <span className="block h-full bg-[#8B2635]" style={{ width: `${scrollPct}%` }} />
              </span>
            </span>
          )}
          <span>BEARING {String(bearingDeg).padStart(3, '0')}° · {activeLink.label.toUpperCase()}</span>
        </span>
      </header>

      {/* Main Editorial Title + Cardinal Compass Matrix */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-4 md:px-12">
        <div className="text-center max-w-2xl mb-5">
          <h1 className="text-[clamp(2.25rem,5.5vw,4.25rem)] font-serif font-bold italic tracking-tight leading-[0.95]" style={{ color: '#241418' }}>
            {title}
          </h1>
          <p className="mt-2.5 text-[clamp(0.9rem,1.4vw,1.05rem)] leading-relaxed opacity-85 max-w-xl mx-auto">
            {subtitle}
          </p>
        </div>

        {/* Desktop Cardinal Compass Rose Layout (zero overlap) / Mobile 2x2 */}
        <nav aria-label="Main navigation" className="w-full max-w-4xl">
          <div role="menubar" className="grid grid-cols-2 md:grid-cols-3 gap-3.5 md:gap-5 items-center">
            <div className="hidden md:block" />
            <div>{renderCard('n')}</div>
            <div className="hidden md:block" />

            <div>{renderCard('w')}</div>

            {/* Central Interactive SVG Compass Dial */}
            <div className="col-span-2 md:col-span-1 flex items-center justify-center py-1">
              <svg
                viewBox="0 0 220 220"
                className="w-36 h-36 md:w-44 md:h-44 overflow-visible"
                aria-hidden="true"
              >
                <circle cx="110" cy="110" r="96" fill="none" stroke={burgundy} strokeOpacity="0.25" strokeWidth="1.2" />
                <circle cx="110" cy="110" r="76" fill="none" stroke={burgundy} strokeOpacity="0.4" strokeWidth="1" strokeDasharray="3 5" />
                <line x1="110" y1="6" x2="110" y2="214" stroke={burgundy} strokeOpacity="0.2" strokeWidth="1" />
                <line x1="6" y1="110" x2="214" y2="110" stroke={burgundy} strokeOpacity="0.2" strokeWidth="1" />

                {/* Cardinal tick letters */}
                <text x="110" y="24" textAnchor="middle" fill={burgundy} fontSize="10" fontWeight="700" letterSpacing="2">N</text>
                <text x="198" y="114" textAnchor="middle" fill={burgundy} fontSize="10" fontWeight="700" letterSpacing="2">E</text>
                <text x="110" y="204" textAnchor="middle" fill={burgundy} fontSize="10" fontWeight="700" letterSpacing="2">S</text>
                <text x="22" y="114" textAnchor="middle" fill={burgundy} fontSize="10" fontWeight="700" letterSpacing="2">W</text>

                {/* Rotating compass needle */}
                <g ref={needleRef}>
                  <polygon points="110,30 117,110 110,104 103,110" fill={burgundy} />
                  <polygon points="110,190 115,110 110,116 105,110" fill={burgundy} fillOpacity="0.28" />
                  <circle cx="110" cy="110" r="5.5" fill={bone} stroke={burgundy} strokeWidth="2.5" />
                </g>
              </svg>
            </div>

            <div>{renderCard('e')}</div>

            <div className="hidden md:block" />
            <div className="col-span-2 md:col-span-1">{renderCard('s')}</div>
            <div className="hidden md:block" />
          </div>
        </nav>
      </div>

      {/* Bottom Compass Telemetry */}
      <footer className="relative z-10 px-6 py-3 md:px-12 border-t flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] tracking-[0.18em] uppercase opacity-85" style={{ borderColor: 'rgba(139,38,53,0.18)', color: burgundy }}>
        <span>{isScrollMode ? 'SCROLL TO ROTATE COMPASS NEEDLE' : 'ARROW KEYS OR POINTER TRACK BEARING'}</span>
        <span>{reducedMotion ? 'REDUCED MOTION: STATIC DIAL' : 'SVG FETURBULENCE DISPLACEMENT'}</span>
      </footer>
      </div>
    </section>
  );
}

export default COMP023EditorialCompass;
