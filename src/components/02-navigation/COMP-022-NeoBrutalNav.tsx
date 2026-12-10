import React, { useCallback, useEffect, useRef, useState } from 'react';

export interface COMP022NeoBrutalNavProps {
  className?: string;
  brand?: string;
  links?: Array<{ label: string; href: string }>;
  surface?: string;
  ink?: string;
  accent?: string;
}

// <----INSERT YOUR NAV LINKS----->
const SECTION_BRIEFS: Record<string, { code: string; summary: string; metric: string }> = {
  Work: {
    code: '01 / ARCHIVE',
    summary: 'Hard-edged brutalist digital systems built with tactile springs and zero decorative softening.',
    metric: '14 DEPLOYMENTS',
  },
  About: {
    code: '02 / PRACTICE',
    summary: 'Independent design-engineering studio focused on raw structural clarity and kinetic feedback.',
    metric: 'EST. 2019 · BERLIN',
  },
  Journal: {
    code: '03 / DISPATCH',
    summary: 'Field notes on raw typography, zero-blur shadows, magnetic hit-targets, and physical motion.',
    metric: 'ISSUE NO. 42',
  },
  Contact: {
    code: '04 / DIRECT',
    summary: 'Commission requests, prototypes, and architectural system reviews with direct studio access.',
    metric: 'OPEN Q2 SLOTS',
  },
};

// <----INSERT YOUR NAV LINKS----->
export function COMP022NeoBrutalNav({
  className = '',
  brand = 'BRUTAL',
  links = [
    { label: 'Work', href: '/work' },
    { label: 'About', href: '/about' },
    { label: 'Journal', href: '/journal' },
    { label: 'Contact', href: '/contact' },
  ],
  surface = '#EAE8E3',
  ink = '#1A1A1A',
  accent = '#C85A32',
}: COMP022NeoBrutalNavProps) {
  const navRef = useRef<HTMLElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const indicatorTargetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const rafRef = useRef<number>(0);

  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [magnetDelta, setMagnetDelta] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    setReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const magStyle = useCallback(
    (el: HTMLElement | null, clientX: number, clientY: number) => {
      if (!el || reducedMotion) return;
      const r = el.getBoundingClientRect();
      const dx = clientX - (r.left + r.width / 2);
      const dy = clientY - (r.top + r.height / 2);
      const dist = Math.hypot(dx, dy);
      if (dist < 130) {
        const force = (130 - dist) / 130;
        const tx = Math.round(dx * force * 0.24);
        const ty = Math.round(dy * force * 0.24);
        el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      } else {
        el.style.transform = 'translate3d(0, 0, 0)';
      }
    },
    [reducedMotion],
  );

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    let disposed = false;

    const onMove = (e: MouseEvent) => {
      const r = nav.getBoundingClientRect();
      nav.querySelectorAll<HTMLElement>('[data-brutal-mag="true"]').forEach((el) => {
        magStyle(el, e.clientX, e.clientY);
      });
      indicatorTargetRef.current = {
        x: e.clientX - r.left,
        y: e.clientY - r.top,
      };
      setMagnetDelta({
        x: Math.round(((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 100),
        y: Math.round(((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 100),
      });
    };

    const onLeave = () => {
      nav.querySelectorAll<HTMLElement>('[data-brutal-mag="true"]').forEach((el) => {
        el.style.transform = 'translate3d(0, 0, 0)';
      });
    };

    nav.addEventListener('mousemove', onMove);
    nav.addEventListener('mouseleave', onLeave);

    if (!reducedMotion) {
      const tick = () => {
        if (disposed) return;
        const el = indicatorRef.current;
        if (el) {
          const curX = parseFloat(el.style.left || '0');
          const curY = parseFloat(el.style.top || '0');
          const nextX = curX + (indicatorTargetRef.current.x - curX) * 0.2;
          const nextY = curY + (indicatorTargetRef.current.y - curY) * 0.2;
          el.style.left = `${nextX}px`;
          el.style.top = `${nextY}px`;
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      nav.removeEventListener('mousemove', onMove);
      nav.removeEventListener('mouseleave', onLeave);
      cancelAnimationFrame(rafRef.current);
    };
  }, [magStyle, reducedMotion]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (i + 1) % links.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (i - 1 + links.length) % links.length);
      } else if (e.key === 'Escape') {
        setMobileOpen(false);
        setHoverIdx(null);
      }
    },
    [links.length],
  );

  const activeLink = links[activeIdx] ?? links[0];
  const activeBrief = SECTION_BRIEFS[activeLink.label] ?? {
    code: `0${activeIdx + 1} / ROUTE`,
    summary: `Active Neo-Brutalist route ${activeLink.href} with hard-edge physical feedback.`,
    metric: activeLink.href.toUpperCase(),
  };

  return (
    <section
      ref={navRef}
      onKeyDown={handleKeyDown}
      className={`relative min-h-screen w-full overflow-x-clip flex flex-col justify-between ${className}`}
      style={{
        backgroundColor: surface,
        color: ink,
        backgroundImage: `radial-gradient(${ink}22 1.2px, transparent 1.2px)`,
        backgroundSize: '24px 24px',
      }}
      aria-label="Neo-Brutalist Navigation Stage"
    >
      {/* Magnetic cursor tracking diamond */}
      <span
        ref={indicatorRef}
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute z-30 w-5 h-5 border-[3px] rotate-45 -translate-x-1/2 -translate-y-1/2 transition-opacity duration-150"
        style={{
          left: '50%',
          top: '48px',
          backgroundColor: accent,
          borderColor: ink,
          boxShadow: `3px 3px 0px ${ink}`,
          opacity: hoverIdx !== null && !reducedMotion ? 1 : 0,
        }}
      />

      {/* Primary Neo-Brutalist Navigation Header */}
      <nav
        className="relative z-20 w-full border-b-[4px]"
        style={{
          backgroundColor: surface,
          borderColor: ink,
          boxShadow: `0px 8px 0px ${ink}`,
        }}
        aria-label="Main navigation"
      >
        <div className="flex items-center justify-between px-5 py-4 md:px-10">
          <div className="flex items-center gap-4">
            <span
              className="text-lg md:text-2xl font-black tracking-tighter uppercase border-[4px] px-3 py-1 select-none"
              style={{
                backgroundColor: accent,
                borderColor: ink,
                color: '#FFFDF7',
                boxShadow: `4px 4px 0px ${ink}`,
              }}
            >
              {brand}
            </span>
            <span className="hidden sm:inline-block font-mono text-xs font-bold tracking-widest uppercase px-2 py-1 border-[2px]" style={{ borderColor: ink }}>
              SYS // 022
            </span>
          </div>

          <ul className="hidden md:flex items-center gap-4" role="menubar">
            {links.map((link, i) => {
              const isActive = activeIdx === i;
              return (
                <li key={link.href} role="none" className="relative">
                  <a
                    href={link.href}
                    role="menuitem"
                    aria-current={isActive ? 'page' : undefined}
                    data-brutal-mag="true"
                    className="inline-block px-5 py-2.5 text-sm lg:text-base font-black tracking-[0.16em] uppercase border-[4px] transition-colors duration-100 focus-visible:outline-none focus-visible:ring-4 cursor-pointer"
                    style={{
                      color: isActive ? '#FFFDF7' : ink,
                      backgroundColor: isActive ? accent : surface,
                      borderColor: ink,
                      boxShadow: isActive ? `2px 2px 0px ${ink}` : `5px 5px 0px ${ink}`,
                    }}
                    onMouseEnter={() => setHoverIdx(i)}
                    onMouseLeave={() => setHoverIdx(null)}
                    onFocus={() => setActiveIdx(i)}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveIdx(i);
                    }}
                  >
                    {link.label}
                  </a>
                </li>
              );
            })}
          </ul>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2.5 border-[4px] focus-visible:outline-none cursor-pointer"
            style={{
              backgroundColor: mobileOpen ? accent : surface,
              borderColor: ink,
              boxShadow: `4px 4px 0px ${ink}`,
            }}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            <span className="block w-5 h-[3.5px] mb-1.5" style={{ backgroundColor: mobileOpen ? '#FFFDF7' : ink }} />
            <span className="block w-5 h-[3.5px] mb-1.5" style={{ backgroundColor: mobileOpen ? '#FFFDF7' : ink }} />
            <span className="block w-5 h-[3.5px]" style={{ backgroundColor: mobileOpen ? '#FFFDF7' : ink }} />
          </button>
        </div>

        {/* Mobile Brutalist Drawer */}
        {mobileOpen && (
          <div
            className="md:hidden border-t-[4px] px-5 py-4 flex flex-col gap-3"
            style={{ borderColor: ink, backgroundColor: surface }}
          >
            {links.map((link, i) => {
              const isActive = activeIdx === i;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveIdx(i);
                    setMobileOpen(false);
                  }}
                  className="px-4 py-3 text-base font-black tracking-widest uppercase border-[3px]"
                  style={{
                    borderColor: ink,
                    backgroundColor: isActive ? accent : '#FFFDF7',
                    color: isActive ? '#FFFDF7' : ink,
                    boxShadow: `4px 4px 0px ${ink}`,
                  }}
                >
                  {`0${i + 1}. ${link.label}`}
                </a>
              );
            })}
          </div>
        )}
      </nav>

      {/* Architectural Stage Preview Below Navbar */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-5 py-10 md:px-10">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div
            className="lg:col-span-8 border-[4px] p-6 md:p-10 flex flex-col justify-between"
            style={{
              backgroundColor: '#FFFDF7',
              borderColor: ink,
              boxShadow: `10px 10px 0px ${ink}`,
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <span
                className="font-mono text-xs font-bold tracking-[0.2em] uppercase px-3 py-1 border-[2px]"
                style={{ backgroundColor: accent, borderColor: ink, color: '#FFFDF7' }}
              >
                {activeBrief.code}
              </span>
              <span className="font-mono text-xs font-bold tracking-widest uppercase">
                {activeBrief.metric}
              </span>
            </div>

            <div>
              <h1 className="text-[clamp(2.75rem,8vw,5.5rem)] font-black tracking-[-0.04em] leading-[0.88] uppercase">
                {activeLink.label}
              </h1>
              <p className="mt-5 text-base md:text-lg font-medium leading-relaxed max-w-xl">
                {activeBrief.summary}
              </p>
            </div>

            <div className="mt-8 pt-5 border-t-[3px] flex flex-wrap items-center justify-between gap-4 font-mono text-xs font-bold uppercase" style={{ borderColor: ink }}>
              <span>ROUTE: {activeLink.href}</span>
              <span>USE ARROW KEYS OR CLICK NAV ITEMS</span>
            </div>
          </div>

          {/* Interactive Brutalist Index Stack */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            {links.map((link, i) => {
              const isActive = activeIdx === i;
              return (
                <button
                  key={link.href}
                  type="button"
                  onClick={() => setActiveIdx(i)}
                  className="w-full text-left p-4 border-[4px] font-black uppercase tracking-wider flex items-center justify-between transition-transform duration-100 cursor-pointer"
                  style={{
                    borderColor: ink,
                    backgroundColor: isActive ? accent : '#FFFDF7',
                    color: isActive ? '#FFFDF7' : ink,
                    boxShadow: isActive ? `2px 2px 0px ${ink}` : `6px 6px 0px ${ink}`,
                    transform: isActive ? 'translate(3px, 3px)' : 'none',
                  }}
                >
                  <span>{`0${i + 1} / ${link.label}`}</span>
                  <span className="font-mono text-xs">{isActive ? 'ACTIVE' : '->'}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Telemetry Strip */}
      <footer
        className="relative z-10 border-t-[4px] px-5 py-3 md:px-10 flex flex-wrap items-center justify-between gap-4 font-mono text-xs font-bold uppercase tracking-widest"
        style={{ backgroundColor: surface, borderColor: ink }}
      >
        <span>NEO-BRUTAL MAGNETIC NAVBAR</span>
        <span>
          CURSOR ΔX {magnetDelta.x >= 0 ? `+${magnetDelta.x}` : magnetDelta.x} · ΔY {magnetDelta.y >= 0 ? `+${magnetDelta.y}` : magnetDelta.y}
        </span>
      </footer>
    </section>
  );
}

export default COMP022NeoBrutalNav;
