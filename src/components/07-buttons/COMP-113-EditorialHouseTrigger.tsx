import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

/**
 * COMP-113 — EditorialHouseTrigger
 * Category: 07-buttons · High-fashion editorial
 *
 * Editorial Bone / Burgundy art-directed world (#F6F1E7 / #8B2635).
 * A full-stage high-fashion editorial lookbook trigger with variable-width optical
 * typography, clip-path mask reveal, kinetic gold-burgundy rule (via direct ref
 * transform without 60fps React re-renders), and interactive atelier collection switcher.
 */

interface COMP_113_Props {
  label?: string;
  onPress?: () => void;
  className?: string;
}

// <----INSERT YOUR CARD DESIGN----->
const LOOKBOOK_EDITIONS = [
  { id: 'aw26', name: 'AUTUMN / WINTER XXVI', note: 'Structured wool, raw silk & burgundy pigment.' },
  { id: 'atelier', name: 'ATELIER ARCHIVE IV', note: 'Bias-cut silhouettes calibrated on an editorial grid.' },
  { id: 'objet', name: 'OBJET MONOLITH', note: 'Brushed brass hairlines & unbleached linen rag.' },
];

// <----INSERT YOUR BUTTON / CTA DESIGN----->
export function COMP_113_EditorialHouseTrigger({
  label = 'MAISON',
  onPress,
  className = '',
}: COMP_113_Props = {}) {
  const ruleRef = useRef<HTMLDivElement>(null);
  const onPressRef = useRef(onPress);
  const isPressedRef = useRef(false);
  const reducedRef = useRef(false);

  const [isPressed, setIsPressed] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [editionIdx, setEditionIdx] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    onPressRef.current = onPress;
  }, [onPress]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      reducedRef.current = mq.matches;
      setPrefersReducedMotion(mq.matches);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Smooth kinetic drift applied directly to ruleRef (zero 60fps state updates).
  useEffect(() => {
    let disposed = false;
    let rafId = 0;
    const start = performance.now();

    const animate = (now: number) => {
      if (disposed) return;
      const el = ruleRef.current;
      if (el) {
        const t = (now - start) * 0.001;
        const offset = reducedRef.current || isPressedRef.current ? 0 : Math.sin(t * 0.9) * 14;
        el.style.transform = `translate3d(calc(-50% + ${offset.toFixed(2)}px), 0, 0)`;
      }
      if (!reducedRef.current) {
        rafId = requestAnimationFrame(animate);
      }
    };

    rafId = requestAnimationFrame(animate);
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion]);

  const handlePress = useCallback(() => {
    isPressedRef.current = true;
    setIsPressed(true);
    setEditionIdx((i) => (i + 1) % LOOKBOOK_EDITIONS.length);
    onPressRef.current?.();
  }, []);

  const handleRelease = useCallback(() => {
    isPressedRef.current = false;
    setIsPressed(false);
  }, []);

  const edition = LOOKBOOK_EDITIONS[editionIdx];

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
    <section
      onPointerMove={handleStageCursorMove}
      onPointerLeave={handleStageCursorLeave}
      className={[
        'relative w-full min-h-[680px] rounded-[2rem] overflow-hidden border border-[#C9B9A8] bg-[#F6F1E7] text-[#352C26] px-8 py-10 md:px-14 md:py-14 flex flex-col justify-between',
        className,
      ]
        .join(' ')
        .trim()}
      data-component="COMP-113"
      role="region"
      aria-label="High-fashion editorial house trigger"
    >
      {/* Architectural Editorial Margin Guides & Atelier Crest SVG */}
      <div
        className="pointer-events-none absolute inset-6 border border-[#8B2635]/18"
        aria-hidden="true"
      />
      <svg
        className="pointer-events-none absolute inset-0 w-full h-full"
        viewBox="0 0 1200 680"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <circle
          cx="600"
          cy="340"
          r="210"
          fill="none"
          stroke="#8B2635"
          strokeOpacity="0.14"
          strokeWidth="1"
        />
        <circle
          cx="600"
          cy="340"
          r="260"
          fill="none"
          stroke="#8B2635"
          strokeOpacity="0.09"
          strokeWidth="1"
          strokeDasharray="4 8"
        />
        <line x1="600" y1="70" x2="600" y2="175" stroke="#8B2635" strokeOpacity="0.16" strokeWidth="1" />
        <line x1="600" y1="505" x2="600" y2="610" stroke="#8B2635" strokeOpacity="0.16" strokeWidth="1" />
        <line x1="90" y1="340" x2="365" y2="340" stroke="#8B2635" strokeOpacity="0.12" strokeWidth="1" />
        <line x1="835" y1="340" x2="1110" y2="340" stroke="#8B2635" strokeOpacity="0.12" strokeWidth="1" />
      </svg>

      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-[#8B2635]/20 pb-5">
        <div className="flex items-center gap-3">
          <span className="h-[1px] w-8 bg-[#8B2635]" aria-hidden="true" />
          <span className="font-mono text-xs uppercase tracking-[0.24em] text-[#8B2635]">
            MAISON 113 · PARIS / MILAN
          </span>
        </div>
        <div className="flex items-center gap-2">
          {LOOKBOOK_EDITIONS.map((ed, idx) => (
            <button
              key={ed.id}
              type="button"
              onClick={() => setEditionIdx(idx)}
              aria-pressed={editionIdx === idx}
              className="px-3 py-1 font-serif text-xs italic border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635]"
              style={{
                borderColor: editionIdx === idx ? '#8B2635' : 'rgba(139,38,53,0.28)',
                backgroundColor: editionIdx === idx ? '#8B2635' : 'transparent',
                color: editionIdx === idx ? '#F6F1E7' : '#8B2635',
              }}
            >
              0{idx + 1}
            </button>
          ))}
        </div>
      </header>

      {/* Center High-Fashion Sculptural Trigger */}
      <div className="relative z-10 my-auto flex flex-col items-center justify-center py-10 gap-8">
        <div
          data-preview-ready="true"
          data-reduced-motion={prefersReducedMotion ? 'true' : 'false'}
          role="button"
          tabIndex={0}
          aria-label={label}
          aria-pressed={isPressed}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => {
            setIsHovered(false);
            handleRelease();
          }}
          onPointerDown={handlePress}
          onPointerUp={handleRelease}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handlePress();
            }
          }}
          onKeyUp={handleRelease}
          className="relative inline-flex w-full max-w-[380px] h-[148px] items-center justify-center overflow-hidden cursor-pointer select-none border border-[#8B2635]/40 bg-[#F6F1E7] px-10 transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635]"
        >
          {/* Hover diagonal burgundy mask reveal */}
          <div
            className="pointer-events-none absolute inset-0 bg-[#8B2635]"
            style={{
              clipPath: isHovered || isPressed
                ? 'polygon(0 0, 100% 0, 100% 100%, 0% 100%)'
                : 'polygon(0 0, 0 0, 0 100%, 0% 100%)',
              transition: prefersReducedMotion ? 'none' : 'clip-path 0.45s cubic-bezier(0.23, 1, 0.32, 1)',
            }}
            aria-hidden="true"
          />

          {/* Kinetic drifting editorial hairline below wordmark (never bisects glyphs) */}
          <div
            ref={ruleRef}
            className="pointer-events-none absolute left-1/2 bottom-5 w-[56%] h-[1px]"
            style={{
              backgroundColor: isHovered || isPressed ? 'rgba(246,241,231,0.65)' : 'rgba(139,38,53,0.55)',
              transform: 'translate3d(-50%, 0, 0)',
            }}
            aria-hidden="true"
          />

          <span
            className="relative z-10 font-serif text-center uppercase select-none transition-all duration-300"
            style={{
              fontSize: 'clamp(1.6rem, 2.4vw, 2.35rem)',
              letterSpacing: isHovered ? '0.26em' : '0.16em',
              color: isHovered || isPressed ? '#F6F1E7' : '#2C221D',
              transform: isPressed ? 'scale(0.96)' : 'scale(1)',
            }}
          >
            {label}
          </span>
        </div>

        <div className="text-center max-w-md">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#8B2635]">
            {edition.name}
          </p>
          <p className="mt-2 font-serif italic text-base text-[#4B4439]">{edition.note}</p>
        </div>
      </div>

      <footer className="relative z-10 border-t border-[#8B2635]/20 pt-5 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[#5A4D44]">
        <span>Clip-path veil transition · optical serif tracking</span>
        <span>Press button to cycle edition</span>
      </footer>
    </section>
  );
}

export default COMP_113_EditorialHouseTrigger;
