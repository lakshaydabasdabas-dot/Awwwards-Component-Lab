// GOD-LEVEL COMPONENT - COMP-153 High-Fashion Editorial (High-Fashion Editorial)
// Zero-prop standalone mount. SVG turbulence/gooey displacement filter, magnetic cursor,
// kinetic typography, high-fashion editorial aesthetic, prefers-reduced-motion support.

import { useRef, useEffect, useState } from 'react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

interface HighFashionEditorialProps {
  className?: string;
}

// <----INSERT YOUR GALLERY ITEMS----->
const EDITORIAL_LOOKS = [
  { id: '01', title: 'SCULPTED ORGANZA', note: 'Bias-cut silk gazar · Milan Runway' },
  { id: '02', title: 'LIQUID TAILORING', note: 'Double-faced wool · Paris Atelier' },
  { id: '03', title: 'OBSIDIAN DRAPE', note: 'Matte crepe & satin · Season 01' },
  { id: '04', title: 'CHROME PLEAT', note: 'Metallic bonded jersey · Archive' },
];

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const COMP153HighFashionEditorialGod = ({ className }: HighFashionEditorialProps) => {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const containerRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'ready' | 'error'>('ready');
  const [activeLook, setActiveLook] = useState(0);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(EDITORIAL_LOOKS.length - 1, Math.floor(scrollProgress * EDITORIAL_LOOKS.length));
    setActiveLook(idx);
    if (!reducedMotion) {
      setMousePos({
        x: (scrollProgress - 0.5) * 1.4,
        y: Math.sin(scrollProgress * Math.PI * 2) * 0.65,
      });
    }
  }, [isScrollMode, scrollProgress, reducedMotion]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      setMousePos({
        x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
        y: -((e.clientY - rect.top) / rect.height) * 2 + 1,
      });
    };

    const handleTouchMove = (e: TouchEvent) => {
      const rect = el.getBoundingClientRect();
      const t = e.touches[0];
      if (!rect.width || !rect.height || !t) return;
      setMousePos({
        x: ((t.clientX - rect.left) / rect.width) * 2 - 1,
        y: -((t.clientY - rect.top) / rect.height) * 2 + 1,
      });
    };

    el.addEventListener('mousemove', handleMouseMove);
    el.addEventListener('touchmove', handleTouchMove, { passive: true });
    return () => {
      el.removeEventListener('mousemove', handleMouseMove);
      el.removeEventListener('touchmove', handleTouchMove);
    };
  }, []);

  if (state === 'error') {
    return (
      <section className="relative w-full min-h-[500px] bg-[#0b090e] flex items-center justify-center text-white p-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tighter mb-2">Editorial Unavailable</h2>
          <p className="text-white/60 tracking-wide">SVG filter context could not be initialized.</p>
          <button
            onClick={() => setState('ready')}
            className="mt-4 inline-block px-6 py-2 bg-[#f5efe6] text-[#0b090e] text-sm font-bold uppercase tracking-widest hover:bg-white transition-colors"
          >
            Retry
          </button>
        </div>
      </section>
    );
  }

  const currentLook = EDITORIAL_LOOKS[activeLook];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#0b090e]' : 'relative w-full'}
    >
    <section
      className={`${
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full bg-[#0b090e] text-[#f5efe6] overflow-hidden focus:outline-none'
          : 'relative w-full min-h-[700px] bg-[#0b090e] text-[#f5efe6] overflow-hidden focus:outline-none'
      } ${className || ''}`}
      ref={containerRef}
      role="region"
      aria-label="High-fashion editorial lookbook"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          setActiveLook((i) => (i + 1) % EDITORIAL_LOOKS.length);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          setActiveLook((i) => (i - 1 + EDITORIAL_LOOKS.length) % EDITORIAL_LOOKS.length);
        }
      }}
    >
      {/* Real JSX SVG displacement & gooey filter definitions */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="gooey" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7" result="gooey" />
            <feComposite in="SourceGraphic" in2="gooey" operator="atop" />
          </filter>
          <filter id="turbulence" x="-50%" y="-50%" width="200%" height="200%">
            <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="10" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      {/* Background displacement layer */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute inset-0"
          style={{ background: 'radial-gradient(circle at 50% 45%, rgba(231, 184, 168, 0.14) 0%, rgba(34, 25, 40, 0.45) 45%, rgba(11, 9, 14, 1) 100%)' }}
        />
        <div
          className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-rose-300/10"
          style={{
            filter: reducedMotion ? 'none' : 'url(#turbulence)',
            transform: reducedMotion ? 'none' : `translate(${mousePos.x * -16}px, ${mousePos.y * -16}px)`,
          }}
        />
        <div
          className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-amber-200/10"
          style={{
            filter: reducedMotion ? 'none' : 'url(#turbulence)',
            transform: reducedMotion ? 'none' : `translate(${mousePos.x * 16}px, ${mousePos.y * 16}px)`,
          }}
        />
      </div>

      {/* Editorial content layout */}
      <div className={`relative z-10 p-8 md:p-12 flex flex-col justify-between ${isScrollMode ? 'h-full' : 'min-h-[700px]'}`}>
        {/* Top - asymmetric masthead */}
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="w-28 md:w-44 h-[1px] bg-white/30" />
            <span className="text-[11px] font-mono tracking-[0.35em] uppercase text-[#e7b8a8]">
              {isScrollMode
                ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · LOOK ${currentLook.id}`
                : 'MAISON NOIR · EDITION 01'}
            </span>
          </div>
          <div className="flex gap-2">
            <div className="w-8 h-8 border border-white/20 flex items-center justify-center text-[10px] font-mono rotate-6">A/W</div>
            <div className="w-8 h-8 border border-[#e7b8a8]/40 flex items-center justify-center text-[10px] font-mono -rotate-6 text-[#e7b8a8]">25</div>
          </div>
        </div>

        {/* Main stage - headline + interactive look plates */}
        <div className="my-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 relative">
            <div className="w-48 h-[1px] bg-white/15 mb-6" />

            <h1
              className="text-6xl md:text-8xl lg:text-9xl font-black text-[#f5efe6] tracking-tighter leading-[0.84] italic mb-6"
              style={
                reducedMotion
                  ? undefined
                  : {
                      transform: `translate(${mousePos.x * 14}px, ${mousePos.y * 10}px) rotate(${mousePos.x * 1.2}deg)`,
                      transition: 'transform 0.14s ease-out',
                    }
              }
            >
              HAUTE
              <br />
              COUTURE
            </h1>

            <p className="text-xs md:text-sm text-[#e7b8a8] tracking-[0.3em] uppercase font-medium max-w-lg">
              HIGH-FASHION EDITORIAL · LOOKBOOK COMMERCE · {currentLook.title}
            </p>
            <p className="mt-2 text-xs font-mono text-white/65 tracking-wider">
              {currentLook.note}
            </p>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            {EDITORIAL_LOOKS.map((look, i) => {
              const isSelected = i === activeLook;
              return (
                <button
                  key={look.id}
                  onClick={() => setActiveLook(i)}
                  aria-pressed={isSelected}
                  className={`p-5 text-left border transition-all duration-200 ${
                    isSelected
                      ? 'border-[#e7b8a8] bg-[#e7b8a8]/15 text-white'
                      : 'border-white/15 bg-white/5 text-white/70 hover:border-white/35 hover:text-white'
                  }`}
                  style={
                    reducedMotion
                      ? undefined
                      : { transform: `translate(${mousePos.x * (i + 1) * 3}px, ${mousePos.y * (i + 1) * 3}px)` }
                  }
                >
                  <div className="text-[10px] font-mono tracking-widest uppercase text-[#e7b8a8]">
                    LOOK {look.id}
                  </div>
                  <div className="mt-2 text-xs font-bold tracking-wider uppercase">{look.title}</div>
                  <div className="mt-1 text-[11px] text-white/55 leading-snug">{look.note}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom - editorial details */}
        <div className="flex justify-between items-end border-t border-white/10 pt-6">
          <div className="max-w-md">
            <p className="text-xs text-white/60 tracking-widest leading-relaxed uppercase">
              Asymmetric displacement · SVG turbulence · Magnetic cursor · Gooey filter
            </p>
          </div>
          <div className="text-right">
            <div className="text-2xl md:text-3xl font-bold text-[#f5efe6] tracking-tighter font-mono">{currentLook.id}</div>
            <p className="text-[10px] text-[#e7b8a8] tracking-widest uppercase">LOOK</p>
          </div>
        </div>
      </div>
    </section>
    </div>
  );
};

export default COMP153HighFashionEditorialGod;
