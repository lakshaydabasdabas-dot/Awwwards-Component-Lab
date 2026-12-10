import React, { useCallback, useEffect, useRef, useState } from 'react';

/**
 * COMP-116 — Asymmetric CTA (God-Level)
 *
 * Awwwards-caliber asymmetric composition:
 *  • Asymmetric clip-path magazine composition (Swiss / high-fashion)
 *  • Magnetic cursor physics with spring 60fps rAF micro-interactions
 *  • Diagonal split layout with overlapping typography blocks
 *  • Hover: element tilts, shifts, and reveals secondary trigger
 *  • Keyboard: Enter / Space to activate
 *  • prefers-reduced-motion: disables tilt/transform animations
 *  • Zero props — mounts standalone
 */

interface AsymmetricCTAProps {
  className?: string;
  label?: string;
}

// <----INSERT YOUR BUTTON / CTA DESIGN----->
const AsymmetricCTA: React.FC<AsymmetricCTAProps> = ({
  className = '',
  label = 'OVERRIDE PROTOCOL',
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const rafRef = useRef<number>(0);
  const timeoutRef = useRef<number | null>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const [armed, setArmed] = useState(false);
  const [clicked, setClicked] = useState(false);
  const clickedRef = useRef(false);
  clickedRef.current = clicked;
  const reducedMotion = useRef(
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      mouseRef.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  const applyMagneticTilt = useCallback(() => {
    if (!cardRef.current || reducedMotion.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = mouseRef.current.x - cx;
    const dy = mouseRef.current.y - cy;
    const dist = Math.hypot(dx, dy);

    if (dist < 220 && dist > 2 && !reducedMotion.current) {
      const force = (220 - dist) / 220;
      const moveX = (dx / dist) * force * 20;
      const moveY = (dy / dist) * force * 20;
      const rotateX = (dy / rect.height) * -8;
      const rotateY = (dx / rect.width) * 8;
      cardRef.current.style.transform = `translate(${moveX}px, ${moveY}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(${1 + force * 0.03})`;
      cardRef.current.style.transition = 'none';
    } else {
      cardRef.current.style.transform = clickedRef.current
        ? 'scale(0.96)'
        : 'translate(0,0) rotateX(0deg) rotateY(0deg) scale(1)';
      cardRef.current.style.transition = 'transform 0.4s cubic-bezier(0.23, 1, 0.32, 1)';
    }
  }, []);

  useEffect(() => {
    if (reducedMotion.current) return;
    const loop = () => {
      applyMagneticTilt();
      rafRef.current = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(rafRef.current);
  }, [applyMagneticTilt]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  const handleEnter = () => {
    setArmed(true);
    if (!reducedMotion.current && triggerRef.current) {
      triggerRef.current.classList.add('ring-2', 'ring-white/40');
    }
  };

  const handleLeave = () => {
    setArmed(false);
    triggerRef.current?.classList.remove('ring-2', 'ring-white/40');
    if (!clicked && !reducedMotion.current && triggerRef.current) {
      triggerRef.current.style.transform = 'translate(0,0) scale(1)';
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setClicked(true);
    if (triggerRef.current && !reducedMotion.current) {
      triggerRef.current.style.transform = 'scale(0.94)';
    }
    if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(() => {
      setClicked(false);
      if (triggerRef.current && !reducedMotion.current) {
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
      className={`relative w-full min-h-[74vh] flex flex-col items-center justify-center py-14 px-4 overflow-hidden bg-[#0a0a0b] ${className}`}
      role="region"
      aria-label="Asymmetric CTA composition"
    >
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div
          className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-[#1a1a1e] to-transparent opacity-60"
        />
        <div
          className="absolute bottom-0 right-0 w-3/4 h-1/3 bg-gradient-to-t from-[#0d0d10] to-transparent opacity-40"
        />
        <div
          className="absolute top-1/3 left-0 w-full h-[1px] bg-white/10"
          style={{
            clipPath: 'polygon(0 0, 70% 0, 100% 100%, 30% 100%)',
            transform: 'skewY(-3deg)',
          }}
        />
      </div>

      <div
        ref={cardRef}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        className="relative z-10 w-[720px] max-w-[85vw] p-10 md:p-16 border border-white/15 bg-white/[0.04] backdrop-blur-md rounded-none shadow-2xl"
        style={{
          clipPath:
            'polygon(8% 0%, 100% 0%, 92% 100%, 0% 100%)',
          transition: reducedMotion.current ? 'none' : 'clip-path 0.6s cubic-bezier(0.23, 1, 0.32, 1)',
        }}
      >
        <div className="pl-4 mb-6">
          <div
            className="w-10 h-10 border border-white/30 rounded-none flex items-center justify-center text-[10px] font-bold tracking-widest text-white bg-black/40"
            style={{ transform: 'rotate(-6deg)' }}
          >
            01
          </div>
        </div>

        <div className="mb-10 pl-4 border-l-2 border-l-white/40">
          <h2
            className="text-4xl md:text-6xl font-black tracking-tighter text-white leading-tight italic"
            style={{
              transform: 'rotate(-1.5deg)',
              transformOrigin: 'left center',
            }}
          >
            Asymmetric{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-white">
              composition
            </span>
          </h2>
          <p className="mt-4 text-sm md:text-base text-white/70 tracking-widest uppercase leading-relaxed max-w-[45ch]">
            Magnetic cursor physics · clip-path composition · Swiss grid · 60fps spring micro-interactions
          </p>
        </div>

        <div className="flex flex-col gap-4 pt-6 pl-4">
          <button
            ref={triggerRef}
            onMouseEnter={handleEnter}
            onMouseLeave={handleLeave}
            onClick={handleClick}
            onKeyDown={handleKeyDown}
            tabIndex={0}
            type="button"
            className="w-full md:w-auto self-start px-8 py-4 rounded-none border border-white bg-white text-black font-bold text-sm tracking-widest uppercase shadow-[0_20px_40px_-10px_rgba(0,0,0,0.6)] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-cyan-400"
            style={{
              transition: reducedMotion.current ? 'none' : 'transform 0.1s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {label}
            <span className="ml-2 text-[10px] opacity-70" aria-hidden="true">→</span>
          </button>

          {armed && (
            <button
              onClick={handleClick}
              onKeyDown={handleKeyDown}
              tabIndex={0}
              type="button"
              className="self-start px-7 py-3.5 rounded-none border border-white/30 bg-white/5 text-white/85 text-xs font-medium tracking-widest uppercase hover:bg-white/10 transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-400"
              style={{
                opacity: armed ? 1 : 0,
                transform: armed ? 'translateY(0)' : 'translateY(8px)',
                transition: reducedMotion.current ? 'none' : 'all 0.4s cubic-bezier(0.23, 1, 0.32, 1)',
              }}
            >
              OVERRIDE SECONDARY
            </button>
          )}
        </div>

        <div className="absolute bottom-8 right-12 flex gap-2 pointer-events-none" aria-hidden="true">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="w-3 h-3 rounded-full bg-cyan-400 shadow-[0_0_12px_rgba(0,150,255,0.6)]"
              style={{
                opacity: `${0.4 + i * 0.2}`,
                transform: `translate(${i * -6}px, ${i * -4}px) rotate(${i * 12}deg)`,
                transition: reducedMotion.current ? 'none' : 'all 0.5s ease',
              }}
            />
          ))}
        </div>
      </div>

      <p className="relative z-10 mt-6 md:mt-0 md:absolute md:bottom-6 md:left-1/2 md:-translate-x-1/2 text-[10px] tracking-widest text-white/65 uppercase">
        Asymmetric composition &nbsp;•&nbsp; magnetic cursor &nbsp;•&nbsp; clip-path
      </p>
    </section>
  );
};

export default AsymmetricCTA;
