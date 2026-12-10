/**
 * COMP-103 — Editorial Horizon
 * Category: 06-scroll · Visual style: Experimental editorial (Editorial Bone #F6F1E7 / Burgundy #8B2635)
 *
 * A scroll-driven editorial canvas with SVG <feTurbulence> displacement horizon,
 * variable-width optical editorial typography (clamp), clip-path masks, and a
 * reactive Canvas 2D particle mesh that responds to scroll + pointer without resetting state.
 * Mounts fully interactive at frame 0. Zero required props. Full keyboard ARIA.
 */
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useReducedMotion } from '../../motion/useReducedMotion';

interface COMP103Props {
  className?: string;
  headline?: string;
  subhead?: string;
}

// <----INSERT YOUR CARD DESIGN----->
const CHAPTERS = [
  {
    id: 'horizon',
    num: 'I',
    title: 'Horizon Distortion',
    scrollTarget: 0,
    excerpt: 'Ink settles across cotton rag paper while scroll tension bends optical baseline axes.',
  },
  {
    id: 'refraction',
    num: 'II',
    title: 'Typographic Refraction',
    scrollTarget: 0.5,
    excerpt: 'Burgundy hairlines measure parallax velocity across 160-micron linen textures.',
  },
  {
    id: 'colophon',
    num: 'III',
    title: 'Archival Colophon',
    scrollTarget: 1,
    excerpt: 'Set in high-contrast editorial serif with deterministic pointer field resonance.',
  },
];

function findScrollContainer(el: HTMLElement | null): HTMLElement | null {
  if (!el) return null;
  const stage = el.closest<HTMLElement>('[data-showcase-scroll-stage="true"]');
  if (stage) return stage;
  let cur: HTMLElement | null = el.parentElement;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const oy = window.getComputedStyle(cur).overflowY;
    if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && cur.scrollHeight > cur.clientHeight + 4) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
}

function readScrollProgress(outer: HTMLElement, scroller: HTMLElement | null): { progress: number; scrollable: boolean } {
  const outerRect = outer.getBoundingClientRect();
  if (scroller) {
    const maxScroll = scroller.scrollHeight - scroller.clientHeight;
    if (maxScroll > 4) {
      if (scroller.scrollHeight <= outerRect.height + 260) {
        return { progress: Math.min(1, Math.max(0, scroller.scrollTop / maxScroll)), scrollable: true };
      }
      const scrollerRect = scroller.getBoundingClientRect();
      const travel = Math.max(1, outerRect.height - scrollerRect.height);
      return { progress: Math.min(1, Math.max(0, (scrollerRect.top - outerRect.top) / travel)), scrollable: true };
    }
  }
  const doc = document.scrollingElement || document.documentElement;
  const vh = window.innerHeight || 720;
  const maxDoc = doc.scrollHeight - vh;
  if (maxDoc > 4) {
    if (doc.scrollHeight <= outerRect.height + 260) {
      return { progress: Math.min(1, Math.max(0, (window.scrollY || doc.scrollTop) / maxDoc)), scrollable: true };
    }
    const travel = Math.max(1, outerRect.height - vh);
    return { progress: Math.min(1, Math.max(0, -outerRect.top / travel)), scrollable: true };
  }
  return { progress: 0, scrollable: false };
}

export function COMP_103_EditorialHorizon(props: COMP103Props = {}) {
  const {
    className = '',
    headline = 'The Scroll Rewrites Itself',
    subhead = 'An experimental editorial horizon where type distorts with depth',
  } = props;

  const uid = useId().replace(/:/g, '');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const targetDepthRef = useRef<number>(0);
  const scrollDepthRef = useRef<number>(0);
  const wheelVelRef = useRef<number>(0);
  const lastPctRef = useRef<number>(0);
  const activeChapterRef = useRef<number>(0);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const scheduleDrawRef = useRef<() => void>(() => {});

  const [scrollDepth, setScrollDepth] = useState(0);
  const [activeChapter, setActiveChapter] = useState(0);
  const [readerOpen, setReaderOpen] = useState(false);
  const [archiveView, setArchiveView] = useState(false);
  const reduced = useReducedMotion();

  const applyDepth = useCallback((next: number) => {
    const clamped = Math.min(1, Math.max(0, next));
    targetDepthRef.current = clamped;
    const pct = Math.round(clamped * 100);
    if (pct !== lastPctRef.current) {
      lastPctRef.current = pct;
      setScrollDepth(clamped);
    }
    const nextChapter = clamped < 0.34 ? 0 : clamped < 0.72 ? 1 : 2;
    if (nextChapter !== activeChapterRef.current) {
      activeChapterRef.current = nextChapter;
      setActiveChapter(nextChapter);
    }
    scheduleDrawRef.current();
  }, []);

  const scrollToProgress = useCallback(
    (target: number, instant = false) => {
      const clamped = Math.min(1, Math.max(0, target));
      const outer = containerRef.current;
      const behavior: ScrollBehavior = instant || reduced ? 'auto' : 'smooth';
      if (outer) {
        const scroller = findScrollContainer(outer);
        if (scroller) {
          const maxScroll = scroller.scrollHeight - scroller.clientHeight;
          if (maxScroll > 4) {
            const outerRect = outer.getBoundingClientRect();
            const top =
              scroller.scrollHeight <= outerRect.height + 260
                ? clamped * maxScroll
                : scroller.scrollTop +
                  (outerRect.top - scroller.getBoundingClientRect().top) +
                  clamped * Math.max(1, outerRect.height - scroller.clientHeight);
            scroller.scrollTo({ top, behavior });
            if (instant) applyDepth(clamped);
            return;
          }
        }
        const doc = document.scrollingElement || document.documentElement;
        const vh = window.innerHeight || 720;
        const maxDoc = doc.scrollHeight - vh;
        if (maxDoc > 4) {
          const outerRect = outer.getBoundingClientRect();
          const top =
            doc.scrollHeight <= outerRect.height + 260
              ? clamped * maxDoc
              : (window.scrollY || doc.scrollTop) + outerRect.top + clamped * Math.max(1, outerRect.height - vh);
          window.scrollTo({ top, behavior });
          if (instant) applyDepth(clamped);
          return;
        }
      }
      applyDepth(clamped);
    },
    [applyDepth, reduced],
  );

  // Canvas 2D reactive particle constellation + sinusoidal paper-ink horizon synced to real scroll & wheel.
  useEffect(() => {
    const canvas = canvasRef.current;
    const outer = containerRef.current;
    const stage = stageRef.current;
    if (!canvas || !outer || !stage) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;
    let width = Math.max(320, stage.clientWidth);
    let height = Math.max(480, stage.clientHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const scroller = findScrollContainer(outer);

    const count = 68;
    const particles = Array.from({ length: count }, (_, i) => {
      const col = i % 17;
      const row = Math.floor(i / 17);
      const ox = (col / 16) * 0.88 + 0.06;
      const oy = (row / 3) * 0.65 + 0.18;
      return {
        nx: ox,
        ny: oy,
        ox,
        oy,
        vx: 0,
        vy: 0,
        phase: i * 0.37,
        radius: 1.2 + (i % 3) * 0.7,
      };
    });

    const start = performance.now();
    const render = (now: number) => {
      if (disposed) return;
      rafId = 0;
      const t = (now - start) * 0.001;
      scrollDepthRef.current += (targetDepthRef.current - scrollDepthRef.current) * (reduced ? 1 : 0.14);
      wheelVelRef.current *= 0.9;
      const depth = scrollDepthRef.current;
      const vel = wheelVelRef.current;
      const px = pointerRef.current.x;
      const py = pointerRef.current.y;

      ctx.clearRect(0, 0, width, height);

      // Subtle horizon ribbon waves driven by scroll depth + wheel impulse
      for (let w = 0; w < 3; w++) {
        ctx.beginPath();
        const baseY = height * (0.52 + w * 0.11 + (depth - 0.5) * 0.08);
        for (let x = 0; x <= width; x += 18) {
          const normX = x / width;
          const wave =
            Math.sin(normX * Math.PI * 3 + t * (0.6 + w * 0.2) + depth * 6.5) *
            ((14 + w * 6 + Math.abs(vel) * 14) * (reduced ? 0.35 : 1));
          const y = baseY + wave + (py - 0.5) * 18;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(139, 38, 53, ${0.14 - w * 0.03})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Spring-coupled particles anchored around normalized coordinates + scroll parallax
      for (const p of particles) {
        const driftX = (reduced ? 0 : Math.cos(t * 0.7 + p.phase) * 0.035) + Math.sin(depth * 4.5 + p.phase) * 0.03;
        const driftY = (reduced ? 0 : Math.sin(t * 0.9 + p.phase) * 0.04) + (depth - 0.5) * -0.14;
        const targetX = p.ox + driftX + (px - 0.5) * 0.06;
        const targetY = p.oy + driftY + (py - 0.5) * 0.06;

        if (reduced) {
          p.nx = targetX;
          p.ny = targetY;
        } else {
          p.vx = (p.vx + (targetX - p.nx) * 0.08) * 0.82;
          p.vy = (p.vy + (targetY - p.ny) * 0.08) * 0.82;
          p.nx += p.vx;
          p.ny += p.vy;
        }

        const sx = p.nx * width;
        const sy = p.ny * height;
        ctx.beginPath();
        ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(139, 38, 53, 0.42)';
        ctx.fill();
      }

      // Delicate editorial mesh links
      for (let i = 0; i < count; i++) {
        const a = particles[i];
        const ax = a.nx * width;
        const ay = a.ny * height;
        for (let j = i + 1; j < count; j++) {
          const b = particles[j];
          const bx = b.nx * width;
          const by = b.ny * height;
          const d = Math.hypot(ax - bx, ay - by);
          if (d < 115) {
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.strokeStyle = `rgba(139, 38, 53, ${0.16 * (1 - d / 115)})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }

      if (!reduced) {
        rafId = requestAnimationFrame(render);
      }
    };

    const scheduleDraw = () => {
      if (!disposed && rafId === 0) {
        rafId = requestAnimationFrame(render);
      }
    };
    scheduleDrawRef.current = scheduleDraw;

    const onScroll = () => {
      if (disposed) return;
      const { progress, scrollable } = readScrollProgress(outer, scroller ?? findScrollContainer(outer));
      if (scrollable) applyDepth(progress);
    };

    const onWheel = (e: WheelEvent) => {
      if (disposed || Math.abs(e.deltaY) < 0.01) return;
      const impulse = (Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 160)) / 420;
      wheelVelRef.current = Math.max(-1.2, Math.min(1.2, wheelVelRef.current + impulse));
      const { scrollable } = readScrollProgress(outer, scroller ?? findScrollContainer(outer));
      if (!scrollable || !e.isTrusted) {
        applyDepth(targetDepthRef.current + e.deltaY / 1100);
      } else {
        scheduleDraw();
      }
    };

    const resize = () => {
      if (disposed) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(320, stage.clientWidth);
      height = Math.max(480, stage.clientHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      onScroll();
      scheduleDraw();
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(stage);
    ro?.observe(outer);
    const wheelTarget: EventTarget = scroller?.dataset.showcaseScrollStage === 'true' ? scroller : outer;
    scroller?.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    wheelTarget.addEventListener('wheel', onWheel as EventListener, { passive: true });
    window.addEventListener('resize', resize);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      scroller?.removeEventListener('scroll', onScroll);
      document.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('scroll', onScroll);
      wheelTarget.removeEventListener('wheel', onWheel as EventListener);
      window.removeEventListener('resize', resize);
    };
  }, [applyDepth, reduced]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current = {
      x: (e.clientX - rect.left) / Math.max(1, rect.width),
      y: (e.clientY - rect.top) / Math.max(1, rect.height),
    };
    if (reduced) scheduleDrawRef.current();
  };

  const depthPct = Math.round(scrollDepth * 100);
  const editorialX = reduced ? 0 : scrollDepth * 42;
  const chapter = CHAPTERS[activeChapter];

  return (
    <section
      ref={containerRef}
      className={['relative w-full min-h-[240vh] overflow-x-clip bg-[#F6F1E7] text-[#2a2420]', className]
        .join(' ')
        .trim()}
      data-preview-ready="true"
      data-component="COMP-103"
      role="region"
      aria-label="Experimental editorial scroll canvas"
    >
      {/* Sticky Editorial Viewport Stage */}
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        className="sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full rounded-[2rem] overflow-hidden border border-[#C9B9A8]/70 bg-[#F6F1E7] flex flex-col justify-between"
      >
        {/* Interactive Canvas 2D constellation & horizon waves (z-0, unoccluded) */}
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" />

        {/* Transparent SVG feTurbulence hairline accent (no opaque fill blocking canvas) */}
        <svg
          className="pointer-events-none absolute inset-0 z-[1] w-full h-full"
          width="100%"
          height="100%"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <filter id={`composeDistort-${uid}`} x="0%" y="0%" width="100%" height="100%">
              <feTurbulence type="turbulence" baseFrequency="0.009 0.009" numOctaves="2" result="noise" />
              <feDisplacementMap
                in="SourceGraphic"
                in2="noise"
                scale={reduced ? 0 : Math.round(6 + scrollDepth * 18)}
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
          <line
            x1="4%"
            y1="74%"
            x2="96%"
            y2="74%"
            stroke="#8B2635"
            strokeOpacity="0.22"
            strokeWidth="1.5"
            filter={`url(#composeDistort-${uid})`}
          />
        </svg>

        {/* Top Editorial Folio Bar */}
        <div className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 px-6 pt-8 md:px-12">
          <div className="pointer-events-auto inline-flex items-center gap-3 text-xs font-mono uppercase tracking-[0.22em] text-[#8B2635]">
            <span className="h-[1px] w-8 bg-[#8B2635]" aria-hidden="true" />
            <span>FOLIO 103 · EDITORIAL HORIZON</span>
          </div>
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <div className="hidden sm:flex items-center gap-2 mr-2 font-mono text-[11px] text-[#8B2635]">
              <div className="w-20 h-1.5 bg-[#8B2635]/15 rounded-full overflow-hidden" aria-hidden="true">
                <div className="h-full bg-[#8B2635] transition-[width] duration-75" style={{ width: `${depthPct}%` }} />
              </div>
              <span className="tabular-nums w-9 text-right">{depthPct}%</span>
            </div>
            {CHAPTERS.map((ch, idx) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  setActiveChapter(idx);
                  scrollToProgress(ch.scrollTarget);
                }}
                aria-pressed={activeChapter === idx}
                className="px-3 py-1 font-serif text-xs italic border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635]"
                style={{
                  borderColor: activeChapter === idx ? '#8B2635' : 'rgba(139,38,53,0.28)',
                  backgroundColor: activeChapter === idx ? '#8B2635' : 'rgba(246,241,231,0.75)',
                  color: activeChapter === idx ? '#F6F1E7' : '#8B2635',
                }}
              >
                Ch. {ch.num}
              </button>
            ))}
          </div>
        </div>

        {/* Central Optical Editorial Headline + Interactive Controls */}
        <div className="relative z-10 pointer-events-none px-6 py-8 md:px-12">
          <div
            className="mb-6 w-full h-[1px] bg-[#8B2635]/30"
            style={{ clipPath: 'polygon(0 0, 100% 0, 86% 100%, 14% 100%)' }}
            aria-hidden="true"
          />
          <h1
            className="m-0 tracking-tighter italic font-serif text-[#8B2635] max-w-4xl"
            style={{
              fontSize: 'clamp(2.25rem, 1.4rem + 3.2vw, 4.4rem)',
              lineHeight: 1.02,
              transform: `translateX(${editorialX}px)`,
              transition: reduced ? 'none' : 'transform 0.65s cubic-bezier(0.23, 1, 0.32, 1)',
            }}
          >
            {headline}
          </h1>
          <p
            className="mt-6 max-w-xl leading-relaxed text-[#463b34] font-serif"
            style={{
              fontSize: 'clamp(1.05rem, 0.9rem + 0.8vw, 1.35rem)',
            }}
          >
            {subhead}
          </p>

          {/* Interactive Chapter Excerpt Card */}
          <div className="pointer-events-auto mt-8 max-w-xl border-l-2 border-[#8B2635] bg-[#F6F1E7]/85 backdrop-blur-sm px-5 py-4">
            <div className="flex items-center justify-between text-xs font-mono uppercase tracking-widest text-[#8B2635]">
              <span>
                Chapter {chapter.num} · {chapter.title}
              </span>
              <span className="tabular-nums">Depth {depthPct}%</span>
            </div>
            <p className="mt-2 font-serif text-sm md:text-base text-[#2a2420] leading-relaxed">
              {readerOpen
                ? `${chapter.excerpt} Every displacement harmonic maps directly to pointer inertia and scroll cadence without reloading geometry.`
                : chapter.excerpt}
            </p>
            {archiveView && (
              <div className="mt-3 pt-3 border-t border-[#8B2635]/20 grid grid-cols-3 gap-2 font-mono text-[11px] text-[#5a4d44]">
                <span>1968 · BASEL</span>
                <span>1984 · MILAN</span>
                <span>2026 · ARCHIVE</span>
              </div>
            )}
          </div>

          <div className="pointer-events-auto mt-8 flex gap-4 flex-wrap items-center">
            <button
              type="button"
              onClick={() => setReaderOpen((v) => !v)}
              className="inline-flex items-center gap-2 border border-[#8B2635] bg-[#8B2635] px-6 py-2.5 text-sm font-medium text-[#F6F1E7] transition-colors hover:bg-[#6f1d29] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635]"
              aria-pressed={readerOpen}
            >
              {readerOpen ? 'Collapse editorial' : 'Read editorial'}
            </button>
            <button
              type="button"
              onClick={() => setArchiveView((v) => !v)}
              className="inline-flex items-center gap-2 border border-[#8B2635]/40 bg-[#F6F1E7]/85 px-6 py-2.5 text-sm font-medium text-[#8B2635] transition-colors hover:bg-[#8B2635]/10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635]"
              aria-pressed={archiveView}
            >
              {archiveView ? 'Hide archive index' : 'View archive'}
            </button>
          </div>
        </div>

        {/* Bottom Scroll Scrub Telemetry */}
        <div className="relative z-10 pointer-events-auto flex flex-wrap items-center justify-between gap-4 border-t border-[#C9B9A8]/70 bg-[#F6F1E7]/80 px-6 py-4 md:px-12">
          <span className="font-mono text-[11px] uppercase tracking-widest text-[#5a4d44]">
            {reduced ? 'Reduced Motion · Scroll Horizon' : 'Optical Horizon Scroll & Scrub'}
          </span>
          <div className="flex items-center gap-3 w-full sm:w-72">
            <input
              type="range"
              min={0}
              max={100}
              value={depthPct}
              onChange={(e) => scrollToProgress(Number(e.target.value) / 100, true)}
              aria-label="Editorial horizon depth"
              className="w-full accent-[#8B2635] cursor-pointer"
            />
            <span className="font-mono text-xs font-bold tabular-nums text-[#8B2635] w-10 text-right">
              {depthPct}%
            </span>
          </div>
        </div>
      </div>

      {/* Scrolled Editorial Folio Chapters */}
      <div className="relative z-10 pointer-events-none px-6 md:px-12 py-[12vh] pb-[18vh] space-y-[24vh]">
        {CHAPTERS.map((ch, idx) => {
          const active = idx === activeChapter;
          return (
            <article
              key={ch.id}
              className="pointer-events-auto max-w-sm ml-auto border p-5 backdrop-blur-sm transition-colors"
              style={{
                borderColor: active ? '#8B2635' : 'rgba(201,185,168,0.85)',
                backgroundColor: active ? 'rgba(246,241,231,0.96)' : 'rgba(246,241,231,0.86)',
              }}
            >
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.2em] text-[#8B2635]">
                <span>
                  CHAPTER {ch.num} · {ch.title}
                </span>
                <span className="tabular-nums">{Math.round(ch.scrollTarget * 100)}%</span>
              </div>
              <p className="mt-2 font-serif text-sm text-[#2a2420] leading-relaxed">{ch.excerpt}</p>
              <button
                type="button"
                onClick={() => {
                  setActiveChapter(idx);
                  scrollToProgress(ch.scrollTarget);
                }}
                className="mt-3 px-3 py-1 font-mono text-[11px] uppercase tracking-wider border border-[#8B2635]/40 text-[#8B2635] hover:bg-[#8B2635] hover:text-[#F6F1E7] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635]"
              >
                Read Folio {ch.num}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default COMP_103_EditorialHorizon;
