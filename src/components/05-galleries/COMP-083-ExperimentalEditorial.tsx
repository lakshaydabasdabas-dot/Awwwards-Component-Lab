import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useInteractionMode } from '../../lib/interaction/modeContext';

export interface COMP083Props {
  /** Accessible label for screen readers. */
  ariaLabel?: string;
  /** Number of editorial cards. */
  count?: number;
  /** Distortion intensity for the SVG feTurbulence filter. */
  distortion?: number;
  /** When true, respects prefers-reduced-motion (freezes distortion). */
  reducedMotion?: boolean;
}

const DEFAULT_COUNT = 5;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const STORIES = [
  { k: 'ISSUE 01', v: 'The grid is a weapon.', ref: 'Editorial bone', plate: '01 / MANIFESTO' },
  { k: 'ISSUE 02', v: 'Type as image.', ref: 'Burgundy accent', plate: '02 / OPTICAL' },
  { k: 'ISSUE 03', v: 'White space speaks loudest.', ref: 'Experimental layout', plate: '03 / SILENCE' },
  { k: 'ISSUE 04', v: 'Break the column.', ref: 'feTurbulence distortion', plate: '04 / RUPTURE' },
  { k: 'ISSUE 05', v: 'Read against the grain.', ref: 'Clip-path masks', plate: '05 / ARCHIVE' },
];

/**
 * COMP-083 — Experimental Editorial
 * Palette: Editorial Bone (#F6F1E7) / Burgundy (#8B2635) / Ink (#1A1A1A)
 *
 * An experimental editorial gallery featuring inline SVG <feTurbulence> /
 * <feDisplacementMap> distortion, clip-path masks, kinetic 3D card tilt,
 * variable-width clamp() typography, full keyboard ARIA, and
 * prefers-reduced-motion. Mounts at frame 0.
 */
// <----INSERT YOUR GALLERY ITEMS----->
export function COMP083_ExperimentalEditorial({
  ariaLabel = 'Experimental editorial gallery',
  count = DEFAULT_COUNT,
  distortion = 0.015,
  reducedMotion = false,
}: COMP083Props): React.ReactElement {
  const outerRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const turbRef = useRef<SVGFETurbulenceElement>(null);
  const dispRef = useRef<SVGFEDisplacementMapElement>(null);
  const rafRef = useRef<number>(0);
  const timeRef = useRef(0);
  const mouseRef = useRef({ x: 0, y: 0 });
  const currentIndexRef = useRef(0);
  const scrollTargetRef = useRef(0);
  const scrollCurrentRef = useRef(0);
  const scrollVelRef = useRef(0);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const isScrollModeRef = useRef(isScrollMode);

  const visibleStories = useMemo(
    () => STORIES.slice(0, Math.max(1, Math.min(count, STORIES.length))),
    [count],
  );
  const safeCount = visibleStories.length;

  const [activeIndex, setActiveIndex] = useState(0);
  const [isReduced, setIsReduced] = useState(reducedMotion);
  const [scrollProgress, setScrollProgress] = useState(0);
  const distortionRef = useRef(distortion);
  const reducedRef = useRef(isReduced);

  useEffect(() => {
    distortionRef.current = distortion;
  }, [distortion]);

  useEffect(() => {
    reducedRef.current = isReduced;
  }, [isReduced]);

  useEffect(() => {
    if (activeIndex >= safeCount) {
      currentIndexRef.current = 0;
      setActiveIndex(0);
    }
  }, [activeIndex, safeCount]);

  const goToIndex = useCallback(
    (index: number) => {
      const next = ((index % safeCount) + safeCount) % safeCount;
      currentIndexRef.current = next;
      setActiveIndex(next);
    },
    [safeCount],
  );

  const goNext = useCallback(() => goToIndex(currentIndexRef.current + 1), [goToIndex]);
  const goPrev = useCallback(() => goToIndex(currentIndexRef.current - 1), [goToIndex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goToIndex(safeCount - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [safeCount, goNext, goPrev, goToIndex]);

  // prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    setIsReduced(reducedMotion || mql.matches);
    const handler = () => setIsReduced(reducedMotion || mql.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, [reducedMotion]);

  // Showcase Scroll mode listener
  useEffect(() => {
    isScrollModeRef.current = isScrollMode;
    if (!isScrollMode) {
      scrollTargetRef.current = 0;
      scrollCurrentRef.current = 0;
      scrollVelRef.current = 0;
      setScrollProgress(0);
      return;
    }

    const outerEl = outerRef.current;
    if (!outerEl || typeof window === 'undefined') return;

    const stage = outerEl.closest('[data-showcase-scroll-stage="true"]') as HTMLElement | null;
    let scrollEl: HTMLElement | null = stage;
    if (!scrollEl) {
      let cur = outerEl.parentElement;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        const oy = window.getComputedStyle(cur).overflowY;
        if (oy === 'auto' || oy === 'scroll') {
          scrollEl = cur;
          break;
        }
        cur = cur.parentElement;
      }
    }

    let wheelFallback = 0;
    let lastP = -1;

    const applyProgress = (rawP: number) => {
      const p = Math.min(1, Math.max(0, rawP));
      if (Math.abs(p - lastP) < 0.0005) return;
      const delta = lastP >= 0 ? p - lastP : 0;
      lastP = p;
      scrollTargetRef.current = p;
      scrollVelRef.current = Math.max(-1, Math.min(1, scrollVelRef.current + delta * 14));
      if (reducedRef.current) {
        scrollCurrentRef.current = p;
      }
      setScrollProgress(p);
      const nextIdx = Math.min(safeCount - 1, Math.floor(p * safeCount));
      currentIndexRef.current = nextIdx;
      setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx));
    };

    const readNativeProgress = (): number | null => {
      if (scrollEl && scrollEl.scrollHeight > scrollEl.clientHeight + 2) {
        return scrollEl.scrollTop / (scrollEl.scrollHeight - scrollEl.clientHeight);
      }
      const winMax = document.documentElement.scrollHeight - window.innerHeight;
      if (winMax > 2) {
        const rect = outerEl.getBoundingClientRect();
        const elScrollable = outerEl.offsetHeight - window.innerHeight;
        if (elScrollable > 2) {
          return -rect.top / elScrollable;
        }
        return window.scrollY / winMax;
      }
      return null;
    };

    const onScroll = () => {
      const nativeP = readNativeProgress();
      if (nativeP !== null) {
        wheelFallback = Math.min(1, Math.max(0, nativeP));
        applyProgress(nativeP);
      }
    };

    const onWheel = (e: WheelEvent) => {
      const nativeP = readNativeProgress();
      if (nativeP !== null) {
        applyProgress(nativeP);
      } else {
        wheelFallback = Math.min(1, Math.max(0, wheelFallback + e.deltaY / 1400));
        applyProgress(wheelFallback);
      }
    };

    onScroll();
    if (lastP < 0) applyProgress(0);

    scrollEl?.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    outerEl.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      scrollEl?.removeEventListener('scroll', onScroll);
      window.removeEventListener('scroll', onScroll);
      outerEl.removeEventListener('wheel', onWheel);
    };
  }, [isScrollMode, safeCount]);

  // Pointer tracking for distortion response
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      mouseRef.current = {
        x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        y: -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
      };
    };
    el.addEventListener('pointermove', onMove);
    return () => el.removeEventListener('pointermove', onMove);
  }, []);

  // Animate SVG feTurbulence / feDisplacementMap attributes directly without React re-renders
  useEffect(() => {
    let disposed = false;

    if (isReduced) {
      turbRef.current?.setAttribute('baseFrequency', '0.012 0.012');
      dispRef.current?.setAttribute('scale', '0');
      return undefined;
    }

    const draw = () => {
      if (disposed) return;
      rafRef.current = requestAnimationFrame(draw);

      timeRef.current += 0.016;
      scrollCurrentRef.current += (scrollTargetRef.current - scrollCurrentRef.current) * 0.14;
      scrollVelRef.current *= 0.9;
      const scrollProg = isScrollModeRef.current ? scrollCurrentRef.current : 0;
      const scrollVel = isScrollModeRef.current ? Math.abs(scrollVelRef.current) : 0;

      const distProp = distortionRef.current;
      const pointerMag = Math.hypot(mouseRef.current.x, mouseRef.current.y);
      const scaleVal = Math.max(
        4,
        (Math.sin(timeRef.current * 0.9) * 0.5 + 0.8 + pointerMag * 0.6 + scrollVel * 1.45) *
          distProp *
          950,
      );
      const freqX = (
        0.012 +
        Math.sin(timeRef.current * 0.45) * 0.004 +
        Math.abs(mouseRef.current.x) * 0.005 +
        scrollProg * 0.012
      ).toFixed(4);
      const freqY = (
        0.018 +
        Math.cos(timeRef.current * 0.35) * 0.005 +
        Math.abs(mouseRef.current.y) * 0.005 +
        scrollVel * 0.018
      ).toFixed(4);

      turbRef.current?.setAttribute('baseFrequency', `${freqX} ${freqY}`);
      dispRef.current?.setAttribute('scale', scaleVal.toFixed(2));
    };

    draw();
    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
    };
  }, [isReduced]);

  const currentStory = visibleStories[activeIndex] ?? visibleStories[0];

  return (
    <section
      ref={outerRef}
      role="region"
      aria-label={ariaLabel}
      aria-roledescription="experimental editorial gallery"
      tabIndex={-1}
      className={`relative w-full bg-[#f6f1e7] text-[#1a1a1a] ${
        isScrollMode ? 'min-h-[250vh] overflow-x-clip' : 'min-h-[740px] overflow-hidden'
      } ${isReduced ? 'reduce-motion' : ''}`}
      data-preview-ready="true"
    >
      <div
        ref={containerRef}
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip overflow-y-hidden flex flex-col justify-between p-6 md:p-10'
            : 'relative w-full min-h-[740px] flex flex-col justify-between p-6 md:p-12'
        }
      >
        {/* Inline procedural SVG distortion filter (off-screen, NOT display:none so filters resolve) */}
        <svg className="absolute w-0 h-0 overflow-hidden pointer-events-none" aria-hidden="true">
          <defs>
            <filter id="ed-distort-083" x="-25%" y="-25%" width="150%" height="150%">
              <feTurbulence
                ref={turbRef}
                type="turbulence"
                baseFrequency="0.014 0.02"
                numOctaves="2"
                result="noise"
                seed={7}
              />
              <feDisplacementMap
                ref={dispRef}
                in="SourceGraphic"
                in2="noise"
                scale="12"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>

        {/* Subtle architectural burgundy diagonal watermark */}
        <div
          className="absolute -right-24 top-1/4 w-[520px] h-[520px] rounded-full border border-[#8b2635]/15 pointer-events-none"
          style={{
            transform:
              isScrollMode && !isReduced
                ? `translate3d(${(0.5 - scrollProgress) * -45}px, ${(scrollProgress - 0.5) * 32}px, 0) rotate(${scrollProgress * 60}deg)`
                : undefined,
          }}
          aria-hidden="true"
        />

        {/* Top editorial stage: asymmetric masthead + distorted typographic plate */}
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <header className="lg:col-span-6">
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <span className="inline-block px-3 py-1 text-xs font-mono font-bold tracking-[0.22em] uppercase text-[#8b2635] bg-[#f6f1e7] border border-[#8b2635]/40">
                Experimental Editorial · 083
              </span>
              {isScrollMode && (
                <div className="flex items-center gap-2 px-3 py-1 text-xs font-mono tracking-[0.18em] uppercase text-[#1a1a1a] border border-[#1a1a1a]/25 bg-[#f6f1e7]/90">
                  <span>SCROLL · {String(Math.round(scrollProgress * 100)).padStart(2, '0')}%</span>
                  <span className="w-14 h-[2px] bg-[#1a1a1a]/15 overflow-hidden block" aria-hidden="true">
                    <span
                      className="block h-full bg-[#8b2635]"
                      style={{ width: `${Math.round(scrollProgress * 100)}%` }}
                    />
                  </span>
                </div>
              )}
            </div>
            <h2 className="text-[clamp(2.4rem,5.4vw,4.8rem)] font-black tracking-tighter text-[#1a1a1a] leading-[0.92] italic">
              Type as<br />
              <span className="text-[#8b2635]">Image</span>
            </h2>
            <p className="mt-4 max-w-md text-[0.95rem] text-[#1a1a1a]/75 tracking-wide font-medium leading-relaxed">
              Live SVG <code className="font-mono text-[#8b2635]">feTurbulence</code> displacement, angular clip-path masks, and optical editorial framing.
            </p>
          </header>

          {/* Active issue distorted editorial plate */}
          <div className="lg:col-span-6 flex flex-col lg:items-end justify-between">
            <div
              className="w-full max-w-md drop-shadow-[10px_10px_0_#1a1a1a]"
              style={{
                transform:
                  isScrollMode && !isReduced
                    ? `translate3d(0, ${(0.5 - scrollProgress) * -18}px, 0) rotate(${(scrollProgress - 0.5) * -2.2}deg)`
                    : undefined,
              }}
            >
              <div
                className="relative w-full p-6 md:p-7 bg-[#8b2635] text-[#f6f1e7]"
                style={{
                  clipPath: 'polygon(0 0, 100% 0, 95% 100%, 0% 100%)',
                }}
              >
                <div className="flex items-center justify-between font-mono text-xs tracking-[0.2em] uppercase opacity-80">
                  <span>{currentStory.plate}</span>
                  <span>{activeIndex + 1} / {safeCount}</span>
                </div>
                <div
                  className="mt-4"
                  style={{ filter: !isReduced ? 'url(#ed-distort-083)' : 'none' }}
                >
                  <h3
                    id="issue-current-key"
                    className="text-[clamp(2rem,4vw,3.4rem)] font-black tracking-tighter leading-none italic"
                  >
                    {currentStory.k}
                  </h3>
                </div>
                <p
                  id="issue-current-value"
                  className="mt-3 text-sm md:text-base font-bold tracking-[0.16em] uppercase text-[#f6f1e7]/90"
                >
                  {currentStory.v}
                </p>
                <div className="mt-4 pt-3 border-t border-[#f6f1e7]/25 flex items-center justify-between">
                  <span className="font-mono text-xs uppercase tracking-widest text-[#f6f1e7]/75">
                    {currentStory.ref}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label="Previous editorial issue"
                      className="px-2.5 py-1 border border-[#f6f1e7]/40 text-xs font-mono uppercase tracking-wider hover:bg-[#f6f1e7] hover:text-[#8b2635] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6f1e7] transition-colors cursor-pointer"
                    >
                      ← Prev
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label="Next editorial issue"
                      className="px-2.5 py-1 bg-[#1a1a1a] text-[#f6f1e7] text-xs font-mono uppercase tracking-wider hover:bg-[#f6f1e7] hover:text-[#1a1a1a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6f1e7] transition-colors cursor-pointer"
                    >
                      Next →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom issue cards — horizontally scrubbed reel in Scroll mode, 5-column grid otherwise */}
        {isScrollMode ? (
          <nav
            className="relative z-10 mt-4 w-full overflow-hidden py-3"
            role="tablist"
            aria-label="Editorial issues"
          >
            <div
              className={`flex items-stretch gap-4 w-max ${isReduced ? '' : 'transition-transform duration-150 ease-out'}`}
              style={{
                transform: `translateX(calc(50% - 110px - ${
                  (isReduced ? activeIndex / Math.max(1, safeCount - 1) : scrollProgress) *
                  Math.max(0, safeCount - 1) *
                  236
                }px))`,
              }}
            >
              {visibleStories.map((story, i) => {
                const active = i === activeIndex;
                const staggerY = !isReduced
                  ? (i % 2 === 0 ? -1 : 1) * (scrollProgress - 0.5) * 14
                  : 0;
                return (
                  <button
                    key={story.k}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-controls={`issue-${i}`}
                    data-index={String(i)}
                    onClick={() => goToIndex(i)}
                    style={{
                      boxShadow: active
                        ? '7px 7px 0px 0px #8b2635'
                        : '4px 4px 0px 0px rgba(139,38,53,0.22)',
                      transform: `translateY(${(active ? -6 : 0) + staggerY}px)`,
                    }}
                    className={`group relative w-[220px] shrink-0 flex flex-col justify-between text-left p-4 min-h-[126px] bg-[#f6f1e7] border-2 border-[#1a1a1a] ${
                      isReduced ? '' : 'transition-all duration-200 ease-out'
                    } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f6f1e7] cursor-pointer ${
                      active ? 'opacity-100' : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    <span className="font-mono text-[0.68rem] font-bold tracking-[0.2em] text-[#8b2635] uppercase">
                      {story.plate}
                    </span>
                    <div className="mt-3">
                      <span
                        id={`issue-${i}`}
                        className={`block text-[clamp(0.95rem,1.45vw,1.25rem)] tracking-tighter uppercase leading-none ${
                          active ? 'font-black text-[#8b2635]' : 'font-bold text-[#1a1a1a]/80'
                        }`}
                      >
                        {story.k}
                      </span>
                    </div>
                    <span
                      className={`block mt-2.5 text-[0.72rem] font-mono tracking-wider transition-colors duration-200 ${
                        active ? 'text-[#1a1a1a]/85' : 'text-[#1a1a1a]/65 group-hover:text-[#1a1a1a]'
                      }`}
                    >
                      {story.ref}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        ) : (
          <nav
            className="relative z-10 mt-10 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 w-full max-w-6xl mx-auto"
            role="tablist"
            aria-label="Editorial issues"
          >
            {visibleStories.map((story, i) => {
              const active = i === activeIndex;
              return (
                <button
                  key={story.k}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={`issue-${i}`}
                  data-index={String(i)}
                  onClick={() => goToIndex(i)}
                  style={{
                    boxShadow: active
                      ? '7px 7px 0px 0px #8b2635'
                      : '4px 4px 0px 0px rgba(139,38,53,0.22)',
                  }}
                  className={`group relative flex flex-col justify-between text-left p-4 min-h-[145px] bg-[#f6f1e7] border-2 border-[#1a1a1a] transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f6f1e7] cursor-pointer ${
                    active ? '-translate-y-1.5' : 'hover:-translate-y-0.5'
                  }`}
                >
                  <span className="font-mono text-[0.68rem] font-bold tracking-[0.2em] text-[#8b2635] uppercase">
                    {story.plate}
                  </span>
                  <div className="mt-4">
                    <span
                      id={`issue-${i}`}
                      className={`block text-[clamp(0.95rem,1.45vw,1.25rem)] tracking-tighter uppercase leading-none ${
                        active ? 'font-black text-[#8b2635]' : 'font-bold text-[#1a1a1a]/80'
                      }`}
                    >
                      {story.k}
                    </span>
                  </div>
                  <span
                    className={`block mt-3 text-[0.72rem] font-mono tracking-wider transition-colors duration-200 ${
                      active ? 'text-[#1a1a1a]/85' : 'text-[#1a1a1a]/65 group-hover:text-[#1a1a1a]'
                    }`}
                  >
                    {story.ref}
                  </span>
                </button>
              );
            })}
          </nav>
        )}

        <p className="sr-only" aria-live="polite">
          Issue {activeIndex + 1} of {safeCount}: {currentStory.k}. Use arrow keys to navigate.
        </p>
      </div>
    </section>
  );
}

export default COMP083_ExperimentalEditorial;
