import React, { useCallback, useEffect, useRef, useState } from 'react';

/**
 * COMP-117 — Monochrome CTA (God-Level)
 *
 * Awwwards-caliber monochromatic visual system:
 *  • Swiss asymmetric grid layout with high-fashion tonal hierarchy
 *  • Monochromatic grayscale system with single cyan accent
 *  • Magnetic cursor physics + spring 60fps rAF micro-interactions
 *  • Asymmetric typography blocks with rotating accents
 *  • Keyboard: Enter / Space to activate
 *  • prefers-reduced-motion: disables rotation/transform/scale animations
 *  • Zero props — mounts standalone
 */

interface MonochromeCTAProps {
  className?: string;
  label?: string;
}

// <----INSERT YOUR BUTTON / CTA DESIGN----->
const MonochromeCTA: React.FC<MonochromeCTAProps> = ({
  className = '',
  label = 'TONAL OVERRIDE',
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0, y: 0 });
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

    if (dist < 240 && dist > 2 && !reducedMotion.current) {
      const force = (240 - dist) / 240;
      const moveX = (dx / dist) * force * 18;
      const moveY = (dy / dist) * force * 18;
      const rotateX = (dy / rect.height) * -6;
      const rotateY = (dx / rect.width) * 6;
      cardRef.current.style.transform = `translate(${moveX}px, ${moveY}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(${1 + force * 0.025})`;
      cardRef.current.style.transition = 'none';
    } else {
      cardRef.current.style.transform = clicked
        ? 'scale(0.97)'
        : 'translate(0,0) rotateX(0deg) rotateY(0deg) scale(1)';
      cardRef.current.style.transition = 'transform 0.5s cubic-bezier(0.23, 1, 0.32, 1)';
    }
  }, [clicked]);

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
      triggerRef.current.classList.add('ring-1', 'ring-cyan-500');
    }
  };

  const handleLeave = () => {
    setArmed(false);
    triggerRef.current?.classList.remove('ring-1', 'ring-cyan-500');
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
  };

  return (
    <section
      className={`relative w-full min-h-[72vh] flex items-center justify-center overflow-hidden bg-[#090909] ${className}`}
      role="region"
      aria-label="Monochrome CTA visual system"
    >
      {/* Monochromatic tonal background grid */}
      <div className="absolute inset-0 overflow-hidden z-0 pointer-events-none">
        <div
          className="absolute inset-0 bg-[linear-gradient(to_right,#0f0f0f_50%,#090909_50%)] opacity-80"
        />
        {/* Vertical tonal bands */}
        <div className="absolute left-1/4 top-0 bottom-0 w-[1px] bg-white/10" />
        <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-white/6" />
        <div className="absolute left-3/4 top-0 bottom-0 w-[1px] bg-white/10" />
        <div className="absolute top-1/4 left-0 right-0 h-[1px] bg-white/10" />
        <div className="absolute top-3/4 left-0 right-0 h-[1px] bg-white/6" />
      </div>

      <div
        ref={cardRef}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        className="relative z-10 w-[700px] max-w-[90vw] p-6 md:p-20 border border-white/14 bg-white/4 rounded-none shadow-[0_40px_80px_-20px_rgba(0,0,0,0.7)]"
        style={{
          transition: reducedMotion.current ? 'none' : 'transform 0.5s cubic-bezier(0.23, 1, 0.32, 1)',
        }}
      >
        {/* Top-left: tonal index (rotated) */}
        <div className="absolute top-8 left-8 z-10">
          <div
            className="inline-block px-3 py-1 border border-white/20 bg-white/5 text-[10px] font-bold tracking-widest text-white uppercase"
            style={{ transform: 'rotate(-8deg)', transformOrigin: 'left top' }}
          >
            MONOCHROME SYSTEM · 017
          </div>
        </div>

        {/* Asymmetric headline blocks */}
        <div className="mt-12 mb-10">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex-1 pl-2 border-l-4 border-l-cyan-500">
              <h2
                className="text-3xl md:text-5xl font-black tracking-tighter text-white leading-none"
                style={{
                  transform: 'rotate(-1deg)',
                  transformOrigin: 'left center',
                }}
              >
                Monochrome{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-white">
                  visual
                </span>{' '}
                system
              </h2>
            </div>
            <div className="flex-1 text-right hidden md:block">
              <p className="text-xs md:text-sm tracking-[0.4em] text-white/40 uppercase">
                Tonal hierarchy
              </p>
              <p className="text-[11px] md:text-[13px] font-mono text-white/30 tracking-widest">
                Grayscale tonal scale<br />
                Swiss asymmetric grid<br />
                Cyan accent point
              </p>
            </div>
          </div>
          <p className="mt-6 text-sm md:text-base text-white/45 tracking-widest uppercase max-w-[50ch] leading-relaxed">
            Single-hue tonal system · Magnetic cursor · Swiss grid layout · 60fps spring interaction
          </p>
        </div>

        {/* Trigger button */}
        <div className="pt-10 border-t border-t-white/10 flex items-center gap-4">
          <button
            ref={triggerRef}
            onMouseEnter={handleEnter}
            onMouseLeave={handleLeave}
            onClick={handleClick}
            onKeyDown={handleKeyDown}
            tabIndex={0}
            type="button"
            className="shrink-0 px-9 py-4 rounded-none border border-white bg-white text-black font-bold text-xs tracking-[0.5em] uppercase shadow-[0_16px_32px_-8px_rgba(0,0,0,0.5)] transition-all duration-300 focus:outline-none focus:ring-1 focus:ring-cyan-500"
            style={{
              transition: reducedMotion.current ? 'none' : 'transform 0.1s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {label}
          </button>

          {armed && (
            <span className="text-[10px] font-mono text-cyan-400/70 tracking-widest uppercase animate-pulse">
              armed
            </span>
          )}
        </div>

        {/* Bottom-right: tonal accent squares (asymmetric cluster) */}
        <div className="absolute bottom-8 right-8 flex flex-col gap-2">
          {[0.4, 0.7, 1].map((scale, i) => (
            <div
              key={i}
              className="w-4 h-4 bg-white rounded-none"
              style={{
                opacity: `${0.15 + i * 0.25}`,
                transform: `scale(${scale}) rotate(${i * 5}deg)`,
                transition: reducedMotion.current ? 'none' : 'all 0.5s ease',
                background:
                  i === 0
                    ? 'white'
                    : i === 1
                    ? 'rgba(255,255,255,0.6)'
                    : 'rgba(0,180,255,0.5)',
              }}
            />
          ))}
        </div>
      </div>

      <p className="absolute bottom-6 left-1/2 -translate-x-1/2 text-[10px] tracking-widest text-white/30 uppercase">
        Monochrome visual system &nbsp;•&nbsp; magnetic cursor &nbsp;•&nbsp; Swiss grid
      </p>
    </section>
  );
};

export default MonochromeCTA;
