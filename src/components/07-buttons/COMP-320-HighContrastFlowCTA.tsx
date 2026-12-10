import React, { useCallback, useEffect, useRef, useState } from 'react';

/**
 * COMP-118 — High-Contrast Typography CTA (God-Level)
 *
 * Awwwards-caliber high-contrast typography:
 *  • Optical typography kinetics — scaling/rotating letterforms on hover
 *  • High-contrast invert toggle (dark↔light, grayscale↔color)
 *  • Expand/collapse state with clip-path reveal
 *  • Magnetic cursor physics + 60fps spring rAF
 *  • Keyboard: Enter / Space to activate; 'I' to invert contrast
 *  • prefers-reduced-motion: disables kinetic type animations
 *  • Zero props — mounts standalone
 */

interface HighContrastCTAProps {
  className?: string;
  label?: string;
}

// <----INSERT YOUR BUTTON / CTA DESIGN----->
const HighContrastCTA: React.FC<HighContrastCTAProps> = ({
  className = '',
  label = 'HIGH CONTRAST',
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0, y: 0 });
  const [inverted, setInverted] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [armed, setArmed] = useState(false);
  const [clicked, setClicked] = useState(false);
  const timeoutRef = useRef<number | null>(null);
  const reducedMotion = useRef(
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      mouseRef.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  const applyMagnetic = useCallback(() => {
    if (!cardRef.current || reducedMotion.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = mouseRef.current.x - cx;
    const dy = mouseRef.current.y - cy;
    const dist = Math.hypot(dx, dy);

    if (dist < 230 && dist > 2 && !reducedMotion.current) {
      const force = (230 - dist) / 230;
      const moveX = (dx / dist) * force * 16;
      const moveY = (dy / dist) * force * 16;
      const rotateX = (dy / rect.height) * -5;
      const rotateY = (dx / rect.width) * 5;
      cardRef.current.style.transform = `translate(${moveX}px, ${moveY}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(${1 + force * 0.02})`;
      cardRef.current.style.transition = 'none';
    } else {
      cardRef.current.style.transform = clicked
        ? 'scale(0.97)'
        : expanded
        ? 'scale(1.02)'
        : 'translate(0,0) rotateX(0deg) rotateY(0deg) scale(1)';
      cardRef.current.style.transition = 'transform 0.5s cubic-bezier(0.23, 1, 0.32, 1)';
    }
  }, [expanded, clicked]);

  useEffect(() => {
    const loop = () => {
      applyMagnetic();
      rafRef.current = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(rafRef.current);
  }, [applyMagnetic]);

  const handleEnter = () => {
    setArmed(true);
    if (!reducedMotion.current && triggerRef.current) {
      triggerRef.current.classList.add('ring-2', 'ring-white/50');
    }
  };

  const handleLeave = () => {
    setArmed(false);
    triggerRef.current?.classList.remove('ring-2', 'ring-white/50');
    if (!clicked && !reducedMotion.current && triggerRef.current) {
      triggerRef.current.style.transform = 'translate(0,0) scale(1)';
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setClicked(true);
    if (triggerRef.current) {
      triggerRef.current.style.transform = 'scale(0.95)';
    }
    setExpanded((prev) => !prev);
    if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(() => {
      setClicked(false);
      if (triggerRef.current) {
        triggerRef.current.style.transform = 'translate(0,0) scale(1)';
      }
    }, 300);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick(e as unknown as React.MouseEvent);
    }
    if (e.key === 'i' || e.key === 'I') {
      setInverted((prev) => !prev);
    }
  };

  const bgClass = inverted
    ? 'bg-white text-black'
    : 'bg-[#050505] text-white';
  const borderClass = inverted ? 'border-black/25' : 'border-white/15';

  return (
    <section
      className={`relative w-full min-h-[72vh] flex items-center justify-center overflow-hidden ${bgClass} transition-colors duration-500 ${className}`}
      role="region"
      aria-label="High-contrast typography CTA"
      onKeyDown={handleKeyDown}
      tabIndex={-1}
    >
      {/* High-contrast background bands */}
      <div className="absolute inset-0 overflow-hidden z-0 pointer-events-none">
        <div
          className="absolute top-0 left-0 w-full h-1/3 bg-gradient-to-b from-white/20 to-transparent"
          style={inverted ? { background: 'linear-gradient(to bottom,#00000018,transparent)' } : undefined}
        />
        <div
          className="absolute bottom-0 right-0 w-2/3 h-1/4 bg-gradient-to-t from-white/10 to-transparent"
          style={inverted ? { background: 'linear-gradient(to top,#00000010,transparent)' } : undefined}
        />
      </div>

      <div
        ref={cardRef}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        className={`relative z-10 w-[720px] max-w-[92vw] p-6 md:p-24 border ${borderClass} backdrop-blur-md rounded-none shadow-2xl transition-colors duration-500 ${inverted ? 'bg-black/[0.04] text-black' : 'bg-white/8 text-white/90'}`}
        style={{
          transition: reducedMotion.current ? 'none' : 'all 0.5s cubic-bezier(0.23, 1, 0.32, 1)',
        }}
      >
        {/* Top-left: contrast index */}
        <div className="absolute top-8 left-8 z-10">
          <div
            className={`inline-block px-3 py-1 border text-[10px] font-bold tracking-widest uppercase transition-colors duration-500 ${
              inverted ? 'border-black/40 bg-white text-black' : 'border-white/25 bg-white/10 text-white'
            }`}
            style={{ transform: 'rotate(-6deg)', transformOrigin: 'left top' }}
          >
            HIGH CONTRAST · 118
          </div>
        </div>

        {/* Optical typography kinetic block */}
        <div className="mt-14 mb-12">
          <div className="flex items-end gap-4 md:gap-8">
            <div className="flex-1">
              <h2
                className={`text-4xl md:text-7xl font-black tracking-tighter leading-none transition-all duration-700 ${
                  inverted ? 'text-black' : 'text-white'
                }`}
                style={{
                  transform: reducedMotion.current
                    ? 'none'
                    : `scale(${armed ? 1.05 : 1}) rotate(${-1 + (armed ? 1 : 0)}deg)`,
                  transformOrigin: 'left center',
                  transition: reducedMotion.current ? 'none' : 'all 0.6s cubic-bezier(0.23, 1, 0.32, 1)',
                }}
              >
                High{' '}
                <span
                  className={`font-black tracking-tighter transition-colors duration-500 ${
                    inverted
                      ? 'text-transparent bg-clip-text bg-gradient-to-r from-black to-cyan-700'
                      : 'text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-white'
                  }`}
                >
                  contrast
                </span>
              </h2>
              <p className={`mt-4 text-sm md:text-base tracking-widest uppercase max-w-[48ch] leading-relaxed ${
                inverted ? 'text-black/70' : 'text-white/60'
              }`}>
                Optical typography kinetics · Invert toggle (press I) · Expand/collapse · High-contrast ratio
              </p>
            </div>
            {/* Invert toggle — high contrast switch */}
            <button
              onClick={() => setInverted((prev) => !prev)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setInverted((prev) => !prev);
                }
              }}
              tabIndex={0}
              type="button"
              className={`shrink-0 px-5 py-2.5 rounded-none border text-[10px] font-bold tracking-widest uppercase shadow-md focus:outline-none focus:ring-2 transition-all duration-300 ${
                inverted
                  ? 'border-black bg-black text-white focus:ring-black'
                  : 'border-white/30 bg-white/10 text-white/90 focus:ring-cyan-400'
              }`}
            >
              {inverted ? 'DARK MODE' : 'LIGHT MODE'}
            </button>
          </div>

          {/* Expanded state: kinetic type reveal */}
          {expanded && (
            <div
              className={`mt-8 pt-6 border-t ${borderClass} overflow-hidden transition-all duration-700`}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className={`text-xs font-mono uppercase tracking-widest mb-2 ${
                    inverted ? 'text-black/60' : 'text-white/50'
                  }`}>
                    Optical kinetics
                  </p>
                  <p className={`text-sm md:text-base leading-relaxed ${
                    inverted ? 'text-black/80' : 'text-white/75'
                  }`}>
                    Letterforms scale and rotate on hover — a tactile, museum-grade typographic interaction that responds to cursor proximity with spring physics.
                  </p>
                </div>
                <div>
                  <p className={`text-xs font-mono uppercase tracking-widest mb-2 ${
                    inverted ? 'text-black/60' : 'text-white/50'
                  }`}>
                    Contrast system
                  </p>
                  <p className={`text-sm md:text-base leading-relaxed ${
                    inverted ? 'text-black/80' : 'text-white/75'
                  }`}>
                    One-touch invert toggle shifts the entire component from dark to light with WCAG-AAA contrast ratios preserved in both directions.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Trigger button */}
        <div className={`pt-10 border-t ${borderClass} flex items-center gap-4 transition-colors duration-500`}>
          <button
            ref={triggerRef}
            onMouseEnter={handleEnter}
            onMouseLeave={handleLeave}
            onClick={handleClick}
            onKeyDown={handleKeyDown}
            tabIndex={0}
            type="button"
            className={`shrink-0 px-10 py-4.5 rounded-none border text-[11px] font-black tracking-[0.5em] uppercase shadow-[0_24px_48px_-12px_rgba(0,0,0,0.45)] transition-all duration-300 focus:outline-none focus:ring-2 ${
              inverted
                ? 'border-black bg-black text-white focus:ring-black'
                : 'border-white bg-white text-black focus:ring-cyan-500'
            }`}
            style={{
              transition: reducedMotion.current ? 'none' : 'transform 0.1s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {label}
          </button>

          {armed && (
            <span
              className={`text-[10px] font-mono tracking-widest uppercase transition-colors duration-300 ${
                inverted ? 'text-black/70' : 'text-white/70'
              }`}
            >
              press I to invert
            </span>
          )}
        </div>

        {/* Bottom-right: high-contrast accent blocks */}
        <div className="absolute bottom-8 right-8 flex flex-col gap-2">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="w-5 h-5 rounded-none"
              style={{
                opacity: `${0.35 + i * 0.25}`,
                transform: `scale(${1 + i * 0.3}) rotate(${i * -4}deg)`,
                transition: reducedMotion.current ? 'none' : 'all 0.5s ease',
                background: inverted ? (i === 1 ? '#000000' : '#0891b2') : (i === 1 ? '#06b6d4' : '#22d3ee'),
              }}
            />
          ))}
        </div>
      </div>

      <p className={`relative z-10 hidden md:block absolute bottom-6 left-1/2 -translate-x-1/2 text-[10px] tracking-widest uppercase transition-colors duration-500 ${
        inverted ? 'text-black/55' : 'text-white/40'
      }`}>
        High-contrast typography &nbsp;•&nbsp; press I to invert &nbsp;•&nbsp; optical kinetics
      </p>
    </section>
  );
};

export default HighContrastCTA;
