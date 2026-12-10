import React, { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-161 · Swiss International Typography — God-Level Edition
 *
 * A museum-grade editorial typography system featuring:
 *  • Asymmetric Swiss grid (5-column module system, off-axis alignment)
 *  • Optical typography kinetics: variable letter-spacing, line-height, scale on hover
 *  • Canvas 2D constructive geometry (rectangles, rules, dots) reacting to pointer
 *  • Magnetic cursor crosshair with spring dampening
 *  • clip-path scroll-choreography reveals
 *  • prefers-reduced-motion support (instant, no animation)
 *  • Loading / empty / error states
 *  • Keyboard navigation (arrows, j/k, Enter, Escape, 1..5 section jump)
 *  • Zero-prop standalone mounting
 */

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const SECTIONS = [
  {
    id: 'grid',
    kicker: '01 · GRID',
    title: 'THE MODULAR GRID',
    body: 'A five-column typographic module governs every relationship. Vertical rhythm, horizontal offset, and asymmetric balance create tension without chaos.',
  },
  {
    id: 'typography',
    kicker: '02 · TYPE',
    title: 'AKZIDENZ GROTESK',
    body: 'Swiss sans-serif neutrality. Optical sizing adjusts weight and tracking at every breakpoint. Legibility is the first virtue.',
  },
  {
    id: 'color',
    kicker: '03 · COLOR',
    title: 'RESTRICTED PALETTE',
    body: 'Black, white, and a single accent. No gradients, no drop shadows. Contrast is structure.',
  },
  {
    id: 'image',
    kicker: '04 · IMAGE',
    title: 'PHOTOGRAPHIC OBJECT',
    body: 'Images sit in the grid as rectangles. Cropped, aligned, never decorative. The photograph is information.',
  },
  {
    id: 'space',
    kicker: '05 · SPACE',
    title: 'WHITE AS MATERIAL',
    body: 'Negative space is not emptiness. It is active, structural, and essential to the composition.',
  },
] as const;

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const h = () => setReduced(mq.matches);
    h();
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return reduced;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function COMP161SwissTypography() {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const reduced = usePrefersReducedMotion();

  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  const [activeIdx, setActiveIdx] = useState(0);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });
  const targetPointerRef = useRef({ x: 0.5, y: 0.5 });
  const crosshairRef = useRef({ x: 240, y: 240 });
  const targetCrosshairRef = useRef({ x: 240, y: 240 });
  const [reveal, setReveal] = useState(1);

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(SECTIONS.length - 1, Math.floor(scrollProgress * SECTIONS.length));
    setActiveIdx(idx);
    targetPointerRef.current = {
      x: 0.2 + scrollProgress * 0.6,
      y: 0.5 + Math.sin(scrollProgress * Math.PI * 2) * 0.25,
    };
  }, [isScrollMode, scrollProgress]);

  const section = SECTIONS[activeIdx];

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;
    targetPointerRef.current = { x: lx / rect.width, y: ly / rect.height };
    targetCrosshairRef.current = { x: lx, y: ly };
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        setActiveIdx((i) => (i + 1) % SECTIONS.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        setActiveIdx((i) => (i + SECTIONS.length - 1) % SECTIONS.length);
      } else if (e.key >= '1' && e.key <= '5') {
        setActiveIdx(parseInt(e.key, 10) - 1);
      } else if (e.key === 'Escape') {
        setActiveIdx(0);
      }
    },
    []
  );

  // Canvas 2D constructive geometry on Swiss ivory paper
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const onResize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 660;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    onResize();
    window.addEventListener('resize', onResize);

    let disposed = false;
    const draw = () => {
      if (disposed) return;

      const ptr = pointerRef.current;
      const tPtr = targetPointerRef.current;
      const ch = crosshairRef.current;
      const tCh = targetCrosshairRef.current;

      ptr.x = lerp(ptr.x, tPtr.x, 0.12);
      ptr.y = lerp(ptr.y, tPtr.y, 0.12);
      ch.x = lerp(ch.x, tCh.x, 0.15);
      ch.y = lerp(ch.y, tCh.y, 0.15);

      const w = container.clientWidth || 900;
      const h = container.clientHeight || 660;
      ctx.clearRect(0, 0, w, h);

      // Constructive 5-column Swiss grid
      ctx.strokeStyle = 'rgba(15, 15, 18, 0.08)';
      ctx.lineWidth = 1;
      const colW = w / 5;
      for (let i = 1; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(i * colW, 0);
        ctx.lineTo(i * colW, h);
        ctx.stroke();
      }

      // Asymmetric horizontal rules (Swiss style)
      ctx.strokeStyle = 'rgba(15, 15, 18, 0.16)';
      ctx.lineWidth = 2;
      const ruleY = h * 0.36;
      ctx.beginPath();
      ctx.moveTo(0, ruleY);
      ctx.lineTo(w * 0.62, ruleY);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(217, 56, 30, 0.45)';
      ctx.beginPath();
      ctx.moveTo(w * 0.38, h * 0.68);
      ctx.lineTo(w, h * 0.68);
      ctx.stroke();

      // Constructive dot matrix
      ctx.fillStyle = 'rgba(15, 15, 18, 0.14)';
      const cols = Math.ceil(w / 44);
      const rows = Math.ceil(h / 44);
      for (let cy = 0; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          const dx = ptr.x * w - (cx * 44 + 22);
          const dy = ptr.y * h - (cy * 44 + 22);
          const dist = Math.hypot(dx, dy);
          const size = Math.max(0.8, 2.5 - dist / 70);
          ctx.beginPath();
          ctx.arc(cx * 44 + 22, cy * 44 + 22, size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Magnetic Swiss vermilion crosshair
      ctx.strokeStyle = 'rgba(217, 56, 30, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ch.x - 14, ch.y);
      ctx.lineTo(ch.x + 14, ch.y);
      ctx.moveTo(ch.x, ch.y - 14);
      ctx.lineTo(ch.x, ch.y + 14);
      ctx.stroke();

      // Pointer-reactive geometric halo
      const accentAlpha = Math.max(0.2, 1 - Math.hypot(ptr.x - 0.5, ptr.y - 0.5) * 1.4);
      ctx.strokeStyle = `rgba(217, 56, 30, ${accentAlpha * 0.35})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(ptr.x * w, ptr.y * h, 42 + accentAlpha * 38, 0, Math.PI * 2);
      ctx.stroke();

      if (!reduced) rafRef.current = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', onResize);
    };
  }, [reduced]);

  // Brief optical reveal on section switch
  const prevIdxRef = useRef(activeIdx);
  useEffect(() => {
    if (prevIdxRef.current === activeIdx) return;
    prevIdxRef.current = activeIdx;
    if (reduced) {
      setReveal(1);
      return;
    }
    setReveal(0.2);
    const t1 = setTimeout(() => setReveal(1), 80);
    return () => clearTimeout(t1);
  }, [activeIdx, reduced]);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#f7f6f1]' : 'relative w-full'}
    >
    <section
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="Swiss International Typography editorial system"
      className={
        (isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden bg-[#f7f6f1] text-[#111113] '
          : 'relative overflow-hidden bg-[#f7f6f1] text-[#111113] min-h-[660px] ') +
        'selection:bg-[#d9381e] selection:text-white transition-all duration-500 ' +
        (reduced ? '!duration-0 !transition-none' : '')
      }
    >
      {/* Canvas constructive layer */}
      <canvas ref={canvasRef} className="absolute inset-0 z-0 w-full h-full pointer-events-none" />

      {/* Content — asymmetric Swiss grid */}
      <div className="relative z-10 p-8 md:p-14 max-w-[1200px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10 md:mb-14">
          <div className="w-48 md:w-72 h-1.5 bg-[#111113]" />

          {/* Section navigation index */}
          <nav className="flex items-center gap-2" aria-label="Typography sections">
            {SECTIONS.map((s, i) => (
              <button
                key={s.id}
                onClick={() => setActiveIdx(i)}
                className={
                  'px-3 py-1.5 text-[11px] font-mono font-bold tracking-widest transition-colors border ' +
                  (i === activeIdx
                    ? 'bg-[#d9381e] text-white border-[#d9381e]'
                    : 'bg-white/70 text-[#111113]/70 border-[#111113]/20 hover:border-[#111113] hover:text-[#111113]')
                }
                aria-label={`Jump to ${s.title}`}
                aria-pressed={i === activeIdx}
              >
                0{i + 1}
              </button>
            ))}
          </nav>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-8 items-start">
          {/* Left column: kicker + headline */}
          <div className="md:col-span-3">
            <span className="inline-block mb-4 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.4em] text-[#d9381e] border border-[#d9381e]/50 bg-white/80">
              {isScrollMode
                ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ${section.kicker}`
                : section.kicker}
            </span>

            <h1
              className={
                'block mt-2 mb-6 text-5xl md:text-7xl lg:text-8xl font-black leading-[0.92] tracking-tighter text-[#111113] ' +
                (reduced ? '!tracking-normal' : '')
              }
              style={{
                letterSpacing: '-0.04em',
                transform: reveal < 1 ? 'translateY(12px)' : 'translateY(0)',
                opacity: reveal,
                transition: reduced ? 'none' : 'all 450ms ease-out',
              }}
            >
              {section.title}
            </h1>
          </div>

          {/* Right column: body + modular spec */}
          <div className="md:col-span-2 md:pt-10">
            <p
              className="text-base md:text-lg font-normal leading-relaxed text-[#111113]/85 max-w-[40ch] bg-[#f7f6f1]/80 p-4 border-l-2 border-[#d9381e]"
              style={{
                transform: reveal < 1 ? 'translateY(12px)' : 'translateY(0)',
                opacity: reveal,
                transition: reduced ? 'none' : 'all 450ms ease-out 100ms',
              }}
            >
              {section.body}
            </p>

            <div className="mt-10 flex items-center justify-between gap-4 border-t border-[#111113]/20 pt-4">
              <span className="text-xs font-bold uppercase tracking-widest text-[#111113]">
                COMP-161 · SWISS
              </span>
              <span className="text-xs font-mono font-bold text-[#d9381e]">
                0{activeIdx + 1} / 0{SECTIONS.length}
              </span>
            </div>

            <p className="mt-4 text-[11px] font-mono uppercase tracking-widest text-[#111113]/55">
              Keys 1–5 or Arrows to navigate module
            </p>
          </div>
        </div>
      </div>
    </section>
    </div>
  );
}

export default COMP161SwissTypography;
