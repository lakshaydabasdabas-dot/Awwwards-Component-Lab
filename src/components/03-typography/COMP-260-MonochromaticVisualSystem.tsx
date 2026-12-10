import { useState, useEffect, useRef } from 'react';

/**
 * COMP-260 — Monochromatic Visual Systems
 *
 * Single-hue kinetic typography system where every shade, border, wave contour,
 * and scale derives mathematically from one selectable hue angle (Cobalt,
 * Botanical Emerald, or Crimson), backed by a Canvas 2D harmonic wave field.
 */

export type MonoState = 'idle' | 'loading' | 'empty' | 'error';

interface MonochromaticVisualSystemProps {
  className?: string;
  headline?: string;
  subhead?: string;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const ITEMS = [
  {
    label: 'Primary',
    value: '01',
    desc: 'Core typographic weight at full chroma & maximum luminance contrast.',
    luma: '94%',
    chroma: '0.03',
  },
  {
    label: 'Secondary',
    value: '02',
    desc: 'Supporting structural cadence, stepped down in tonal intensity.',
    luma: '80%',
    chroma: '0.08',
  },
  {
    label: 'Tertiary',
    value: '03',
    desc: 'Atmospheric accent harmonics anchored to the exact parent hue angle.',
    luma: '66%',
    chroma: '0.14',
  },
] as const;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const HUES = [
  { id: 'cobalt', name: 'Cobalt 255°', hue: 255, bg: '#070c1c', primary: '#60a5fa', light: '#eff6ff' },
  { id: 'emerald', name: 'Jade 158°', hue: 158, bg: '#061510', primary: '#34d399', light: '#ecfdf5' },
  { id: 'amber', name: 'Ochre 55°', hue: 55, bg: '#140f06', primary: '#fbbf24', light: '#fffbeb' },
] as const;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function MonochromaticVisualSystem({
  className = '',
  headline = 'Monochrome.',
  subhead = 'A single-hue kinetic typography system calibrated across luminance steps.',
}: MonochromaticVisualSystemProps) {
  const [state, setState] = useState<MonoState>('idle');
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [hueIndex, setHueIndex] = useState<number>(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });

  const activeHue = HUES[hueIndex];

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % ITEMS.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => (i - 1 + ITEMS.length) % ITEMS.length);
      } else if (e.key === 'Escape') {
        setActiveIndex(0);
        setState('idle');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Canvas 2D single-hue harmonic contour lines reacting to active tier + pointer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const w = canvas.clientWidth || 960;
      const h = canvas.clientHeight || 680;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let disposed = false;
    let rafId = 0;
    let t = 0;

    const draw = () => {
      if (disposed) return;
      t += 0.014;
      const w = canvas.clientWidth || 960;
      const h = canvas.clientHeight || 680;
      ctx.clearRect(0, 0, w, h);

      const amp = 14 + activeIndex * 10;
      const px = pointerRef.current.x;
      const py = pointerRef.current.y;

      for (let line = 0; line < 14; line++) {
        const yBase = (h * 0.14) + (line / 13) * (h * 0.72);
        const alpha = 0.06 + (line === activeIndex * 4 + 3 ? 0.18 : 0.04);
        ctx.strokeStyle = `oklch(72% 0.14 ${activeHue.hue} / ${alpha})`;
        ctx.lineWidth = line === activeIndex * 4 + 3 ? 1.8 : 1;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 24) {
          const nx = x / w;
          const dist = Math.hypot(nx - px, yBase / h - py);
          const pull = Math.max(0, 1 - dist * 2.2) * 26;
          const y =
            yBase +
            Math.sin(nx * 5 + t + line * 0.35) * amp +
            Math.cos(nx * 3 - t * 0.7) * 6 -
            pull;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [activeHue.hue, activeIndex, reducedMotion]);

  return (
    <section
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        pointerRef.current = {
          x: (e.clientX - rect.left) / rect.width,
          y: (e.clientY - rect.top) / rect.height,
        };
      }}
      className={`relative w-full min-h-[680px] flex flex-col justify-between px-6 md:px-14 py-10 overflow-hidden ${className}`}
      style={{ backgroundColor: activeHue.bg, color: activeHue.light }}
      role="region"
      aria-label="Monochromatic visual system"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0" aria-hidden="true" />

      {/* Top Metadata + Hue Calibration Switcher */}
      <header className="relative z-10 max-w-6xl mx-auto w-full flex flex-wrap items-center justify-between gap-4 pointer-events-none">
        <div className="flex items-center gap-3">
          <span
            className="text-xs font-mono font-bold tracking-[0.24em] uppercase"
            style={{ color: activeHue.primary }}
          >
            03-TYPOGRAPHY · {activeHue.name}
          </span>
          <span className="h-px w-10 bg-white/25" />
        </div>

        <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
          {HUES.map((h, i) => (
            <button
              key={h.id}
              type="button"
              onClick={() => setHueIndex(i)}
              aria-pressed={hueIndex === i}
              className="px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-[0.18em] border transition-colors cursor-pointer"
              style={{
                backgroundColor: hueIndex === i ? h.primary : 'transparent',
                color: hueIndex === i ? h.bg : h.light,
                borderColor: hueIndex === i ? h.primary : 'rgba(255,255,255,0.25)',
              }}
            >
              {h.name}
            </button>
          ))}
        </div>
      </header>

      {/* Main Typographic Stage */}
      <div className="relative z-10 max-w-6xl mx-auto w-full my-auto py-8 pointer-events-none">
        <h1
          className="text-5xl md:text-8xl font-black tracking-tight leading-[0.92] mb-5"
          style={{ color: activeHue.primary }}
        >
          {headline}
        </h1>
        <p className="text-base md:text-xl max-w-xl leading-relaxed mb-8 opacity-90">{subhead}</p>

        {/* State Switcher (lowercase-consistent) */}
        <div className="flex flex-wrap items-center gap-2.5 mb-8 pointer-events-auto">
          {(['idle', 'loading', 'empty', 'error'] as MonoState[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setState(s)}
              aria-pressed={state === s}
              className="px-3.5 py-1.5 rounded text-[11px] font-mono font-bold tracking-[0.22em] uppercase border transition-colors cursor-pointer"
              style={{
                backgroundColor: state === s ? activeHue.light : 'transparent',
                color: state === s ? activeHue.bg : activeHue.light,
                borderColor: state === s ? activeHue.light : 'rgba(255,255,255,0.25)',
              }}
            >
              {s}
            </button>
          ))}
        </div>

        {state === 'loading' && (
          <div className="pointer-events-auto p-10 rounded-2xl border border-white/20 bg-black/30 backdrop-blur-md flex flex-col items-center gap-4 text-center">
            <span className="text-xs font-mono tracking-[0.28em] uppercase animate-pulse">
              Calibrating tonal ladder…
            </span>
            <div className="w-40 h-1 bg-white/15 rounded-full overflow-hidden">
              <div
                className="h-full w-2/3 rounded-full animate-pulse"
                style={{ backgroundColor: activeHue.primary }}
              />
            </div>
          </div>
        )}

        {state === 'empty' && (
          <div className="pointer-events-auto p-10 rounded-2xl border border-white/20 bg-black/30 backdrop-blur-md text-center">
            <p className="text-sm mb-4 opacity-80">No monochromatic tonal steps mounted.</p>
            <button
              type="button"
              onClick={() => setState('idle')}
              className="px-4 py-1.5 rounded text-xs font-mono uppercase tracking-[0.2em] border border-white/40 cursor-pointer"
            >
              Restore System
            </button>
          </div>
        )}

        {state === 'error' && (
          <div className="pointer-events-auto p-10 rounded-2xl border border-white/40 bg-black/40 backdrop-blur-md text-center">
            <p className="text-sm font-medium mb-4">Hue spectrum calibration failed.</p>
            <button
              type="button"
              onClick={() => setState('idle')}
              className="px-4 py-1.5 rounded text-xs font-mono uppercase tracking-[0.2em] bg-white text-black font-bold cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {state === 'idle' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-7 pointer-events-auto">
            {ITEMS.map((item, i) => {
              const active = activeIndex === i;
              return (
                <article
                  key={item.value}
                  role="button"
                  tabIndex={0}
                  aria-pressed={active}
                  aria-label={`${item.label} tonal step`}
                  onClick={() => setActiveIndex(i)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveIndex(i);
                    }
                  }}
                  className="relative cursor-pointer select-none p-7 rounded-2xl border transition-all duration-300"
                  style={{
                    backgroundColor: active
                      ? `oklch(28% 0.08 ${activeHue.hue} / 0.65)`
                      : `oklch(18% 0.04 ${activeHue.hue} / 0.55)`,
                    borderColor: active ? activeHue.primary : 'rgba(255,255,255,0.16)',
                    transform: active && !reducedMotion ? 'translateY(-4px)' : 'none',
                  }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className="text-xs font-mono font-bold tracking-[0.28em] uppercase"
                      style={{ color: activeHue.primary }}
                    >
                      {item.value}
                    </span>
                    <span className="text-[10px] font-mono opacity-65">
                      L{item.luma} · C{item.chroma}
                    </span>
                  </div>
                  <h2 className="text-2xl font-bold tracking-tight mb-2">{item.label}</h2>
                  <p className="text-sm leading-relaxed opacity-85">{item.desc}</p>
                  <div className="mt-5 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: active ? '100%' : `${35 + i * 20}%`,
                        backgroundColor: activeHue.primary,
                      }}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Hint */}
      <footer className="relative z-10 max-w-6xl mx-auto w-full pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono tracking-[0.24em] uppercase opacity-75 pointer-events-none">
        <span>ARROWS: SELECT TONAL STEP · ESC: RESET</span>
        <span>OKLCH SINGLE-HUE CALIBRATION</span>
      </footer>
    </section>
  );
}

export default MonochromaticVisualSystem;
