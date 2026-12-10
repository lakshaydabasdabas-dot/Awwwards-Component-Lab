import React, { useEffect, useRef, useState } from 'react';
import { useInteractionMode } from '../../lib/interaction/modeContext';

// <----INSERT YOUR GALLERY ITEMS----->
const SYSTEMS = [
  { hue: 0, name: 'SYSTEM 0', role: 'Vermilion Pulse', pattern: '45deg' },
  { hue: 90, name: 'SYSTEM 90', role: 'Chartreuse Grid', pattern: '-45deg' },
  { hue: 180, name: 'SYSTEM 180', role: 'Cyan Refraction', pattern: '60deg' },
  { hue: 270, name: 'SYSTEM 270', role: 'Violet Density', pattern: '30deg' },
  { hue: 24, name: 'SYSTEM 24', role: 'Terracotta Grain', pattern: '-30deg' },
  { hue: 215, name: 'SYSTEM 215', role: 'Cobalt Strata', pattern: '15deg' },
];

// <----INSERT YOUR GALLERY ITEMS----->
export function COMP_087_MaximalistGallery({
  className = '',
}: { className?: string } = {}): React.ReactElement {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';

  const outerRef = useRef<HTMLElement>(null);
  const railViewportRef = useRef<HTMLDivElement>(null);
  const railTrackRef = useRef<HTMLDivElement>(null);
  const prevProgressRef = useRef(0);
  const velBoostRef = useRef(0);

  const [activeIdx, setActiveIdx] = useState(0);
  const [distortScale, setDistortScale] = useState(14);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [scrollVelocity, setScrollVelocity] = useState(0);
  const [maxTrackShift, setMaxTrackShift] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mql.matches);
    const onChange = () => setReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!isScrollMode) {
      setScrollProgress(0);
      setScrollVelocity(0);
      prevProgressRef.current = 0;
      velBoostRef.current = 0;
      return undefined;
    }
    const vp = railViewportRef.current;
    const track = railTrackRef.current;
    if (!vp || !track) return undefined;
    const measure = () => {
      setMaxTrackShift(Math.max(0, track.scrollWidth - vp.clientWidth));
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(vp);
    ro?.observe(track);
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [isScrollMode]);

  useEffect(() => {
    if (!isScrollMode) return undefined;
    const el = outerRef.current;
    if (!el) return undefined;

    const findScroller = (): HTMLElement | null => {
      const explicit = el.closest<HTMLElement>('[data-showcase-scroll-stage="true"]');
      if (explicit) return explicit;
      let cur = el.parentElement;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        const oy = window.getComputedStyle(cur).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && cur.scrollHeight > cur.clientHeight + 2) {
          return cur;
        }
        cur = cur.parentElement;
      }
      return null;
    };

    const scroller = findScroller();
    let wheelProgress = 0;
    let rafId = 0;
    let disposed = false;

    const decayVelocity = () => {
      if (disposed) return;
      velBoostRef.current *= 0.86;
      if (velBoostRef.current <= 0.25) {
        velBoostRef.current = 0;
        setScrollVelocity(0);
        rafId = 0;
        return;
      }
      setScrollVelocity(velBoostRef.current);
      rafId = requestAnimationFrame(decayVelocity);
    };

    const applyProgress = (next: number) => {
      const clamped = Math.max(0, Math.min(1, next));
      const delta = Math.abs(clamped - prevProgressRef.current);
      prevProgressRef.current = clamped;
      setScrollProgress(clamped);

      const nextIdx = Math.min(SYSTEMS.length - 1, Math.floor(clamped * SYSTEMS.length));
      setActiveIdx((prev) => (prev === nextIdx ? prev : nextIdx));

      if (!reducedMotion && delta > 0.0004) {
        velBoostRef.current = Math.min(18, velBoostRef.current + delta * 260);
        setScrollVelocity(velBoostRef.current);
        if (!rafId) rafId = requestAnimationFrame(decayVelocity);
      }
    };

    const readScroll = () => {
      const docEl = document.scrollingElement || document.documentElement;
      if (scroller) {
        const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
        if (max > 2) {
          const p = scroller.scrollTop / max;
          wheelProgress = p;
          applyProgress(p);
          return;
        }
      }
      const wMax = Math.max(0, docEl.scrollHeight - window.innerHeight);
      if (wMax > 2) {
        const p = (window.scrollY || docEl.scrollTop || 0) / wMax;
        wheelProgress = p;
        applyProgress(p);
      }
    };

    const onWheel = (e: WheelEvent) => {
      const docEl = document.scrollingElement || document.documentElement;
      const sMax = scroller ? Math.max(0, scroller.scrollHeight - scroller.clientHeight) : 0;
      const wMax = Math.max(0, docEl.scrollHeight - window.innerHeight);
      if (sMax <= 2 && wMax <= 2) {
        wheelProgress = Math.max(0, Math.min(1, wheelProgress + e.deltaY / 900));
        applyProgress(wheelProgress);
      } else {
        readScroll();
      }
    };

    scroller?.addEventListener('scroll', readScroll, { passive: true });
    window.addEventListener('scroll', readScroll, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('resize', readScroll, { passive: true });
    readScroll();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      scroller?.removeEventListener('scroll', readScroll);
      window.removeEventListener('scroll', readScroll);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', readScroll);
    };
  }, [isScrollMode, reducedMotion]);

  const activeSystem = SYSTEMS[activeIdx];
  const scrollPct = Math.round(scrollProgress * 100);
  const effectiveDistort = reducedMotion
    ? 0
    : isScrollMode
      ? Math.round(distortScale + Math.sin(scrollProgress * Math.PI * 2) * 6 + scrollVelocity)
      : distortScale;

  return (
    <section
      ref={outerRef}
      className={
        isScrollMode
          ? `relative min-h-[250vh] w-full overflow-x-clip bg-[#f6f1e7] text-[#1a1715] ${className}`
          : `relative min-h-[700px] w-full overflow-hidden bg-[#f6f1e7] text-[#1a1715] flex flex-col ${className}`
      }
      role="region"
      aria-label="Maximalist visual systems gallery"
      data-preview-ready="true"
      tabIndex={-1}
    >
      <div
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip overflow-y-hidden flex flex-col justify-between p-5 md:p-10'
            : 'relative flex-1 w-full flex flex-col justify-between p-6 md:p-10'
        }
      >
        {/* Inline SVG turbulence distortion filter + textured backdrop */}
        <svg
          className="absolute inset-0 w-full h-full block opacity-[0.22] pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <filter id="wobble-087" x="-15%" y="-15%" width="130%" height="130%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.008"
                numOctaves="3"
                result="noise"
                seed={42}
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="noise"
                scale={effectiveDistort}
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
            <pattern
              id="grid-087"
              width="48"
              height="48"
              patternUnits="userSpaceOnUse"
              patternTransform={
                isScrollMode && !reducedMotion
                  ? `translate(${-scrollProgress * 64} ${scrollProgress * 28})`
                  : undefined
              }
            >
              <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#8b2635" strokeWidth="1" strokeOpacity="0.45" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid-087)" filter="url(#wobble-087)" />
        </svg>

        {/* Top Display Header & Active System Inspector */}
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-2">
              <div className="text-xs font-mono text-[#8b2635] tracking-[0.24em] uppercase font-bold">
                [ GALLERY · 087 · MAXIMALIST WARM BONE ]
              </div>
              {isScrollMode && (
                <div className="flex items-center gap-2 px-2.5 py-0.5 rounded-full border border-[#8b2635]/40 bg-[#f6f1e7]/90 font-mono text-[11px] font-bold tracking-[0.18em] uppercase text-[#8b2635]">
                  <span>SCROLL · {String(scrollPct).padStart(2, '0')}%</span>
                  <span className="w-14 h-[2px] bg-[#8b2635]/20 overflow-hidden" aria-hidden="true">
                    <span
                      className="block h-full bg-[#8b2635] origin-left"
                      style={{ transform: `scaleX(${scrollProgress})` }}
                    />
                  </span>
                  <span className="text-[#1a1715]">
                    0{activeIdx + 1}/0{SYSTEMS.length}
                  </span>
                </div>
              )}
            </div>
            <h2
              className="text-[clamp(2rem,5.2vw,4.25rem)] font-black tracking-tighter text-[#1a1715] italic leading-[0.95]"
              style={{ fontVariationSettings: `'wght' 950` }}
            >
              MAXIMALIST <span className="text-[#8b2635]">VISUALS</span>
            </h2>
            <p className="mt-2 text-[#1a1715]/75 text-sm md:text-base tracking-wide max-w-xl">
              Saturated color fields &bull; layered pattern systems &bull; SVG <code className="font-mono text-[#8b2635]">feTurbulence</code> distortion
            </p>
          </div>

          {/* Distortion Control */}
          <div className="flex items-center gap-2 bg-[#f6f1e7]/90 border-2 border-[#8b2635]/30 rounded-xl px-4 py-2.5 shadow-sm self-start md:self-auto">
            <span className="font-mono text-xs uppercase tracking-widest text-[#8b2635] font-bold">
              Active: {activeSystem.name}
            </span>
            <span className="text-[#1a1715]/30">|</span>
            <button
              type="button"
              onClick={() => setDistortScale((s) => (s === 14 ? 28 : 14))}
              className="font-mono text-xs uppercase tracking-wider px-2.5 py-1 rounded bg-[#8b2635] text-[#f6f1e7] hover:bg-[#1a1715] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]"
            >
              Warp: {effectiveDistort}px
            </button>
          </div>
        </div>

        {/* Framed Maximalist Collage — horizontal scrubbed reel in Scroll mode, 2/3-col grid otherwise */}
        <div className="relative z-10 my-auto w-full max-w-5xl mx-auto rounded-[2rem] border-4 border-[#8b2635]/35 bg-[#f6f1e7]/65 p-4 md:p-6 shadow-[0_28px_60px_rgba(139,38,53,0.12)]">
          {isScrollMode ? (
            <div ref={railViewportRef} className="w-full overflow-hidden py-3">
              <div
                ref={railTrackRef}
                className="flex items-center gap-5 w-max px-1 will-change-transform"
                style={{ transform: `translate3d(${-scrollProgress * maxTrackShift}px, 0, 0)` }}
                role="tablist"
                aria-label="Color systems"
              >
                {SYSTEMS.map((sys, idx) => {
                  const itemNorm = SYSTEMS.length > 1 ? idx / (SYSTEMS.length - 1) : 0;
                  const delta = scrollProgress - itemNorm;
                  const staggerY = reducedMotion ? 0 : (idx % 2 === 0 ? -1 : 1) * Math.sin(scrollProgress * Math.PI * 2 + idx) * 12;
                  const tiltDeg = reducedMotion ? 0 : Math.max(-4, Math.min(4, delta * 7));
                  return (
                    <div
                      key={sys.name}
                      className="w-[225px] sm:w-[260px] md:w-[290px] shrink-0"
                      style={{
                        transform: reducedMotion
                          ? 'none'
                          : `translate3d(0, ${staggerY}px, 0) rotate(${tiltDeg}deg)`,
                      }}
                    >
                      <MaxPanel
                        hue={sys.hue}
                        roleLabel={sys.role}
                        angle={sys.pattern}
                        active={idx === activeIdx}
                        reducedMotion={reducedMotion}
                        distortFilter={idx === activeIdx && !reducedMotion}
                        onSelect={() => setActiveIdx(idx)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div
              className="grid grid-cols-2 md:grid-cols-3 gap-4"
              role="tablist"
              aria-label="Color systems"
            >
              {SYSTEMS.map((sys, idx) => (
                <MaxPanel
                  key={sys.name}
                  hue={sys.hue}
                  roleLabel={sys.role}
                  angle={sys.pattern}
                  active={idx === activeIdx}
                  reducedMotion={reducedMotion}
                  distortFilter={idx === activeIdx && !reducedMotion}
                  onSelect={() => setActiveIdx(idx)}
                />
              ))}
            </div>
          )}

          {/* Center decorative harmonic disc */}
          <div
            className="pointer-events-none hidden md:flex items-center justify-center absolute top-1/2 left-1/2 w-24 h-24 rounded-full border-2 border-[#8b2635]/50 bg-[#f6f1e7]/55 backdrop-blur-[1px] mix-blend-multiply"
            style={{
              transform: `translate(-50%, -50%) rotate(${isScrollMode && !reducedMotion ? scrollProgress * 360 : 0}deg)`,
            }}
            aria-hidden="true"
          >
            <span className="font-mono text-[0.68rem] font-bold tracking-widest text-[#8b2635]">
              {activeSystem.hue}°
            </span>
          </div>
        </div>

        <p className="sr-only" aria-live="polite">
          Selected {activeSystem.name}: {activeSystem.role}.
        </p>
      </div>
    </section>
  );
}

export default COMP_087_MaximalistGallery;

// <----INSERT YOUR GALLERY ITEMS----->
function MaxPanel({
  hue,
  roleLabel,
  angle,
  active,
  reducedMotion,
  distortFilter,
  onSelect,
}: {
  hue: number;
  roleLabel: string;
  angle: string;
  active: boolean;
  reducedMotion: boolean;
  distortFilter: boolean;
  onSelect: () => void;
}) {
  const baseHue = hue % 360;
  const style = {
    '--bg': `hsl(${baseHue}, 70%, 91%)`,
    '--ink': `hsl(${baseHue}, 62%, 18%)`,
    '--accent': `hsl(${baseHue}, 58%, 42%)`,
  } as React.CSSProperties;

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
    <div
      onPointerMove={handleStageCursorMove}
      onPointerLeave={handleStageCursorLeave}
      style={style}
      className={`relative min-h-[168px] rounded-2xl overflow-hidden transition-all duration-200 ${
        active
          ? 'ring-4 ring-[#8b2635] shadow-[0_20px_40px_rgba(26,23,21,0.16)] -translate-y-0.5'
          : 'border border-white/80 shadow-[0_12px_28px_rgba(26,23,21,0.08)] hover:-translate-y-0.5'
      }`}
    >
      <div
        className="absolute inset-0 bg-[var(--bg)]"
        style={{ filter: distortFilter ? 'url(#wobble-087)' : 'none' }}
      />
      {/* Diagonal stripe texture via repeating-linear-gradient */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `repeating-linear-gradient(${angle}, transparent, transparent 3px, rgba(0,0,0,0.045) 3px, rgba(0,0,0,0.045) 6px)`,
        }}
      />
      <div className="relative z-10 h-full flex flex-col justify-between p-4 md:p-5">
        <div className="flex items-center justify-between">
          <div className="h-1.5 w-8 rounded bg-[var(--accent)]" />
          <span className="font-mono text-[0.65rem] font-bold uppercase tracking-widest text-[var(--ink)]/70">
            HUE {baseHue}°
          </span>
        </div>

        <div className="my-2">
          <div className="text-[clamp(1.05rem,1.9vw,1.45rem)] font-black text-[var(--ink)] leading-tight">
            SYSTEM{' '}
            <span className="text-[var(--accent)] italic" style={{ fontVariationSettings: `'wght' 950` }}>
              {baseHue}
            </span>
          </div>
          <div className="text-xs font-medium text-[var(--ink)]/75 mt-0.5">
            {roleLabel}
          </div>
        </div>

        <button
          type="button"
          role="tab"
          aria-selected={active}
          onClick={onSelect}
          className="inline-flex items-center justify-between gap-2 w-full rounded-md bg-[var(--ink)] text-[var(--bg)] font-semibold text-xs px-3.5 py-2 uppercase tracking-wider hover:opacity-90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635] cursor-pointer"
          style={{ transition: reducedMotion ? 'none' : 'transform 0.2s ease, opacity 0.2s ease' }}
        >
          <span>{active ? 'Active System' : 'Enter'}</span>
          <span aria-hidden="true">{active ? '●' : '▸'}</span>
        </button>
      </div>
    </div>
  );
}
