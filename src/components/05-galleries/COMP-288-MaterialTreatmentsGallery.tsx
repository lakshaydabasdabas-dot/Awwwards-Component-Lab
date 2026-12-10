import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useInteractionMode } from '../../lib/interaction/modeContext';

/**
 * Material Treatments Gallery — COMP-288
 *
 * A generative material swatch gallery featuring:
 *  • Canvas 2D fluid droplet simulations with magnetic attraction physics
 *  • Differentiated metallic, frosted-glass, and liquid surface treatments
 *  • Keyboard navigation (arrows / h / l / Escape)
 *  • prefers-reduced-motion support & zero-prop standalone mounting
 */

// <----INSERT YOUR GALLERY ITEMS----->
const TREATMENTS = [
  { name: 'BRUSHED ALUMINUM', hex: '#b8c2cc', rgb: '184, 194, 204', type: 'metal', finish: 'Anisotropic 400G', roughness: '0.28' },
  { name: 'FROSTED GLASS', hex: '#d8dee5', rgb: '216, 222, 229', type: 'glass', finish: 'Acid-Etched Silica', roughness: '0.42' },
  { name: 'LIQUID MERCURY', hex: '#8da0b0', rgb: '141, 160, 176', type: 'liquid', finish: 'Mirror Meniscus', roughness: '0.04' },
  { name: 'POLISHED GOLD', hex: '#d4af37', rgb: '212, 175, 55', type: 'metal', finish: '24K Vapor Coat', roughness: '0.12' },
  { name: 'SMOKED QUARTZ', hex: '#4a4d55', rgb: '74, 77, 85', type: 'glass', finish: 'Tinted Obsidian', roughness: '0.18' },
  { name: 'OIL SLICK', hex: '#2c3e50', rgb: '44, 62, 80', type: 'liquid', finish: 'Thin-Film Iridescent', roughness: '0.06' },
  { name: 'RAW CONCRETE', hex: '#94989e', rgb: '148, 152, 158', type: 'metal', finish: 'Cast Aggregate', roughness: '0.78' },
  { name: 'PORCELAIN', hex: '#ebe7df', rgb: '235, 231, 223', type: 'glass', finish: 'Kiln-Glazed Kaolin', roughness: '0.15' },
] as const;

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const h = () => setReduced(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return reduced;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function surfaceTreatmentStyle(type: 'metal' | 'glass' | 'liquid', hex: string): React.CSSProperties {
  if (type === 'metal') {
    return {
      background: `repeating-linear-gradient(108deg, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.08) 1px, transparent 1px, transparent 4px), linear-gradient(135deg, ${hex} 0%, #262930 55%, ${hex} 100%)`,
    };
  }
  if (type === 'glass') {
    return {
      background: `radial-gradient(circle at 28% 22%, rgba(255,255,255,0.52) 0%, transparent 55%), linear-gradient(145deg, ${hex}cc 0%, #1d2129 100%)`,
      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45)',
    };
  }
  return {
    background: `radial-gradient(circle at 70% 25%, rgba(255,255,255,0.45) 0%, transparent 40%), linear-gradient(160deg, #1b2838 0%, ${hex} 50%, #0f1722 100%)`,
  };
}

export function MaterialTreatmentsGallery() {
  const reduced = useReducedMotion();
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';

  const outerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  const [activeIdx, setActiveIdx] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const activeIdxRef = useRef(0);
  activeIdxRef.current = activeIdx;
  const isScrollModeRef = useRef(isScrollMode);
  isScrollModeRef.current = isScrollMode;
  const scrollTargetRef = useRef(0);
  const scrollSmoothRef = useRef(0);
  const scrollVelRef = useRef(0);

  const pointerRef = useRef({ x: 320, y: 260 });
  const targetPointerRef = useRef({ x: 320, y: 260 });

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    targetPointerRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'l') {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % TREATMENTS.length);
    } else if (e.key === 'ArrowLeft' || e.key === 'h') {
      e.preventDefault();
      setActiveIdx((i) => (i + TREATMENTS.length - 1) % TREATMENTS.length);
    } else if (e.key === 'Escape') {
      setActiveIdx(0);
    }
  }, []);

  // Showcase Scroll Mode: track container/window/wheel progress and scrub swatch reel
  useEffect(() => {
    if (!isScrollMode) {
      scrollTargetRef.current = 0;
      scrollSmoothRef.current = 0;
      scrollVelRef.current = 0;
      setScrollProgress(0);
      return undefined;
    }

    const outerEl = outerRef.current;
    if (!outerEl || typeof window === 'undefined') return undefined;

    const findScrollAncestor = (el: HTMLElement): HTMLElement | null => {
      const stage = el.closest('[data-showcase-scroll-stage="true"]');
      if (stage instanceof HTMLElement) return stage;
      let parent = el.parentElement;
      while (parent && parent !== document.body && parent !== document.documentElement) {
        const oy = window.getComputedStyle(parent).overflowY;
        if (oy === 'auto' || oy === 'scroll' || oy === 'overlay') return parent;
        parent = parent.parentElement;
      }
      return null;
    };

    const scrollAncestor = findScrollAncestor(outerEl);

    const getMetrics = () => {
      if (scrollAncestor && scrollAncestor.scrollHeight > scrollAncestor.clientHeight + 2) {
        return {
          offset: scrollAncestor.scrollTop,
          max: scrollAncestor.scrollHeight - scrollAncestor.clientHeight,
        };
      }
      const docEl = document.documentElement;
      const docMax = docEl.scrollHeight - window.innerHeight;
      if (docMax > outerEl.offsetHeight * 1.5) {
        const rect = outerEl.getBoundingClientRect();
        const travel = Math.max(1, outerEl.offsetHeight - window.innerHeight);
        return { offset: Math.max(0, Math.min(travel, -rect.top)), max: travel };
      }
      if (docMax > 2) return { offset: window.scrollY, max: docMax };
      return { offset: 0, max: 0 };
    };

    let lastState = -1;
    let lastMappedIdx = -1;
    let sawNativeScroll = false;

    const applyProgress = (raw: number) => {
      const clamped = Math.max(0, Math.min(1, raw));
      const delta = clamped - scrollTargetRef.current;
      scrollTargetRef.current = clamped;
      scrollVelRef.current = Math.max(-1, Math.min(1, scrollVelRef.current + delta * 14));
      if (Math.abs(clamped - lastState) > 0.002 || clamped === 0 || clamped === 1) {
        lastState = clamped;
        setScrollProgress(clamped);
      }
      const nextIdx = Math.min(TREATMENTS.length - 1, Math.max(0, Math.floor(clamped * TREATMENTS.length)));
      if (nextIdx !== lastMappedIdx) {
        lastMappedIdx = nextIdx;
        setActiveIdx(nextIdx);
      }
    };

    const syncFromScroll = () => {
      sawNativeScroll = true;
      const { offset, max } = getMetrics();
      if (max > 0) applyProgress(offset / max);
    };

    let wheelTimer = 0;
    let wheelRaf = 0;
    let pendingDelta = 0;
    const onWheel = (e: WheelEvent) => {
      const before = getMetrics();
      pendingDelta += e.deltaY;
      sawNativeScroll = false;
      if (before.max <= 2) {
        if (wheelRaf) return;
        wheelRaf = requestAnimationFrame(() => {
          wheelRaf = 0;
          const d = pendingDelta;
          pendingDelta = 0;
          applyProgress(scrollTargetRef.current + d * 0.00075);
        });
        return;
      }
      if (wheelTimer) window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => {
        wheelTimer = 0;
        const d = pendingDelta;
        pendingDelta = 0;
        const after = getMetrics();
        if (!sawNativeScroll && Math.abs(after.offset - before.offset) < 0.5) {
          applyProgress(scrollTargetRef.current + d * 0.00075);
        }
      }, 60);
    };

    syncFromScroll();
    scrollAncestor?.addEventListener('scroll', syncFromScroll, { passive: true });
    window.addEventListener('scroll', syncFromScroll, { passive: true });
    window.addEventListener('resize', syncFromScroll);
    outerEl.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      if (wheelRaf) cancelAnimationFrame(wheelRaf);
      if (wheelTimer) window.clearTimeout(wheelTimer);
      scrollAncestor?.removeEventListener('scroll', syncFromScroll);
      window.removeEventListener('scroll', syncFromScroll);
      window.removeEventListener('resize', syncFromScroll);
      outerEl.removeEventListener('wheel', onWheel);
    };
  }, [isScrollMode]);

  // Canvas 2D fluid droplet field
  useEffect(() => {
    const container = stageRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || reduced) return;

    // <----INSERT YOUR GALLERY ITEMS----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = Math.max(container.clientWidth, 320);
    let height = Math.max(container.clientHeight, 480);
    pointerRef.current = { x: width * 0.5, y: height * 0.45 };
    targetPointerRef.current = { x: width * 0.5, y: height * 0.45 };

    const onResize = () => {
      width = Math.max(container.clientWidth, 1);
      height = Math.max(container.clientHeight, 1);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    onResize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize);

    const droplets = Array.from({ length: 24 }, (_, i) => {
      const r = 12 + Math.random() * 24;
      const t = TREATMENTS[i % TREATMENTS.length];
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.7,
        vy: (Math.random() - 0.5) * 0.7,
        baseR: r,
        rgb: t.rgb,
        alpha: 0.22 + Math.random() * 0.16,
      };
    });

    let disposed = false;
    let last = performance.now();

    const draw = (now: number) => {
      if (disposed) return;
      const dt = Math.min((now - last) / 16.67, 2.5);
      last = now;

      pointerRef.current.x = lerp(pointerRef.current.x, targetPointerRef.current.x, 0.14);
      pointerRef.current.y = lerp(pointerRef.current.y, targetPointerRef.current.y, 0.14);

      const scrollActive = isScrollModeRef.current;
      if (scrollActive) {
        scrollSmoothRef.current += (scrollTargetRef.current - scrollSmoothRef.current) * 0.14;
        scrollVelRef.current *= 0.9;
      } else {
        scrollSmoothRef.current = 0;
        scrollVelRef.current = 0;
      }
      const sp = scrollActive ? scrollSmoothRef.current : 0;
      const sv = scrollActive ? scrollVelRef.current : 0;

      ctx.clearRect(0, 0, width, height);

      const activeRgb = TREATMENTS[activeIdxRef.current].rgb;

      for (let i = 0; i < droplets.length; i++) {
        const d = droplets[i];
        const dx = pointerRef.current.x - d.x;
        const dy = pointerRef.current.y - d.y;
        const dist = Math.hypot(dx, dy);
        const force = Math.max(0, 1 - dist / 240);
        d.vx += (dx / (dist || 1)) * force * 0.45 * dt - sv * 2.2 * dt;
        d.vy += (dy / (dist || 1)) * force * 0.45 * dt + (scrollActive ? Math.sin(sp * Math.PI * 6 + i) * 0.18 * dt : 0);
        d.vx *= 0.92;
        d.vy *= 0.92;
        d.x += d.vx * dt;
        d.y += d.vy * dt;

        if (d.x - d.baseR < 0) {
          d.x = d.baseR;
          d.vx *= -1;
        }
        if (d.x + d.baseR > width) {
          d.x = width - d.baseR;
          d.vx *= -1;
        }
        if (d.y - d.baseR < 0) {
          d.y = d.baseR;
          d.vy *= -1;
        }
        if (d.y + d.baseR > height) {
          d.y = height - d.baseR;
          d.vy *= -1;
        }

        const pulse = 1 + Math.sin(now * 0.0025 + i) * 0.2 + force * 0.4 + Math.min(0.45, Math.abs(sv) * 0.55);
        const r = d.baseR * pulse;
        const tint = i % 3 === 0 ? activeRgb : d.rgb;

        // Soft outer meniscus halo + crisp droplet core without per-frame gradient allocations
        ctx.fillStyle = `rgba(${tint}, ${d.alpha * 0.4})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, r * 1.45, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(${tint}, ${d.alpha + force * 0.25})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = `rgba(${activeRgb}, 0.16)`;
      ctx.lineWidth = 1;
      for (let i = 0; i < droplets.length; i++) {
        for (let j = i + 1; j < droplets.length; j++) {
          const a = droplets[i];
          const b = droplets[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 19600) {
            ctx.globalAlpha = 1 - Math.sqrt(distSq) / 140;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafIdSafe(rafRef.current));
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, [reduced]);

  const active = TREATMENTS[activeIdx];
  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <section
      ref={outerRef}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="Material treatments gallery"
      className={
        'relative bg-[#0a0b0e] text-white transition-all duration-500 ' +
        (isScrollMode ? 'min-h-[250vh] overflow-x-clip ' : 'overflow-hidden min-h-[680px] ') +
        (reduced ? '!duration-0 !transition-none' : '')
      }
    >
      <div
        ref={stageRef}
        onMouseMove={handleMouseMove}
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip overflow-y-clip flex flex-col justify-between'
            : 'relative w-full min-h-[680px]'
        }
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full z-0 block pointer-events-none"
          aria-hidden="true"
        />

        {/* Swatch gallery */}
        <div
          className={
            isScrollMode
              ? 'relative z-10 w-full h-full flex flex-col justify-between p-6 md:p-10 max-w-[1400px] mx-auto'
              : 'relative z-10 p-8 md:p-12 max-w-[1400px] mx-auto'
          }
        >
          <div className={`flex flex-wrap justify-between items-end gap-4 ${isScrollMode ? 'mb-4' : 'mb-10 md:mb-14'}`}>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.45em] text-[#d4af37] block mb-2">
                MATERIAL SWATCHES
              </span>
              <h2 className="text-4xl md:text-6xl font-black leading-none tracking-tighter">
                TREATMENTS
              </h2>
            </div>

            {isScrollMode && (
              <div className="flex items-center gap-3 px-3.5 py-1.5 rounded-full bg-[#0f1116]/85 border border-[#d4af37]/35 backdrop-blur-xs">
                <span className="text-[11px] font-mono font-bold tracking-[0.22em] text-[#d4af37] uppercase">
                  SCROLL · {String(scrollPct).padStart(2, '0')}%
                </span>
                <span className="w-20 h-[2px] bg-white/15 overflow-hidden rounded-full">
                  <span
                    className="block h-full bg-[#d4af37]"
                    style={{ width: `${scrollPct}%` }}
                  />
                </span>
                <span className="text-[11px] font-mono text-white/75">
                  {String(activeIdx + 1).padStart(2, '0')}/{String(TREATMENTS.length).padStart(2, '0')}
                </span>
              </div>
            )}

            <div className="text-right">
              <span className="text-xs font-mono tracking-widest text-white/55 block">
                {String(activeIdx + 1).padStart(2, '0')} / {String(TREATMENTS.length).padStart(2, '0')}
              </span>
              <span className="text-sm font-bold text-[#d4af37] tracking-wider">
                {active.name}
              </span>
            </div>
          </div>

          {isScrollMode ? (
            <div className="w-full overflow-hidden py-3 my-auto" role="tablist" aria-label="Material treatments reel">
              <div style={{ transform: `translate3d(${scrollProgress * 100}%, 0, 0)` }} className="w-full">
                <div
                  style={{ transform: `translate3d(${-scrollProgress * 100}%, 0, 0)` }}
                  className="inline-flex min-w-full w-max items-center gap-5 md:gap-6 px-1"
                >
                  {TREATMENTS.map((t, i) => {
                    const isActive = i === activeIdx;
                    const dist = Math.abs(scrollProgress * (TREATMENTS.length - 1) - i);
                    const yShift = reduced ? 0 : isActive ? -8 : Math.min(12, dist * 4);
                    const scale = reduced ? 1 : isActive ? 1.04 : Math.max(0.92, 1 - dist * 0.03);
                    return (
                      <button
                        key={t.name}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveIdx(i)}
                        className={
                          'relative w-[195px] sm:w-[225px] md:w-[240px] shrink-0 overflow-hidden group border text-left ' +
                          'aspect-[4/5] rounded-sm transition-colors duration-300 cursor-pointer ' +
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37] ' +
                          (isActive
                            ? 'border-[#d4af37] shadow-[0_0_36px_rgba(212,175,55,0.28)]'
                            : 'border-white/15 hover:border-white/40') +
                          (reduced ? ' !duration-0 !transition-none' : '')
                        }
                        style={{ transform: `translate3d(0, ${yShift}px, 0) scale(${scale})` }}
                        aria-pressed={isActive}
                        aria-label={t.name}
                      >
                        <div className="absolute inset-0" style={surfaceTreatmentStyle(t.type, t.hex)} />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
                        <div className="absolute top-3 right-3 px-2 py-0.5 bg-black/65 border border-white/15 text-[9px] font-mono tracking-widest text-white/80">
                          {t.hex.toUpperCase()}
                        </div>
                        <div className="absolute bottom-0 left-0 p-4 w-full">
                          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#d4af37] block mb-0.5">
                            {t.type}
                          </span>
                          <span className="text-sm font-semibold text-white block leading-snug">
                            {t.name}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5 md:gap-7">
              {TREATMENTS.map((t, i) => {
                const isActive = i === activeIdx;
                return (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => setActiveIdx(i)}
                    className={
                      'relative overflow-hidden group border text-left ' +
                      'aspect-[4/5] rounded-sm transition-all duration-300 cursor-pointer ' +
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37] ' +
                      (isActive
                        ? 'border-[#d4af37] shadow-[0_0_36px_rgba(212,175,55,0.22)] -translate-y-1'
                        : 'border-white/15 hover:border-white/40 hover:-translate-y-0.5') +
                      (reduced ? ' !duration-0 !transition-none !translate-y-0' : '')
                    }
                    aria-pressed={isActive}
                    aria-label={t.name}
                  >
                    <div className="absolute inset-0" style={surfaceTreatmentStyle(t.type, t.hex)} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
                    <div className="absolute top-3 right-3 px-2 py-0.5 bg-black/65 border border-white/15 text-[9px] font-mono tracking-widest text-white/80">
                      {t.hex.toUpperCase()}
                    </div>
                    <div className="absolute bottom-0 left-0 p-4 w-full">
                      <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#d4af37] block mb-0.5">
                        {t.type}
                      </span>
                      <span className="text-sm font-semibold text-white block leading-snug">
                        {t.name}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Detail panel */}
          <div className={`${isScrollMode ? 'mt-4 p-5' : 'mt-10 md:mt-14 p-6'} pl-5 border-l-2 border-[#d4af37]/60 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-[#0f1116]/75 backdrop-blur-sm`}>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[0.35em] text-[#d4af37] block mb-1">
                ACTIVE SPECIMEN · {active.finish}
              </span>
              <h3 className="text-xl md:text-2xl font-extrabold tracking-tight text-white mb-2">
                {active.name}
              </h3>
              <p className="text-white/70 text-sm leading-relaxed max-w-[46ch]">
                A {active.type} material treatment paired with {isScrollMode ? 'scroll-reactive' : 'pointer-reactive'} fluid physics
                and surface-matched meniscus refraction.
              </p>
            </div>
            <div className="flex gap-8 font-mono text-xs shrink-0">
              <div>
                <span className="text-white/45 block uppercase tracking-widest mb-1">Roughness</span>
                <span className="text-white font-semibold">{active.roughness}</span>
              </div>
              <div>
                <span className="text-white/45 block uppercase tracking-widest mb-1">Tone</span>
                <span className="text-white font-semibold">{active.hex.toUpperCase()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SVG turbulence filter */}
      <svg style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }} aria-hidden="true">
        <defs>
          <filter id="treatments-turbulence" x="-50%" y="-50%" width="200%" height="200%">
            <feTurbulence type="turbulence" baseFrequency="0.02" numOctaves="3" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="8" />
          </filter>
        </defs>
      </svg>
    </section>
  );
}

function rafIdSafe(id: number): number {
  return id || 0;
}

export default MaterialTreatmentsGallery;
