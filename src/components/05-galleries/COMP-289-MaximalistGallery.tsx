import type React from 'react';
import { useState, useRef, useEffect } from 'react';
import { Image as ImageIcon, AlertCircle, Maximize, Minimize } from 'lucide-react';
import { useInteractionMode } from '../../lib/interaction/modeContext';

export interface MaximalistItem {
  id: string;
  src: string;
  alt: string;
  title: string;
  caption: string;
  hue: number;
}

interface MaximalistGalleryProps {
  items?: MaximalistItem[];
}

const makeCollageSvg = (hue: number, accentHex: string, title: string, idx: number) => {
  const c1 = `hsl(${hue}, 82%, 52%)`;
  const c2 = `hsl(${(hue + 65) % 360}, 85%, 56%)`;
  const stripes = Array.from({ length: 8 }, (_, i) => {
    const y = 30 + i * 54;
    return `<rect x='${i % 2 === 0 ? 18 : 54}' y='${y}' width='${260 - i * 14}' height='18' fill='${i % 2 === 0 ? c1 : accentHex}' fill-opacity='0.28' transform='rotate(${idx % 2 === 0 ? -4 : 4} 160 ${y})'/>`;
  }).join('');
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 360 460' width='360' height='460'><rect width='360' height='460' fill='#110d18'/><circle cx='${180 + (idx % 3 - 1) * 40}' cy='180' r='115' fill='${c1}' fill-opacity='0.34'/><circle cx='${150 - (idx % 2) * 30}' cy='230' r='78' fill='${c2}' fill-opacity='0.38'/>${stripes}<rect x='22' y='22' width='316' height='416' fill='none' stroke='${accentHex}' stroke-opacity='0.5' stroke-width='2'/><text x='34' y='74' fill='#ffffff' fill-opacity='0.14' font-family='Georgia,serif' font-size='56' font-weight='900' font-style='italic'>${title.toUpperCase()}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

// <----INSERT YOUR GALLERY ITEMS----->
const DEFAULT_ITEMS: MaximalistItem[] = [
  {
    id: 'mx-01',
    src: makeCollageSvg(328, '#ff2e93', 'Hyper', 0),
    alt: 'Maximalist magenta geometric collage frame',
    title: 'Hyper Chromatic',
    caption: 'Saturated layered shapes colliding across the frame.',
    hue: 328,
  },
  {
    id: 'mx-02',
    src: makeCollageSvg(190, '#00e5ff', 'Kinetic', 1),
    alt: 'Maximalist cyan orbital collage frame',
    title: 'Kinetic Stack',
    caption: 'Offset angles and dense typographic strata.',
    hue: 190,
  },
  {
    id: 'mx-03',
    src: makeCollageSvg(38, '#ffb800', 'Frenzy', 2),
    alt: 'Maximalist amber collage frame',
    title: 'Solar Density',
    caption: 'High-impact warmth over deep plum-obsidian.',
    hue: 38,
  },
  {
    id: 'mx-04',
    src: makeCollageSvg(272, '#c084fc', 'Prism', 3),
    alt: 'Maximalist ultraviolet prism collage frame',
    title: 'Ultraviolet Grid',
    caption: 'Overlapping planes breaking rigid column order.',
    hue: 272,
  },
  {
    id: 'mx-05',
    src: makeCollageSvg(14, '#ff5c35', 'Surge', 4),
    alt: 'Maximalist vermilion collage frame',
    title: 'Poster Surge',
    caption: 'Print-inspired ink intensity with tilted posture.',
    hue: 14,
  },
  {
    id: 'mx-06',
    src: makeCollageSvg(168, '#2dd4bf', 'Echo', 5),
    alt: 'Maximalist teal collage frame',
    title: 'Harmonic Echo',
    caption: 'Recursive geometric rings in constant rhythm.',
    hue: 168,
  },
];

/**
 * COMP-289 · Maximalist visual systems · 05-galleries
 * A dense, collage-style gallery: overlapping tilted frames with saturated
 * accent borders, marquee tickers and a kaleidoscopic fullscreen mode.
 */
// <----INSERT YOUR GALLERY ITEMS----->
export default function MaximalistGallery({ items: initialItems }: MaximalistGalleryProps) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';

  const items = initialItems ?? DEFAULT_ITEMS;
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'error'>('idle');
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeIdx, setActiveIdx] = useState(0);
  const [maxTrackShift, setMaxTrackShift] = useState(0);
  const containerRef = useRef<HTMLElement>(null);
  const marqueeRef = useRef<HTMLDivElement>(null);
  const railViewportRef = useRef<HTMLDivElement>(null);
  const railTrackRef = useRef<HTMLDivElement>(null);
  const scrollVelocityRef = useRef(0);
  const prevScrollRef = useRef(0);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const h = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);

  useEffect(() => {
    if (!isScrollMode) {
      setScrollProgress(0);
      setActiveIdx(0);
      scrollVelocityRef.current = 0;
      prevScrollRef.current = 0;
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
  }, [isScrollMode, items.length]);

  useEffect(() => {
    if (!isScrollMode) return undefined;
    const el = containerRef.current;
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

    const applyProgress = (next: number) => {
      const clamped = Math.max(0, Math.min(1, next));
      const delta = clamped - prevScrollRef.current;
      prevScrollRef.current = clamped;
      scrollVelocityRef.current = Math.max(-12, Math.min(12, scrollVelocityRef.current + delta * 180));
      setScrollProgress(clamped);

      if (items.length > 0) {
        const nextIdx = Math.min(items.length - 1, Math.floor(clamped * items.length));
        setActiveIdx((prev) => (prev === nextIdx ? prev : nextIdx));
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
      scroller?.removeEventListener('scroll', readScroll);
      window.removeEventListener('scroll', readScroll);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', readScroll);
    };
  }, [isScrollMode, items.length]);

  // Smooth RAF marquee ticker via DOM ref (zero React state churn)
  useEffect(() => {
    if (reducedMotion) return;
    let rafId = 0;
    let offset = 0;
    let disposed = false;

    const step = () => {
      if (disposed) return;
      scrollVelocityRef.current *= 0.9;
      offset -= 0.55 + Math.abs(scrollVelocityRef.current) * 0.45;
      if (marqueeRef.current) {
        const half = marqueeRef.current.scrollWidth / 2;
        if (half > 0 && Math.abs(offset) >= half) {
          offset = 0;
        }
        marqueeRef.current.style.transform = `translate3d(${offset}px, 0, 0)`;
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && expandedId) {
        setExpandedId(null);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [expandedId]);

  const total = items.length;
  const active = items.find((i) => i.id === expandedId);
  const scrollPct = Math.round(scrollProgress * 100);

  const rotation = (i: number): [number, number] => [
    i % 4 === 0 ? -4 : i % 4 === 1 ? 3 : i % 4 === 2 ? -2.5 : 4,
    i % 3 === 0 ? 4 : i % 3 === 1 ? -6 : 2,
  ];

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
      ref={containerRef}
      role="region"
      aria-label="Maximalist collage gallery"
      className={
        isScrollMode
          ? 'relative w-full min-h-[250vh] bg-[#0c0910] text-white overflow-x-clip selection:bg-[#ff2e93] selection:text-white'
          : 'relative w-full min-h-[85vh] bg-[#0c0910] text-white overflow-hidden selection:bg-[#ff2e93] selection:text-white'
      }
    >
      <div
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip overflow-y-hidden flex flex-col justify-between'
            : 'relative w-full h-full'
        }
      >
        {/* Background pattern grid */}
        <div className="absolute inset-0 z-0 opacity-35 pointer-events-none" aria-hidden="true">
          <div
            className="w-full h-full"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,46,147,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(0,229,255,0.12) 1px, transparent 1px)',
              backgroundSize: '42px 42px',
              backgroundPosition:
                isScrollMode && !reducedMotion
                  ? `${-scrollProgress * 64}px ${-scrollProgress * 32}px`
                  : undefined,
            }}
          />
        </div>

        <div
          className={
            isScrollMode
              ? 'relative z-10 w-full h-full max-w-[1440px] mx-auto p-5 md:p-10 flex flex-col justify-between'
              : 'relative z-10 w-full max-w-[1440px] mx-auto p-8 md:p-14'
          }
        >
          <div
            className={
              isScrollMode
                ? 'flex flex-col md:flex-row md:items-end justify-between gap-4 mb-4'
                : 'flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12'
            }
          >
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-[11px] font-black tracking-[0.35em] uppercase text-[#00e5ff]">
                  MAXIMALIST · COLLAGE · SYSTEM
                </span>
                {isScrollMode && (
                  <div className="flex items-center gap-2 px-2.5 py-0.5 border border-[#ff2e93]/50 bg-[#120d1a]/90 text-[10px] font-mono tracking-[0.2em] uppercase text-[#00e5ff]">
                    <span>SCROLL · {String(scrollPct).padStart(2, '0')}%</span>
                    <span className="w-14 h-[2px] bg-white/15 overflow-hidden" aria-hidden="true">
                      <span
                        className="block h-full bg-gradient-to-r from-[#ff2e93] to-[#00e5ff] origin-left"
                        style={{ transform: `scaleX(${scrollProgress})` }}
                      />
                    </span>
                    <span className="text-white">
                      {String(activeIdx + 1).padStart(2, '0')}/{String(total).padStart(2, '0')}
                    </span>
                  </div>
                )}
              </div>
              <h2 className="text-4xl md:text-7xl font-black italic tracking-tighter leading-none">
                More is <span className="text-[#ff2e93]">more</span>
              </h2>
            </div>
            <div className="text-left md:text-right">
              <p className="text-xs font-mono text-[#ffb800] tracking-widest">
                {String(total).padStart(3, '0')} FRAMES IN SYSTEM
              </p>
            </div>
          </div>

          <div className="relative">
            {status === 'error' && (
              <div className="mb-8 p-6 border border-[#ff2e93]/50 bg-[#1a0d16] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <AlertCircle size={24} className="text-[#ff2e93]" />
                  <p className="text-white text-sm">FRAME SIGNAL INTERRUPTED</p>
                </div>
                <button
                  type="button"
                  onClick={() => setStatus('idle')}
                  className="px-5 py-2 border border-[#00e5ff] text-[#00e5ff] text-xs font-black tracking-widest uppercase hover:bg-[#00e5ff] hover:text-black transition-colors"
                >
                  REINJECT
                </button>
              </div>
            )}

            {total === 0 && (
              <div className="py-24 flex flex-col items-center justify-center border border-white/15 bg-[#120d1a]">
                <ImageIcon size={48} className="text-white/25 mb-4" />
                <p className="text-white text-sm mb-2">EMPTY COLLAGE</p>
                <p className="text-[#9ca3af] text-xs tracking-widest">Inject visual data to activate the system.</p>
              </div>
            )}

            {isScrollMode ? (
              <div ref={railViewportRef} className="w-full overflow-hidden py-4">
                <div
                  ref={railTrackRef}
                  className="flex items-center gap-6 md:gap-8 w-max px-2 will-change-transform"
                  style={{ transform: `translate3d(${-scrollProgress * maxTrackShift}px, 0, 0)` }}
                >
                  {items.map((item, i) => {
                    const [rx, ry] = rotation(i);
                    const isExpanded = expandedId === item.id;
                    const isActive = i === activeIdx;
                    const itemNorm = total > 1 ? i / (total - 1) : 0;
                    const scrollTilt = (scrollProgress - itemNorm) * 10;
                    const scrollLift = Math.sin(scrollProgress * Math.PI * 2 + i * 1.1) * 12;
                    return (
                      <figure
                        key={item.id}
                        className="relative group w-[245px] sm:w-[290px] md:w-[320px] shrink-0 transition-transform duration-200"
                        style={{
                          transform: reducedMotion
                            ? 'none'
                            : `rotate(${rx + scrollTilt}deg) translate3d(0, ${ry + scrollLift}px, 0) scale(${isActive ? 1.04 : 0.94})`,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : item.id)}
                          aria-label={`Expand ${item.title}`}
                          aria-expanded={isExpanded}
                          className={`relative block w-full h-[300px] md:h-[345px] text-left border-4 bg-[#110d18] overflow-hidden rounded-2xl shadow-2xl transition-all duration-300 hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00e5ff] cursor-pointer ${
                            isActive ? 'ring-2 ring-white/70 opacity-100' : 'opacity-80 hover:opacity-100'
                          }`}
                          style={{ borderColor: `hsl(${item.hue}, 88%, 58%)` }}
                        >
                          <img
                            src={item.src}
                            alt={item.alt}
                            className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity duration-500"
                            onError={() => setStatus('error')}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#0c0910]/95 via-[#0c0910]/30 to-transparent" />
                          <div className="absolute inset-x-0 bottom-0 p-5 md:p-6">
                            <span
                              className="text-[10px] font-black uppercase tracking-[0.25em] block"
                              style={{ color: `hsl(${item.hue}, 95%, 68%)` }}
                            >
                              FRAME {String(i + 1).padStart(2, '0')}
                            </span>
                            <h3 className="text-xl md:text-2xl font-black italic tracking-tighter mt-1 mb-1 text-white">
                              {item.title}
                            </h3>
                            <p className="text-white/75 text-xs tracking-wide leading-snug max-w-[26ch]">
                              {item.caption}
                            </p>
                          </div>
                          <span
                            className="absolute right-4 top-4 w-9 h-9 rounded-full bg-[#ff2e93] text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform"
                            aria-hidden="true"
                          >
                            <Maximize size={15} />
                          </span>
                        </button>
                      </figure>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 pt-2">
                {items.map((item, i) => {
                  const [rx, ry] = rotation(i);
                  const isExpanded = expandedId === item.id;
                  return (
                    <figure
                      key={item.id}
                      className="relative group"
                      style={{
                        transform: reducedMotion ? 'none' : `rotate(${rx}deg) translateY(${ry}px)`,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : item.id)}
                        aria-label={`Expand ${item.title}`}
                        aria-expanded={isExpanded}
                        className="relative block w-full h-[380px] text-left border-4 bg-[#110d18] overflow-hidden rounded-2xl shadow-2xl transition-transform duration-300 hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00e5ff] cursor-pointer"
                        style={{ borderColor: `hsl(${item.hue}, 88%, 58%)` }}
                      >
                        <img
                          src={item.src}
                          alt={item.alt}
                          className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity duration-500"
                          onError={() => setStatus('error')}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0c0910]/95 via-[#0c0910]/30 to-transparent" />
                        <div className="absolute inset-x-0 bottom-0 p-6">
                          <span
                            className="text-[10px] font-black uppercase tracking-[0.25em] block"
                            style={{ color: `hsl(${item.hue}, 95%, 68%)` }}
                          >
                            FRAME {String(i + 1).padStart(2, '0')}
                          </span>
                          <h3 className="text-2xl md:text-3xl font-black italic tracking-tighter mt-1 mb-1.5 text-white">
                            {item.title}
                          </h3>
                          <p className="text-white/75 text-xs tracking-wide leading-snug max-w-[26ch]">
                            {item.caption}
                          </p>
                        </div>
                        <span
                          className="absolute right-4 top-4 w-9 h-9 rounded-full bg-[#ff2e93] text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform"
                          aria-hidden="true"
                        >
                          <Maximize size={15} />
                        </span>
                      </button>
                    </figure>
                  );
                })}
              </div>
            )}

            {/* Marquee ticker */}
            <div className={isScrollMode ? 'mt-4 overflow-hidden border-t border-white/15 pt-3' : 'mt-14 overflow-hidden border-t border-white/15 pt-4'}>
              <div
                ref={marqueeRef}
                className="flex items-center gap-12 whitespace-nowrap font-black text-[11px] tracking-[0.38em] uppercase text-[#ffb800]/80 will-change-transform"
                aria-hidden="true"
              >
                {[0, 1, 2, 3].map((idx) => (
                  <span key={idx}>
                    VISUAL EXCESS · SATURATION · OVERLAP · DENSITY · MAXIMALISM · LAYERED · FRAMES · COLLAGE ·
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Kaleidoscopic expanded view */}
          {active && expandedId && (
            <div
              className="fixed inset-0 z-50 bg-[#09060d]/95 backdrop-blur-md flex flex-col items-center justify-center p-6 md:p-10 overflow-y-auto"
              role="dialog"
              aria-modal="true"
              aria-label={`Expanded view: ${active.title}`}
            >
              <button
                type="button"
                onClick={() => setExpandedId(null)}
                aria-label="Close expanded view"
                className="absolute top-6 right-6 z-10 w-12 h-12 rounded-full bg-white/10 border border-white/25 text-white flex items-center justify-center hover:bg-[#ff2e93] hover:border-[#ff2e93] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00e5ff]"
              >
                <Minimize size={20} />
              </button>
              <div
                className="relative w-full max-w-[540px] aspect-[4/5] border-4 bg-[#110d18] overflow-hidden rounded-2xl shadow-2xl"
                style={{ borderColor: `hsl(${active.hue}, 88%, 58%)` }}
              >
                <img src={active.src} alt={active.alt} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#09060d]/95 via-transparent to-transparent" />
                <div className="absolute bottom-8 left-8 right-8 z-10">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#00e5ff] mb-2 block">
                    FRAME · EXPANDED
                  </span>
                  <h2 className="text-4xl md:text-5xl font-black italic tracking-tighter leading-none mb-3 text-white">
                    {active.title}
                  </h2>
                  <p className="text-white/80 text-sm tracking-wide leading-relaxed">{active.caption}</p>
                </div>
              </div>
              <p className="mt-6 text-xs font-mono text-white/55 tracking-widest uppercase">
                Press ESC to collapse the frame
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
