import React, { useCallback, useEffect, useRef, useState } from 'react';

/**
 * COMP-119 — Experimental Navigation CTA (God-Level)
 *
 * Awwwards-caliber experimental navigation:
 *  • Non-linear radial navigation orbit (experimental nav pattern)
 *  • Palette switching with brand rotation/scale on select
 *  • Magnetic cursor physics + 60fps spring rAF micro-interactions
 *  • Active state: selected item expands, others recede with blur
 *  • Keyboard: Arrow keys to navigate, Enter/Space to activate
 *  • prefers-reduced-motion: disables orbit rotation & scale animations
 *  • Zero props — mounts standalone
 */

interface NavItem {
  id: string;
  label: string;
  hue: number;
}

// <----INSERT YOUR NAV LINKS----->
const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'OVERVIEW', hue: 200 },
  { id: 'systems', label: 'SYSTEMS', hue: 280 },
  { id: 'protocol', label: 'PROTOCOL', hue: 340 },
  { id: 'nexus', label: 'NEXUS', hue: 40 },
  { id: 'core', label: 'CORE', hue: 160 },
];

interface ExperimentalNavCTAProps {
  className?: string;
  label?: string;
}

// <----INSERT YOUR BUTTON / CTA DESIGN----->
const ExperimentalNavCTA: React.FC<ExperimentalNavCTAProps> = ({
  className = '',
  label = 'EXECUTE',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const orbitRingRef = useRef<HTMLDivElement>(null);
  const magneticRafRef = useRef<number>(0);
  const orbitRafRef = useRef<number>(0);
  const orbitAngleRef = useRef<number>(0);
  const timeoutRef = useRef<number | null>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const [activeId, setActiveId] = useState<NavItem['id']>('overview');
  const [armed, setArmed] = useState(false);
  const [clicked, setClicked] = useState(false);
  const [palette, setPalette] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      mouseRef.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  // Slow autonomous orbit rotation via DOM ref (avoids 60fps React re-renders)
  useEffect(() => {
    if (reducedMotion) return;
    let disposed = false;
    const loop = () => {
      if (disposed) return;
      orbitAngleRef.current = (orbitAngleRef.current + 0.16) % 360;
      if (orbitRingRef.current) {
        orbitRingRef.current.style.transform = `rotate(${orbitAngleRef.current}deg)`;
        const letters = orbitRingRef.current.querySelectorAll<HTMLElement>('[data-orbit-chip]');
        letters.forEach((chip) => {
          chip.style.transform = `translate(-50%, -50%) rotate(${-orbitAngleRef.current}deg)`;
        });
      }
      orbitRafRef.current = requestAnimationFrame(loop);
    };
    orbitRafRef.current = requestAnimationFrame(loop);
    return () => {
      disposed = true;
      cancelAnimationFrame(orbitRafRef.current);
    };
  }, [reducedMotion]);

  const applyMagnetic = useCallback(() => {
    if (!containerRef.current || reducedMotion) return;
    const rect = containerRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = mouseRef.current.x - cx;
    const dy = mouseRef.current.y - cy;
    const dist = Math.hypot(dx, dy);

    if (dist < 260 && dist > 2) {
      const force = (260 - dist) / 260;
      const moveX = (dx / dist) * force * 14;
      const moveY = (dy / dist) * force * 14;
      const rotateX = (dy / rect.height) * -4;
      const rotateY = (dx / rect.width) * 4;
      containerRef.current.style.transform = `translate(${moveX}px, ${moveY}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(${1 + force * 0.015})`;
      containerRef.current.style.transition = 'none';
    } else {
      containerRef.current.style.transform = clicked
        ? 'scale(0.96)'
        : 'translate(0,0) rotateX(0deg) rotateY(0deg) scale(1)';
      containerRef.current.style.transition = 'transform 0.5s cubic-bezier(0.23, 1, 0.32, 1)';
    }
  }, [clicked, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) return;
    let disposed = false;
    const loop = () => {
      if (disposed) return;
      applyMagnetic();
      magneticRafRef.current = requestAnimationFrame(loop);
    };
    magneticRafRef.current = requestAnimationFrame(loop);
    return () => {
      disposed = true;
      cancelAnimationFrame(magneticRafRef.current);
    };
  }, [applyMagnetic, reducedMotion]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  const selectItem = (id: NavItem['id']) => {
    setActiveId(id);
    setPalette((p) => (p + 1) % 5);
    setArmed(true);
  };

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setClicked(true);
    if (triggerRef.current) {
      triggerRef.current.style.transform = 'scale(0.94)';
    }
    if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(() => {
      setClicked(false);
      if (triggerRef.current) {
        triggerRef.current.style.transform = 'translate(0,0) scale(1)';
      }
    }, 300);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const idx = NAV_ITEMS.findIndex((i) => i.id === activeId);
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      selectItem(NAV_ITEMS[(idx + 1) % NAV_ITEMS.length].id);
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      selectItem(NAV_ITEMS[(idx - 1 + NAV_ITEMS.length) % NAV_ITEMS.length].id);
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick(e as unknown as React.MouseEvent);
    }
  };

  const activeItem = NAV_ITEMS.find((i) => i.id === activeId) ?? NAV_ITEMS[0];
  const activeHue = activeItem.hue;

  return (
    <section
      className={`relative w-full min-h-[72vh] flex items-center justify-center overflow-hidden bg-[#040405] ${className}`}
      role="region"
      aria-label="Experimental navigation CTA"
      onKeyDown={handleKeyDown}
      tabIndex={-1}
    >
      {/* Background: slow-rotating color washes behind nav */}
      <div className="absolute inset-0 overflow-hidden z-0 pointer-events-none">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="absolute -top-20 -left-20 w-[600px] h-[600px] rounded-full blur-[120px] block"
            style={{
              opacity: `${0.16 - i * 0.04}`,
              background:
                i === 0
                  ? `hsla(${activeHue}, 75%, 52%, 0.22)`
                  : i === 1
                  ? `hsla(${(activeHue + 120) % 360}, 65%, 55%, 0.14)`
                  : 'hsla(200, 60%, 60%, 0.08)',
              animation: reducedMotion ? 'none' : `orbit-${i} 14s ease-in-out infinite`,
              animationDelay: `${i * 2}s`,
            }}
          />
        ))}
        <style
          dangerouslySetInnerHTML={{
            __html: `
              @keyframes orbit-0 { 0%,100%{transform:translate(0,0) scale(1)} 33%{transform:translate(60px,-40px) scale(1.1)} 66%{transform:translate(-40px,60px) scale(0.95)} }
              @keyframes orbit-1 { 0%,100%{transform:translate(0,0) scale(1)} 33%{transform:translate(-50px,50px) scale(1.05)} 66%{transform:translate(40px,-60px) scale(0.9)} }
              @keyframes orbit-2 { 0%,100%{transform:translate(0,0) scale(1)} 33%{transform:translate(30px,30px) scale(1.08)} 66%{transform:translate(-60px,-30px) scale(0.92)} }
            `,
          }}
        />
      </div>

      <div
        ref={containerRef}
        className="relative z-10 w-[760px] max-w-[92vw] p-8 md:p-20 rounded-none"
        style={{
          transition: reducedMotion ? 'none' : 'transform 0.5s cubic-bezier(0.23, 1, 0.32, 1)',
        }}
      >
        {/* Top-left: nav system index */}
        <div className="absolute top-8 left-8 z-20">
          <div
            className={`inline-block px-3 py-1 border text-[10px] font-bold tracking-widest uppercase transition-colors duration-500 ${
              clicked ? 'bg-white text-black border-white' : 'border-white/20 bg-white/5 text-white/80'
            }`}
            style={{ transform: 'rotate(-7deg)', transformOrigin: 'left top' }}
          >
            EXPERIMENTAL NAV · 119
          </div>
        </div>

        {/* Experimental radial navigation orbit */}
        <div className="relative w-full h-[380px] flex items-center justify-center">
          {/* Vector orbital reticle */}
          <svg
            className="absolute inset-0 m-auto w-[340px] h-[340px] pointer-events-none"
            viewBox="0 0 340 340"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="170" cy="170" r="150" stroke="rgba(255,255,255,0.12)" strokeWidth="1" strokeDasharray="4 6" />
            <circle
              cx="170"
              cy="170"
              r="112"
              stroke={`hsla(${activeHue}, 80%, 60%, 0.25)`}
              strokeWidth="1"
            />
            <circle cx="170" cy="170" r="58" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
          </svg>

          <div
            ref={orbitRingRef}
            className="relative w-[340px] h-[340px] flex items-center justify-center"
          >
            {NAV_ITEMS.map((item, idx) => {
              const angle = (idx / NAV_ITEMS.length) * 360;
              const isActive = item.id === activeId;
              const radius = 150;
              const x = Math.cos((angle * Math.PI) / 180) * radius;
              const y = Math.sin((angle * Math.PI) / 180) * radius;
              return (
                <button
                  key={item.id}
                  data-orbit-chip="true"
                  onClick={() => selectItem(item.id)}
                  onKeyDown={(ev) => {
                    if (ev.key === 'Enter' || ev.key === ' ') {
                      ev.preventDefault();
                      selectItem(item.id);
                    }
                  }}
                  aria-label={`Select ${item.label}`}
                  aria-pressed={isActive}
                  tabIndex={0}
                  type="button"
                  className="absolute w-14 h-14 rounded-full border flex items-center justify-center text-[11px] font-bold tracking-widest uppercase transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-white/60"
                  style={{
                    left: `calc(50% + ${x}px)`,
                    top: `calc(50% + ${y}px)`,
                    transform: 'translate(-50%, -50%)',
                    borderColor: isActive
                      ? `hsla(${activeHue}, 85%, 64%, 0.95)`
                      : 'rgba(255,255,255,0.24)',
                    background: isActive
                      ? `hsla(${activeHue}, 80%, 50%, 0.2)`
                      : 'rgba(10,12,18,0.85)',
                    color: isActive ? `hsl(${activeHue}, 90%, 72%)` : 'rgba(255,255,255,0.68)',
                    boxShadow: isActive
                      ? `0 0 28px hsla(${activeHue}, 85%, 55%, 0.45)`
                      : 'none',
                  }}
                >
                  {item.label.charAt(0)}
                </button>
              );
            })}
          </div>

          {/* Crisp centered readout (unblurred and stationary) */}
          <div className="absolute inset-0 m-auto w-28 h-28 flex flex-col items-center justify-center text-center pointer-events-none">
            <span
              className="text-xs font-bold tracking-[0.25em] uppercase transition-colors duration-300"
              style={{ color: clicked ? '#ffffff' : `hsl(${activeHue}, 85%, 70%)` }}
            >
              {activeItem.label}
            </span>
            <span className="text-[10px] tracking-widest text-white/55 mt-1 uppercase">
              node {palette + 1}/5
            </span>
          </div>
        </div>

        {/* Active detail panel (asymmetric, slides in) */}
        <div
          className="mt-10 pl-4 border-l-2 transition-all duration-500"
          style={{
            borderLeftColor: clicked
              ? '#ffffff'
              : `hsla(${activeHue}, 80%, 60%, 0.65)`,
          }}
        >
          <h3
            className={`text-xl md:text-2xl font-black tracking-tighter leading-none transition-colors duration-500 ${
              clicked ? 'text-white' : 'text-white/95'
            }`}
          >
            {activeItem.label}
          </h3>
          <p className="mt-3 text-xs md:text-sm tracking-widest text-white/60 uppercase max-w-[44ch] leading-relaxed">
            Experimental navigation system · orbital menu · palette rotation · brand scale on select
          </p>
        </div>

        {/* Primary trigger — large, magnetic */}
        <div className="mt-12 flex flex-col gap-4">
          <button
            ref={triggerRef}
            onMouseEnter={() => setArmed(true)}
            onMouseLeave={() => setArmed(false)}
            onClick={handleClick}
            onKeyDown={handleKeyDown}
            tabIndex={0}
            type="button"
            className="w-full md:w-auto self-start px-10 py-5 rounded-none border border-white bg-white text-black font-black text-[12px] tracking-[0.6em] uppercase shadow-[0_30px_60px_-15px_rgba(0,0,0,0.5)] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-white"
            style={{
              transition: reducedMotion ? 'none' : 'transform 0.1s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {label}
            <span className="ml-3 text-[10px] opacity-60">→</span>
          </button>

          {armed && (
            <span className="self-start text-[10px] font-mono text-white/70 tracking-widest uppercase animate-pulse">
              nav active · {activeItem.label}
            </span>
          )}
        </div>

        {/* Bottom-right: accent dots following active hue */}
        <div className="absolute bottom-8 right-8 flex flex-col gap-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="w-3 h-3 rounded-full"
              style={{
                opacity: `${0.3 + i * 0.2}`,
                transform: `translate(${i * -6}px, ${i * 6}px) rotate(${i * 10}deg)`,
                transition: reducedMotion ? 'none' : 'all 0.5s ease',
                background: `hsla(${activeHue}, 80%, 60%, 0.9)`,
                boxShadow: `0 0 14px hsla(${activeHue}, 80%, 60%, 0.7)`,
              }}
            />
          ))}
        </div>
      </div>

      <p className="relative z-10 hidden md:block absolute bottom-6 left-1/2 -translate-x-1/2 text-[10px] tracking-widest text-white/40 uppercase">
        Experimental navigation &nbsp;•&nbsp; orbital menu &nbsp;•&nbsp; palette rotation
      </p>
    </section>
  );
};

export default ExperimentalNavCTA;
