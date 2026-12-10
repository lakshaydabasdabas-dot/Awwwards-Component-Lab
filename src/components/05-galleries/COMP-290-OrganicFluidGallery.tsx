import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useInteractionMode } from '../../lib/interaction/modeContext';

/**
 * Organic Fluid Gallery — COMP-290
 *
 * A generative organic fluid composition featuring:
 *  • Canvas 2D metaball fluid simulation with viscous bridge connectors
 *  • Magnetic pointer attraction with spring-damped motion
 *  • Interactive palette shifting and live fluid regeneration
 *  • prefers-reduced-motion support & zero-prop standalone mounting
 */

// <----INSERT YOUR GALLERY ITEMS----->
const PALETTES = [
  { name: 'AURIC GOLD', hex: '#d4af37', rgb: '212, 175, 55', ink: '#0a0b0e' },
  { name: 'CHAMPAGNE', hex: '#c8b49e', rgb: '200, 180, 158', ink: '#0a0b0e' },
  { name: 'GLACIAL STEEL', hex: '#7aa2c4', rgb: '122, 162, 196', ink: '#0a0b0e' },
  { name: 'TEAL MERCURY', hex: '#4fd1c5', rgb: '79, 209, 197', ink: '#0a0b0e' },
  { name: 'WARM IVORY', hex: '#f3efe6', rgb: '243, 239, 230', ink: '#0a0b0e' },
] as const;

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function OrganicFluidGallery() {
  const outerRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const drawOnceRef = useRef<(() => void) | null>(null);
  const scrollTargetRef = useRef(0);
  const scrollCurrentRef = useRef(0);
  const scrollVelRef = useRef(0);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const isScrollModeRef = useRef(isScrollMode);

  const [active, setActive] = useState(0);
  const [regenSeed, setRegenSeed] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const activeRef = useRef(0);
  activeRef.current = active;

  const reduced = useReducedMotion();
  const pointerRef = useRef({ x: 360, y: 300 });
  const targetPointerRef = useRef({ x: 360, y: 300 });

  useEffect(() => {
    if (reduced) drawOnceRef.current?.();
  }, [active, reduced]);

  useEffect(() => {
    isScrollModeRef.current = isScrollMode;
    if (!isScrollMode) {
      scrollTargetRef.current = 0;
      scrollCurrentRef.current = 0;
      scrollVelRef.current = 0;
      setScrollProgress(0);
      drawOnceRef.current?.();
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
      if (reduced) {
        scrollCurrentRef.current = p;
        drawOnceRef.current?.();
      }
      setScrollProgress(p);
      const nextIdx = Math.min(PALETTES.length - 1, Math.floor(p * PALETTES.length));
      setActive((prev) => (prev === nextIdx ? prev : nextIdx));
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
  }, [isScrollMode, reduced]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    targetPointerRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }, []);

  const shiftPalette = useCallback(() => {
    setActive((i) => (i + 1) % PALETTES.length);
  }, []);

  const regenerate = useCallback(() => {
    setRegenSeed((s) => s + 1);
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.key === 'ArrowRight' || e.key === 'l') {
        e.preventDefault();
        shiftPalette();
      } else if (e.key === 'ArrowLeft' || e.key === 'h') {
        e.preventDefault();
        setActive((i) => (i + PALETTES.length - 1) % PALETTES.length);
      } else if (e.key === ' ') {
        e.preventDefault();
        regenerate();
      } else if (e.key === 'Escape') {
        setActive(0);
      }
    },
    [shiftPalette, regenerate]
  );

  // Canvas 2D metaball fluid
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    // <----INSERT YOUR GALLERY ITEMS----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = Math.max(container.clientWidth, 320);
    let height = Math.max(container.clientHeight, 520);
    pointerRef.current = { x: width * 0.62, y: height * 0.48 };
    targetPointerRef.current = { x: width * 0.62, y: height * 0.48 };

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

    const balls = Array.from({ length: 14 }, (_, i) => {
      const baseR = 24 + Math.random() * 44;
      return {
        x: width * (0.18 + Math.random() * 0.72),
        y: height * (0.15 + Math.random() * 0.72),
        vx: (Math.random() - 0.5) * 1.1,
        vy: (Math.random() - 0.5) * 1.1,
        baseR,
        paletteIdx: i % PALETTES.length,
        phase: Math.random() * Math.PI * 2,
      };
    });

    let last = performance.now();
    let disposed = false;

    const renderFrame = (now: number) => {
      if (disposed) return;
      const dt = Math.min((now - last) / 16.67, 2.5);
      last = now;

      pointerRef.current.x = lerp(pointerRef.current.x, targetPointerRef.current.x, 0.13);
      pointerRef.current.y = lerp(pointerRef.current.y, targetPointerRef.current.y, 0.13);

      if (!reduced) {
        scrollCurrentRef.current += (scrollTargetRef.current - scrollCurrentRef.current) * 0.14;
        scrollVelRef.current *= 0.9;
      } else {
        scrollCurrentRef.current = scrollTargetRef.current;
        scrollVelRef.current = 0;
      }
      const scrollProg = isScrollModeRef.current ? scrollCurrentRef.current : 0;
      const scrollVel = isScrollModeRef.current ? scrollVelRef.current : 0;

      ctx.clearRect(0, 0, width, height);

      const primary = PALETTES[activeRef.current];

      // Viscous bridge ribbons between nearby metaballs
      for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
          const a = balls[i];
          const b = balls[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const threshold = a.baseR + b.baseR + 115 + Math.abs(scrollVel) * 55;
          if (dist < threshold && dist > 1) {
            const strength = 1 - dist / threshold;
            const nx = -dy / dist;
            const ny = dx / dist;
            const mx = (a.x + b.x) * 0.5;
            const my = (a.y + b.y) * 0.5;
            const neck = Math.min(a.baseR, b.baseR) * 0.42 * strength;

            ctx.fillStyle = `rgba(${primary.rgb}, ${(0.24 * strength).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x + nx * a.baseR * 0.5, a.y + ny * a.baseR * 0.5);
            ctx.quadraticCurveTo(mx + nx * neck, my + ny * neck, b.x + nx * b.baseR * 0.5, b.y + ny * b.baseR * 0.5);
            ctx.lineTo(b.x - nx * b.baseR * 0.5, b.y - ny * b.baseR * 0.5);
            ctx.quadraticCurveTo(mx - nx * neck, my - ny * neck, a.x - nx * a.baseR * 0.5, a.y - ny * a.baseR * 0.5);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // Draw fluid metaballs
      const scrollFocalX = width * (0.2 + scrollProg * 0.6);
      const scrollFocalY = height * (0.48 + Math.sin(scrollProg * Math.PI * 2) * 0.18);
      for (const b of balls) {
        if (!reduced) {
          const dx = pointerRef.current.x - b.x;
          const dy = pointerRef.current.y - b.y;
          const dist = Math.hypot(dx, dy);
          const force = Math.max(0, 1 - dist / 280);
          b.vx += (dx / (dist || 1)) * force * 0.55 * dt;
          b.vy += (dy / (dist || 1)) * force * 0.55 * dt;
          if (isScrollModeRef.current) {
            const sdx = scrollFocalX - b.x;
            const sdy = scrollFocalY - b.y;
            const sdist = Math.hypot(sdx, sdy) || 1;
            b.vx += (sdx / sdist) * 0.18 * dt + Math.cos(b.phase + scrollProg * Math.PI * 2) * Math.abs(scrollVel) * 0.85 * dt;
            b.vy += (sdy / sdist) * 0.18 * dt + scrollVel * 0.55 * dt;
          }
          b.vx *= 0.92;
          b.vy *= 0.92;
          b.x += b.vx * dt;
          b.y += b.vy * dt;

          if (b.x - b.baseR < 0) {
            b.x = b.baseR;
            b.vx *= -1;
          }
          if (b.x + b.baseR > width) {
            b.x = width - b.baseR;
            b.vx *= -1;
          }
          if (b.y - b.baseR < 0) {
            b.y = b.baseR;
            b.vy *= -1;
          }
          if (b.y + b.baseR > height) {
            b.y = height - b.baseR;
            b.vy *= -1;
          }
        }

        const pulse = reduced ? 1 : 1 + Math.sin(now * 0.0022 + b.phase) * 0.16;
        const r = b.baseR * pulse;
        const p = b.paletteIdx % 2 === 0 ? primary : PALETTES[(activeRef.current + b.paletteIdx) % PALETTES.length];

        // Outer luminous aura
        ctx.fillStyle = `rgba(${p.rgb}, 0.16)`;
        ctx.beginPath();
        ctx.arc(b.x, b.y, r * 1.35, 0, Math.PI * 2);
        ctx.fill();

        // Main fluid body
        ctx.fillStyle = `rgba(${p.rgb}, 0.55)`;
        ctx.beginPath();
        ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
        ctx.fill();

        // Specular highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.beginPath();
        ctx.arc(b.x - r * 0.28, b.y - r * 0.28, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduced) {
        rafRef.current = requestAnimationFrame(renderFrame);
      }
    };

    drawOnceRef.current = () => renderFrame(performance.now());
    rafRef.current = requestAnimationFrame(renderFrame);

    return () => {
      disposed = true;
      drawOnceRef.current = null;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, [reduced, regenSeed]);

  const palette = PALETTES[active];

  return (
    <section
      ref={outerRef}
      onMouseMove={handleMouseMove}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="Organic fluid gallery"
      className={
        (isScrollMode
          ? 'relative bg-[#0a0b0e] text-white min-h-[250vh] overflow-x-clip '
          : 'relative overflow-hidden bg-[#0a0b0e] text-white min-h-[680px] flex flex-col justify-between ') +
        'transition-colors duration-500 ' +
        (reduced ? '!duration-0 !transition-none' : '')
      }
    >
      <div
        ref={containerRef}
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip overflow-y-hidden flex flex-col justify-between'
            : 'relative w-full min-h-[680px] flex-1 flex flex-col justify-between'
        }
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full z-0 block"
          aria-hidden="true"
        />

        <div
          className={`relative z-10 max-w-[1200px] w-full mx-auto flex-1 flex flex-col justify-between pointer-events-none ${
            isScrollMode ? 'p-6 md:p-10' : 'p-8 md:p-14'
          }`}
        >
          <div className="flex flex-wrap justify-between items-start gap-6">
            <div>
              <span
                className="text-[11px] font-bold uppercase tracking-[0.45em] block mb-3"
                style={{ color: palette.hex }}
              >
                ORGANIC FLUID
              </span>
              <h2 className="text-5xl md:text-8xl font-black leading-none tracking-tighter text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.8)]">
                METABALLS
              </h2>
            </div>

            <div className="text-left md:text-right bg-[#0a0b0e]/70 backdrop-blur-sm border border-white/10 px-4 py-3">
              {isScrollMode && (
                <div className="flex items-center md:justify-end gap-2.5 mb-1.5 text-[10px] font-mono tracking-[0.22em] text-white/80">
                  <span>SCROLL · {String(Math.round(scrollProgress * 100)).padStart(2, '0')}%</span>
                  <span className="w-14 h-[2px] bg-white/15 overflow-hidden block" aria-hidden="true">
                    <span
                      className="block h-full"
                      style={{ width: `${Math.round(scrollProgress * 100)}%`, backgroundColor: palette.hex }}
                    />
                  </span>
                  <span className="text-white/55">0{active + 1}/0{PALETTES.length}</span>
                </div>
              )}
              <span className="text-[10px] font-mono tracking-[0.25em] text-white/55 block">
                GENERATIVE CANVAS 2D
              </span>
              <span className="text-sm font-bold tracking-wider" style={{ color: palette.hex }}>
                {palette.name} · {palette.hex.toUpperCase()}
              </span>
            </div>
          </div>

          <div
            className="mt-8 max-w-xl bg-[#0a0b0e]/65 backdrop-blur-sm border border-white/10 p-6 md:p-7 pointer-events-auto"
            style={{
              transform:
                isScrollMode && !reduced
                  ? `translate3d(0, ${(0.5 - scrollProgress) * -14}px, 0)`
                  : undefined,
            }}
          >
            <p className="text-white/80 text-sm md:text-base leading-relaxed mb-6">
              A generative metaball fluid simulation. Pointer-attracting blobs with
              spring-damped motion, specular contours, and viscous bridges. Press
              arrow keys to shift palette or Space to regenerate.
            </p>

            <div className="flex flex-wrap items-center gap-4 mb-5">
              <button
                type="button"
                onClick={shiftPalette}
                className="px-7 py-3.5 text-xs font-bold uppercase tracking-[0.2em] transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                style={{ backgroundColor: palette.hex, color: palette.ink }}
              >
                SHIFT PALETTE
              </button>
              <button
                type="button"
                onClick={regenerate}
                className="px-7 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-white bg-black/50 border border-white/30 hover:border-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
              >
                REGENERATE
              </button>
            </div>

            {isScrollMode ? (
              <div className="overflow-hidden py-1" role="group" aria-label="Select fluid palette">
                <div
                  className={`flex items-center gap-2.5 w-max ${reduced ? '' : 'transition-transform duration-150 ease-out'}`}
                  style={{
                    transform: `translateX(calc(50% - 76px - ${
                      (reduced ? active / Math.max(1, PALETTES.length - 1) : scrollProgress) *
                      (PALETTES.length - 1) *
                      162
                    }px))`,
                  }}
                >
                  {PALETTES.map((p, idx) => {
                    const selected = idx === active;
                    return (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => setActive(idx)}
                        aria-label={`Select ${p.name} palette`}
                        aria-pressed={selected}
                        className={`w-[152px] shrink-0 px-3 py-1.5 border text-[10px] font-mono tracking-wider uppercase flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                          selected
                            ? 'border-white bg-white/15 text-white'
                            : 'border-white/20 bg-black/40 text-white/65 hover:text-white'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: p.hex }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{p.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5" role="group" aria-label="Select fluid palette">
                {PALETTES.map((p, idx) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => setActive(idx)}
                    aria-label={`Select ${p.name} palette`}
                    aria-pressed={idx === active}
                    className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      idx === active ? 'scale-125 border-white' : 'border-white/25 hover:scale-110'
                    }`}
                    style={{ backgroundColor: p.hex }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default OrganicFluidGallery;
