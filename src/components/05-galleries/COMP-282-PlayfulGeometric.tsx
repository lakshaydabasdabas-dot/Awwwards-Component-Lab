import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Play, Square } from 'lucide-react';
import { useInteractionMode } from '../../lib/interaction/modeContext';

/* ------------------------------------------------------------------ */
/* COMP-282 · 05-galleries · Playful geometric interfaces               */
/* Bauhaus Pop Midnight & Vibrant Primary/Neon geometric gallery with  */
/* Canvas 2D spring particle field, SVG gooey overlays & crisp layout. */
/* ------------------------------------------------------------------ */

const makeGeoSvg = (
  bg: string,
  color: string,
  shape: 'circle' | 'square' | 'zigzag',
  label: string
) => {
  const motif =
    shape === 'circle'
      ? `<circle cx="300" cy="270" r="135" fill="${color}" fill-opacity="0.22" stroke="${color}" stroke-width="6"/>
         <circle cx="330" cy="240" r="56" fill="${color}" fill-opacity="0.85"/>
         <line x1="90" y1="450" x2="510" y2="120" stroke="#F8FAFC" stroke-opacity="0.25" stroke-width="3"/>`
      : shape === 'square'
        ? `<rect x="165" y="135" width="270" height="270" rx="24" transform="rotate(12 300 270)" fill="${color}" fill-opacity="0.22" stroke="${color}" stroke-width="6"/>
           <rect x="235" y="205" width="130" height="130" fill="${color}" fill-opacity="0.88"/>
           <circle cx="150" cy="145" r="24" fill="#F8FAFC" fill-opacity="0.75"/>`
        : `<polygon points="300,115 445,270 300,425 155,270" fill="${color}" fill-opacity="0.22" stroke="${color}" stroke-width="6"/>
           <polyline points="120,340 210,205 300,325 390,185 480,295" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="540" viewBox="0 0 600 540">
    <rect width="600" height="540" fill="${bg}"/>
    <circle cx="490" cy="95" r="90" fill="${color}" fill-opacity="0.10"/>
    ${motif}
    <text x="42" y="492" fill="#F8FAFC" fill-opacity="0.55" font-family="system-ui, sans-serif" font-size="18" font-weight="700" letter-spacing="4">${label}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

export type GeoItem = {
  id: string;
  label: string;
  color: string;
  shape: 'circle' | 'square' | 'zigzag';
  src: string;
};

export type GeoStatus = 'idle' | 'loading' | 'empty' | 'error';

type PlayfulGeometricGalleryProps = {
  items?: GeoItem[];
  status?: GeoStatus;
  error?: string;
  onItemSelect?: (item: GeoItem) => void;
  reducedMotion?: boolean;
};

// <----INSERT YOUR GALLERY ITEMS----->
const DEMO: GeoItem[] = [
  { id: 'g-01', label: 'PRIMARY', color: '#3B82F6', shape: 'circle', src: makeGeoSvg('#111629', '#3B82F6', 'circle', '01 · ORB') },
  { id: 'g-02', label: 'SECONDARY', color: '#FF4D6D', shape: 'square', src: makeGeoSvg('#1A1120', '#FF4D6D', 'square', '02 · BLOCK') },
  { id: 'g-03', label: 'TERTIARY', color: '#06B6D4', shape: 'zigzag', src: makeGeoSvg('#0F1A24', '#06B6D4', 'zigzag', '03 · WAVE') },
  { id: 'g-04', label: 'QUATERNARY', color: '#FFBE0B', shape: 'circle', src: makeGeoSvg('#1A1710', '#FFBE0B', 'circle', '04 · SOLAR') },
  { id: 'g-05', label: 'QUINARY', color: '#10B981', shape: 'square', src: makeGeoSvg('#0F1D19', '#10B981', 'square', '05 · PRISM') },
  { id: 'g-06', label: 'SENARY', color: '#A855F7', shape: 'zigzag', src: makeGeoSvg('#161124', '#A855F7', 'zigzag', '06 · ZIGZAG') },
];

// <----INSERT YOUR GALLERY ITEMS----->
const PlayfulGeometricGallery: React.FC<PlayfulGeometricGalleryProps> = ({
  items: itemsProp = DEMO,
  status: statusProp = 'idle',
  error: errorProp,
  onItemSelect,
  reducedMotion: reducedMotionProp = false,
}) => {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';

  const scrollOuterRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cursorDotRef = useRef<HTMLDivElement>(null);
  const reelViewportRef = useRef<HTMLDivElement>(null);
  const reelStripRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(statusProp === 'loading');
  const [isError, setIsError] = useState(Boolean(errorProp));
  const [hovered, setHovered] = useState<number | null>(null);
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [maxTrackX, setMaxTrackX] = useState(0);

  const targetMouseRef = useRef({ x: 0.5, y: 0.45 });
  const rafRef = useRef<number>(0);
  const isScrollModeRef = useRef(isScrollMode);
  isScrollModeRef.current = isScrollMode;
  const scrollProgressRef = useRef(0);
  const scrollVelocityRef = useRef(0);

  useEffect(() => {
    setIsLoading(statusProp === 'loading');
  }, [statusProp]);

  useEffect(() => {
    setIsError(Boolean(errorProp));
  }, [errorProp]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setSystemReducedMotion(mq.matches);
    const onChange = () => setSystemReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const prefersReducedMotion = reducedMotionProp || systemReducedMotion;
  const items = useMemo(() => itemsProp, [itemsProp]);
  const safeIndex = items.length > 0 ? Math.min(activeIndex, items.length - 1) : 0;
  const effectiveStatus = isError ? 'error' : isLoading ? 'loading' : items.length === 0 ? 'empty' : statusProp;

  useEffect(() => {
    if (!isScrollMode || effectiveStatus !== 'idle') {
      scrollProgressRef.current = 0;
      scrollVelocityRef.current = 0;
      setScrollProgress(0);
      setMaxTrackX(0);
      return;
    }

    const outer = scrollOuterRef.current;
    if (!outer) return;

    const findScroller = (el: HTMLElement): HTMLElement | null => {
      const stage = el.closest<HTMLElement>('[data-showcase-scroll-stage="true"]');
      if (stage) return stage;
      let cur = el.parentElement;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        const oy = window.getComputedStyle(cur).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && cur.scrollHeight > cur.clientHeight + 1) {
          return cur;
        }
        cur = cur.parentElement;
      }
      return null;
    };

    const scroller = findScroller(outer);
    let disposed = false;
    let rafPending = 0;
    let idleTimer = 0;
    let lastRaw = -1;
    let lastTime = performance.now();

    const readProgress = () => {
      if (scroller) {
        const max = scroller.scrollHeight - scroller.clientHeight;
        if (max > 1) {
          return { progress: Math.min(1, Math.max(0, scroller.scrollTop / max)), hasRange: true };
        }
        return { progress: scrollProgressRef.current, hasRange: false };
      }
      const rect = outer.getBoundingClientRect();
      const travel = outer.offsetHeight - window.innerHeight;
      if (travel > 1) {
        return { progress: Math.min(1, Math.max(0, -rect.top / travel)), hasRange: true };
      }
      const docMax = document.documentElement.scrollHeight - window.innerHeight;
      if (docMax > 1) {
        return { progress: Math.min(1, Math.max(0, window.scrollY / docMax)), hasRange: true };
      }
      return { progress: scrollProgressRef.current, hasRange: false };
    };

    const applyProgress = (next: number, now: number, force = false) => {
      const clamped = Math.min(1, Math.max(0, next));
      if (!force && Math.abs(clamped - lastRaw) < 1e-5) return;
      const dt = Math.max(8, now - lastTime);
      const vel = lastRaw < 0 ? 0 : (clamped - lastRaw) / (dt / 16);
      lastRaw = clamped;
      lastTime = now;

      scrollProgressRef.current = clamped;
      scrollVelocityRef.current = Math.max(-0.25, Math.min(0.25, vel));

      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        scrollVelocityRef.current = 0;
      }, 140);

      if (!rafPending) {
        rafPending = requestAnimationFrame(() => {
          rafPending = 0;
          if (disposed) return;
          const p = scrollProgressRef.current;
          setScrollProgress((prev) => (Math.abs(prev - p) > 0.001 ? p : prev));
          if (items.length > 0) {
            const nextIdx = Math.min(items.length - 1, Math.round(p * (items.length - 1)));
            setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx));
          }
        });
      }
    };

    const onScroll = () => {
      const { progress, hasRange } = readProgress();
      if (hasRange) applyProgress(progress, performance.now());
    };

    const onWheel = (e: WheelEvent) => {
      const { hasRange } = readProgress();
      if (!hasRange && Math.abs(e.deltaY) > 0.1) {
        applyProgress(scrollProgressRef.current + e.deltaY * 0.00075, performance.now());
      }
    };

    const measureTrack = () => {
      const vp = reelViewportRef.current;
      const strip = reelStripRef.current;
      if (vp && strip) {
        setMaxTrackX(Math.max(0, strip.scrollWidth - vp.clientWidth));
      }
    };

    measureTrack();
    const initial = readProgress();
    applyProgress(initial.hasRange ? initial.progress : 0, performance.now(), true);

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measureTrack) : null;
    if (reelViewportRef.current) ro?.observe(reelViewportRef.current);
    if (reelStripRef.current) ro?.observe(reelStripRef.current);

    scroller?.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    window.addEventListener('resize', measureTrack, { passive: true });
    outer.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      disposed = true;
      cancelAnimationFrame(rafPending);
      window.clearTimeout(idleTimer);
      ro?.disconnect();
      scroller?.removeEventListener('scroll', onScroll);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('resize', measureTrack);
      outer.removeEventListener('wheel', onWheel);
    };
  }, [isScrollMode, effectiveStatus, items.length]);

  // Canvas 2D magnetic geometric particle field (zero React setState inside RAF)
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    // <----INSERT YOUR GALLERY ITEMS----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    const palette = items.length > 0 ? items.map((it) => it.color) : ['#3B82F6', '#FF4D6D', '#FFBE0B'];
    const count = prefersReducedMotion ? 18 : 42;
    const particles = Array.from({ length: count }, (_, i) => ({
      x: ((i * 31 + 9) % 100) / 100,
      y: ((i * 57 + 13) % 100) / 100,
      vx: (((i % 7) - 3) * 0.0005) || 0.0004,
      vy: ((((i + 2) % 5) - 2) * 0.0005) || -0.0004,
      size: 2.5 + (i % 4) * 1.4,
      shape: i % 3,
      color: palette[i % palette.length],
    }));

    const syncSize = () => {
      if (disposed) return;
      const w = container.clientWidth || 1200;
      const h = container.clientHeight || 720;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    const drawFrame = () => {
      if (disposed) return;
      const w = container.clientWidth || 1200;
      const h = container.clientHeight || 720;

      ctx.fillStyle = '#0B0E17';
      ctx.fillRect(0, 0, w, h);

      const sp = scrollProgressRef.current;
      const sv = scrollVelocityRef.current;
      scrollVelocityRef.current *= 0.88;

      const focusX = isScrollModeRef.current ? 0.14 + sp * 0.72 : targetMouseRef.current.x;
      const focusY = isScrollModeRef.current ? 0.5 + Math.sin(sp * Math.PI * 2) * 0.24 : targetMouseRef.current.y;

      // Soft ambient pop glow near pointer or scroll attractor
      const px = focusX * w;
      const py = focusY * h;
      const halo = ctx.createRadialGradient(px, py, 0, px, py, Math.max(w, h) * 0.36);
      halo.addColorStop(0, 'rgba(59, 130, 246, 0.16)');
      halo.addColorStop(1, 'rgba(11, 14, 23, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      for (const p of particles) {
        if (!prefersReducedMotion) {
          const dx = focusX - p.x;
          const dy = focusY - p.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < 0.28) {
            p.vx += (dx / dist) * 0.00018;
            p.vy += (dy / dist) * 0.00018;
          }
          if (isScrollModeRef.current) {
            p.vx += sv * 0.012 * (0.6 + p.shape * 0.35);
          }
          p.vx *= 0.96;
          p.vy *= 0.96;
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0.01 || p.x > 0.99) p.vx *= -1;
          if (p.y < 0.01 || p.y > 0.99) p.vy *= -1;
        }

        const parallaxX = isScrollModeRef.current ? ((sp - 0.5) * -0.22 * (1 + p.shape * 0.4)) : 0;
        const wrapX = ((p.x + parallaxX) % 1 + 1) % 1;
        const cx = wrapX * w;
        const cy = p.y * h;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.55;
        if (p.shape === 0) {
          ctx.beginPath();
          ctx.arc(cx, cy, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 1) {
          ctx.fillRect(cx - p.size, cy - p.size, p.size * 2, p.size * 2);
        } else {
          ctx.beginPath();
          ctx.moveTo(cx, cy - p.size * 1.2);
          ctx.lineTo(cx + p.size * 1.2, cy + p.size);
          ctx.lineTo(cx - p.size * 1.2, cy + p.size);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };

    const animate = () => {
      if (disposed) return;
      drawFrame();
      if (!prefersReducedMotion) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };
    animate();

    return () => {
      disposed = true;
      ro.disconnect();
      cancelAnimationFrame(rafRef.current);
    };
  }, [prefersReducedMotion, items]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect || !rect.width || !rect.height) return;
      targetMouseRef.current = {
        x: (e.clientX - rect.left) / rect.width,
        y: (e.clientY - rect.top) / rect.height,
      };
      if (cursorDotRef.current && !prefersReducedMotion) {
        cursorDotRef.current.style.opacity = '1';
        cursorDotRef.current.style.transform = `translate3d(${e.clientX - rect.left - 10}px, ${e.clientY - rect.top - 10}px, 0)`;
      }
    },
    [prefersReducedMotion]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (items.length === 0) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % items.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => (i - 1 + items.length) % items.length);
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (e.target === e.currentTarget) {
          e.preventDefault();
          onItemSelect?.(items[safeIndex]);
        }
      }
    },
    [items, safeIndex, onItemSelect]
  );

  const activeItem = items[safeIndex];
  const scrollPct = Math.round(scrollProgress * 100);

  if (effectiveStatus === 'loading') {
    return (
      <section className="w-full min-h-[680px] md:min-h-screen bg-[#0B0E17] text-[#F8FAFC] flex flex-col items-center justify-center p-8" role="status" aria-label="Loading gallery">
        <Play className="w-10 h-10 animate-spin text-[#3B82F6]" />
        <p className="mt-6 tracking-[0.2em] text-sm text-[#CBD5E1]">Charging particle field…</p>
      </section>
    );
  }
  if (effectiveStatus === 'empty') {
    return (
      <section className="w-full min-h-[680px] md:min-h-screen bg-[#0B0E17] text-[#F8FAFC] flex flex-col items-center justify-center p-8" aria-label="Gallery empty">
        <Square className="w-14 h-14 text-[#3B82F6]/30" />
        <p className="mt-6 tracking-[0.2em] text-sm text-[#94A3B8]">No geometric forms loaded.</p>
      </section>
    );
  }
  if (effectiveStatus === 'error') {
    return (
      <section className="w-full min-h-[680px] md:min-h-screen bg-[#0B0E17] text-[#F8FAFC] flex flex-col items-center justify-center p-8" aria-label="Gallery error">
        <p className="text-[#FF4D6D] tracking-[0.2em] text-sm">{errorProp || 'Geometric field failed to initialize.'}</p>
        <button
          type="button"
          onClick={() => { setIsError(false); setIsLoading(false); }}
          className="mt-6 px-6 py-2 border border-[#3B82F6] text-[#3B82F6] tracking-[0.2em] text-xs uppercase hover:bg-[#3B82F6] hover:text-white transition-colors"
        >
          Retry
        </button>
      </section>
    );
  }

  return (
    <section
      ref={scrollOuterRef}
      className={
        isScrollMode
          ? 'relative isolate w-full min-h-[250vh] overflow-x-clip bg-[#0B0E17] text-[#F8FAFC] selection:bg-[#3B82F6] selection:text-white'
          : 'relative isolate w-full min-h-[680px] md:min-h-screen bg-transparent text-[#F8FAFC] overflow-hidden selection:bg-[#3B82F6] selection:text-white'
      }
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        targetMouseRef.current = { x: 0.5, y: 0.45 };
        if (cursorDotRef.current) cursorDotRef.current.style.opacity = '0';
      }}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      role="region"
      aria-label="Playful geometric gallery"
      aria-roledescription="gallery"
    >
      {/* SVG gooey displacement filter */}
      <svg className="absolute w-0 h-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="geo-gooey-282" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -8" result="gooey" />
            <feComposite in="SourceGraphic" in2="gooey" operator="atop" />
          </filter>
          <filter id="geo-turbulence-282" x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence type="fractalNoise" baseFrequency="0.015" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="10" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      <div
        ref={containerRef}
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip'
            : 'relative w-full min-h-[680px] md:min-h-screen overflow-hidden'
        }
      >
        {/* Canvas 2D magnetic particle field */}
        <canvas ref={canvasRef} className="absolute inset-0 z-0 block w-full h-full" aria-hidden="true" />

        {!prefersReducedMotion && !isScrollMode && (
          <div
            ref={cursorDotRef}
            className="absolute top-0 left-0 pointer-events-none z-30 w-5 h-5 rounded-full opacity-0 transition-opacity duration-200"
            style={{ backgroundColor: `${activeItem.color}AA`, boxShadow: `0 0 18px ${activeItem.color}` }}
            aria-hidden="true"
          />
        )}

        {/* Clean non-overlapping layout: Header -> Gallery Grid or Scroll Reel -> Footer */}
        <div
          className={
            isScrollMode
              ? 'relative z-10 h-full flex flex-col justify-between gap-4 p-5 sm:p-8 pointer-events-none'
              : 'relative z-10 min-h-[680px] md:min-h-screen flex flex-col justify-between gap-6 p-6 sm:p-10 pointer-events-none'
          }
        >
          {/* Header */}
          <div className="flex flex-col gap-3">
            {isScrollMode && (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.22em] text-[#CBD5E1]">
                  <span>SCROLL · {String(scrollPct).padStart(2, '0')}%</span>
                  <span style={{ color: activeItem.color }}>
                    FORM 0{safeIndex + 1} / 0{items.length} · {activeItem.label}
                  </span>
                </div>
                <div className="h-[2px] w-full bg-white/15 overflow-hidden" aria-hidden="true">
                  <div
                    className="h-full"
                    style={{ width: `${scrollPct}%`, backgroundColor: activeItem.color }}
                  />
                </div>
              </div>
            )}

            <header className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-col gap-1.5">
                <span className="text-[#FFBE0B] text-[11px] tracking-[0.38em] uppercase font-bold">
                  PLAYGROUND · BAUHAUS POP
                </span>
                <h2 className="text-[#F8FAFC] text-[clamp(2rem,4.8vw,3.75rem)] tracking-tight leading-none font-serif italic">
                  Geometric Forms
                </h2>
                <p className="text-[#CBD5E1] text-sm tracking-wide max-w-md">
                  {isScrollMode
                    ? 'Scroll to scrub geometric reel specimens and drive particle parallax.'
                    : 'Magnetic cursor field paired with SVG geometric motifs and tactile shape selection.'}
                </p>
              </div>

              <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-full border border-white/15 bg-[#111629]/85">
                <div
                  className="w-2.5 h-2.5 rounded-full animate-pulse"
                  style={{ backgroundColor: activeItem.color }}
                  aria-hidden="true"
                />
                <span className="text-[#F8FAFC] text-[11px] font-mono tracking-[0.2em] uppercase">
                  LIVE · {safeIndex + 1}/{items.length}
                </span>
              </div>
            </header>
          </div>

          {/* Gallery grid (Cursor/Click/Hover) or Horizontal scrubbed reel (Scroll mode) */}
          {isScrollMode ? (
            <div ref={reelViewportRef} className="relative w-full overflow-hidden py-3 pointer-events-auto my-auto">
              <div
                ref={reelStripRef}
                className="flex items-center gap-5 sm:gap-7 w-max px-2 sm:px-6 will-change-transform"
                style={{
                  transform: `translate3d(${-scrollProgress * maxTrackX}px, 0, 0)`,
                  transition: prefersReducedMotion ? 'none' : 'transform 60ms linear',
                }}
              >
                {items.map((item, i) => {
                  const isActive = i === safeIndex;
                  const scrollCursor = scrollProgress * Math.max(0, items.length - 1);
                  const dist = i - scrollCursor;
                  const cardScale = prefersReducedMotion
                    ? isActive ? 1.03 : 0.96
                    : 1.04 - Math.min(0.14, Math.abs(dist) * 0.055);
                  const cardLift = prefersReducedMotion ? 0 : Math.min(18, Math.abs(dist) * 7);
                  const cardTilt = prefersReducedMotion ? 0 : Math.max(-4, Math.min(4, dist * -1.4));
                  return (
                    <div
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      aria-pressed={isActive}
                      aria-label={`Select ${item.label}`}
                      onClick={() => {
                        setActiveIndex(i);
                        onItemSelect?.(item);
                      }}
                      onMouseEnter={() => setHovered(i)}
                      onMouseLeave={() => setHovered(null)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setActiveIndex(i);
                          onItemSelect?.(item);
                        }
                      }}
                      className={`group relative shrink-0 w-[245px] sm:w-[295px] md:w-[320px] cursor-pointer rounded-2xl bg-[#13182B]/90 border overflow-hidden transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                        isActive ? 'opacity-100' : 'border-white/15 opacity-85 hover:opacity-100 hover:border-white/40'
                      }`}
                      style={{
                        borderColor: isActive ? item.color : undefined,
                        boxShadow: isActive ? `0 18px 44px -14px ${item.color}70` : undefined,
                        transform: `translate3d(0, ${cardLift}px, 0) scale(${cardScale}) rotate(${cardTilt}deg)`,
                        filter: hovered === i && !prefersReducedMotion ? 'url(#geo-turbulence-282)' : 'none',
                      }}
                    >
                      <div className="aspect-[16/10] relative overflow-hidden bg-[#0E1322]">
                        <img
                          src={item.src}
                          alt={`${item.label} geometric specimen`}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <svg
                          className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
                          style={{ filter: 'url(#geo-gooey-282)' }}
                          viewBox="0 0 100 100"
                          preserveAspectRatio="none"
                          aria-hidden="true"
                        >
                          {item.shape === 'circle' && <circle cx="78" cy="24" r="14" fill={item.color} />}
                          {item.shape === 'square' && <rect x="66" y="12" width="24" height="24" rx="4" fill={item.color} />}
                          {item.shape === 'zigzag' && <polygon points="78,10 92,26 78,42 64,26" fill={item.color} />}
                        </svg>
                      </div>

                      <div className="p-4 flex items-center justify-between gap-3">
                        <div>
                          <span
                            className="text-xs font-bold uppercase tracking-[0.18em] block"
                            style={{ color: item.color }}
                          >
                            {item.label}
                          </span>
                          <p className="text-xs text-[#CBD5E1] mt-1">Explore {item.shape} motif</p>
                        </div>
                        <div
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: item.color, boxShadow: `0 0 10px ${item.color}` }}
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 pointer-events-auto">
              {items.map((item, i) => {
                const isActive = i === safeIndex;
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isActive}
                    aria-label={`Select ${item.label}`}
                    onClick={() => {
                      setActiveIndex(i);
                      onItemSelect?.(item);
                    }}
                    onMouseEnter={() => setHovered(i)}
                    onMouseLeave={() => setHovered(null)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveIndex(i);
                        onItemSelect?.(item);
                      }
                    }}
                    className={`group relative cursor-pointer rounded-2xl bg-[#13182B]/90 border overflow-hidden transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      isActive
                        ? 'scale-[1.02]'
                        : 'border-white/15 opacity-90 hover:opacity-100 hover:border-white/40'
                    }`}
                    style={{
                      borderColor: isActive ? item.color : undefined,
                      boxShadow: isActive ? `0 16px 40px -16px ${item.color}66` : undefined,
                      filter: hovered === i && !prefersReducedMotion ? 'url(#geo-turbulence-282)' : 'none',
                    }}
                  >
                    <div className="aspect-[16/10] relative overflow-hidden bg-[#0E1322]">
                      <img
                        src={item.src}
                        alt={`${item.label} geometric specimen`}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <svg
                        className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
                        style={{ filter: 'url(#geo-gooey-282)' }}
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                      >
                        {item.shape === 'circle' && <circle cx="78" cy="24" r="14" fill={item.color} />}
                        {item.shape === 'square' && <rect x="66" y="12" width="24" height="24" rx="4" fill={item.color} />}
                        {item.shape === 'zigzag' && <polygon points="78,10 92,26 78,42 64,26" fill={item.color} />}
                      </svg>
                    </div>

                    <div className="p-4 flex items-center justify-between gap-3">
                      <div>
                        <span
                          className="text-xs font-bold uppercase tracking-[0.18em] block"
                          style={{ color: item.color }}
                        >
                          {item.label}
                        </span>
                        <p className="text-xs text-[#CBD5E1] mt-1">Explore {item.shape} motif</p>
                      </div>
                      <div
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: item.color, boxShadow: `0 0 10px ${item.color}` }}
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Footer hints */}
          <footer className="flex flex-wrap items-center justify-between gap-3 text-[#CBD5E1] text-[11px] tracking-[0.18em] uppercase">
            <div className="flex items-center gap-2">
              <kbd className="px-2 py-0.5 border border-white/25 bg-[#111629]/80 text-[10px] font-mono">
                {isScrollMode ? 'SCROLL' : '← →'}
              </kbd>
              <span>{isScrollMode ? 'Scrub horizontal forms' : 'Navigate forms'}</span>
            </div>
            <span>Active Form · {activeItem.label}</span>
          </footer>
        </div>
      </div>
    </section>
  );
};

export default PlayfulGeometricGallery;
