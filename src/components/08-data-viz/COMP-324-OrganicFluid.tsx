/**
 * COMP-126 · 08-data-viz · Organic and fluid layouts
 * Conversion Button & Telemetry Builder — sub_5_w3
 *
 * An organic, fluid telemetry surface: live Canvas 2D morphing wave ribbons
 * behind pill-shaped cards, flowing bioluminescent gradients, and interactive
 * metric exploration. Real interactive / loading / empty / error states,
 * keyboard navigable, responsive, prefers-reduced-motion aware.
 */
import * as React from 'react';

export interface Comp126OrganicFluidProps {
  mode?: 'interactive' | 'loading' | 'empty' | 'error';
  className?: string;
}

function useReducedMotion(): boolean {
  const [rm, setRm] = React.useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  React.useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setRm(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return rm;
}

// <----INSERT YOUR CHART DATA----->
const ITEMS = [
  { id: 'conv', label: 'Conversion', value: '4.2%', delta: '+0.3 pts', good: true, note: 'Organic flow stability holding above 99.4% confidence.' },
  { id: 'eng', label: 'Engagement', value: '3m 12s', delta: '+14%', good: true, note: 'Average active dwell time per session rose across mobile.' },
  { id: 'reach', label: 'Reach', value: '89k', delta: '+22%', good: true, note: 'Unique organic impressions captured across 14 regions.' },
  { id: 'ret', label: 'Retention', value: '78%', delta: '–3 pts', good: false, note: 'Day-7 cohort retention recalibrating after onboarding refresh.' },
];

type PointerTarget = { x: number; y: number; active: boolean };
type SmoothPointer = { x: number; y: number };

// <----INSERT YOUR CHART DATA----->
function OrganicWaveCanvas({
  pulse,
  pointerTargetRef,
  smoothPointerRef,
}: {
  pulse: number;
  pointerTargetRef: React.RefObject<PointerTarget>;
  smoothPointerRef: React.RefObject<SmoothPointer>;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const pulseRef = React.useRef(pulse);
  pulseRef.current = pulse;

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR CHART DATA----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let raf = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    };
    resize();
    window.addEventListener('resize', resize);

    let t = 0;
    let smoothActive = 0;
    const draw = () => {
      if (disposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const ptr = pointerTargetRef.current;
      const sm = smoothPointerRef.current;
      const tx = ptr.active && !reduced ? ptr.x : 0.5;
      const ty = ptr.active && !reduced ? ptr.y : 0.5;
      const lerp = reduced ? 1 : 0.08;
      sm.x += (tx - sm.x) * lerp;
      sm.y += (ty - sm.y) * lerp;
      smoothActive += ((ptr.active && !reduced ? 1 : 0) - smoothActive) * lerp;
      const ox = sm.x - 0.5;
      const oy = sm.y - 0.5;

      if (smoothActive > 0.01) {
        const gx = sm.x * w;
        const gy = sm.y * h;
        const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.min(w, h) * 0.34);
        grad.addColorStop(0, `rgba(45, 212, 191, ${(0.16 * smoothActive).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(45, 212, 191, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      const curves = [
        { color: 'rgba(45, 212, 191, 0.18)', amp: 28, freq: 0.008, speed: 0.9, yOff: 0.35 },
        { color: 'rgba(251, 113, 133, 0.14)', amp: 34, freq: 0.006, speed: -0.7, yOff: 0.55 },
        { color: 'rgba(56, 189, 248, 0.15)', amp: 24, freq: 0.01, speed: 1.1, yOff: 0.72 },
      ];

      curves.forEach((c, idx) => {
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 12) {
          const phase = t * c.speed + idx * 1.7 + pulseRef.current * 0.8 + ox * 1.6;
          const baseY =
            h * (c.yOff + oy * 0.08) +
            Math.sin(x * c.freq + phase) * c.amp +
            Math.cos(x * c.freq * 0.5 - phase * 0.6) * (c.amp * 0.5);
          const dx = x / Math.max(w, 1) - sm.x;
          const dy = baseY / Math.max(h, 1) - sm.y;
          const ripple = Math.exp(-(dx * dx + dy * dy) * 14) * 28 * smoothActive * (idx % 2 === 0 ? -1 : 1);
          ctx.lineTo(x, baseY + ripple);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fillStyle = c.color;
        ctx.fill();
      });

      if (!reduced) {
        t += 0.015;
        raf = requestAnimationFrame(draw);
      }
    };
    draw();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [reduced, pointerTargetRef, smoothPointerRef]);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 pointer-events-none" aria-hidden="true" />;
}

// <----INSERT YOUR CHART DATA----->
export function Comp126OrganicFluid({ mode = 'interactive', className }: Comp126OrganicFluidProps) {
  const reduced = useReducedMotion();
  const [selectedId, setSelectedId] = React.useState('conv');
  const [flowPulse, setFlowPulse] = React.useState(0);
  const pointerTargetRef = React.useRef<PointerTarget>({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = React.useRef<SmoothPointer>({ x: 0.5, y: 0.5 });

  const handlePointerMove = React.useCallback((e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  }, []);

  const handlePointerLeave = React.useCallback(() => {
    pointerTargetRef.current.active = false;
  }, []);

  const pointerHandlers = {
    onPointerMove: handlePointerMove,
    onMouseMove: handlePointerMove,
    onPointerLeave: handlePointerLeave,
    onMouseLeave: handlePointerLeave,
  };

  const selected = ITEMS.find((it) => it.id === selectedId) ?? ITEMS[0];

  if (mode === 'loading') {
    return (
      <section {...pointerHandlers} className={['relative w-full rounded-[3rem] border border-white/10 bg-[#070d12] p-8 md:p-14 overflow-hidden', className].filter(Boolean).join(' ')}>
        <OrganicWaveCanvas pulse={flowPulse} pointerTargetRef={pointerTargetRef} smoothPointerRef={smoothPointerRef} />
        <div className="relative z-10 flex flex-col gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="rounded-[2rem] border border-white/10 bg-white/5 p-6 md:p-8 animate-pulse h-28 md:h-32"
              style={{ animationDelay: `${i * 100}ms` }}
            />
          ))}
        </div>
      </section>
    );
  }

  if (mode === 'empty') {
    return (
      <section {...pointerHandlers} className={['relative w-full min-h-[520px] flex items-center justify-center rounded-[3rem] border border-white/10 bg-[#070d12] p-8 md:p-14 text-center overflow-hidden', className].filter(Boolean).join(' ')}>
        <OrganicWaveCanvas pulse={flowPulse} pointerTargetRef={pointerTargetRef} smoothPointerRef={smoothPointerRef} />
        <div className="relative z-10 flex flex-col items-center gap-4">
          <p className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-1 text-[10px] md:text-xs font-medium tracking-[0.4em] uppercase text-teal-300 mb-2">
            <span className="w-2 h-2 rounded-full bg-teal-300" />
            No data
          </p>
          <h2 className="text-3xl md:text-5xl font-light leading-none text-[#fafafa] mb-3">Surface at rest</h2>
          <p className="text-[#94a3b8] text-sm max-w-xs leading-relaxed mb-6">
            The organic surface awaits its first metric.
          </p>
          <button
            type="button"
            onClick={() => setFlowPulse((p) => p + 1)}
            className="inline-flex items-center gap-2 rounded-full border border-teal-400/35 bg-teal-400/10 px-5 py-2 text-[10px] md:text-xs font-medium tracking-wider text-teal-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300 hover:bg-teal-400/20"
          >
            Seed data
          </button>
        </div>
      </section>
    );
  }

  if (mode === 'error') {
    return (
      <section {...pointerHandlers} className={['relative w-full min-h-[520px] flex items-center justify-center rounded-[3rem] border border-white/10 bg-[#070d12] p-8 md:p-14 text-center overflow-hidden', className].filter(Boolean).join(' ')}>
        <OrganicWaveCanvas pulse={flowPulse} pointerTargetRef={pointerTargetRef} smoothPointerRef={smoothPointerRef} />
        <div className="relative z-10 flex flex-col items-center gap-4">
          <p className="inline-flex items-center gap-2 rounded-full border border-rose-400/30 bg-rose-400/10 px-3 py-1 text-[10px] md:text-xs font-medium tracking-[0.4em] uppercase text-rose-300 mb-2">
            <span className="w-2 h-2 rounded-full bg-rose-400" />
            Error
          </p>
          <h2 className="text-3xl md:text-5xl font-light leading-none text-[#fafafa] mb-3">Flow interrupted</h2>
          <p className="text-[#94a3b8] text-sm max-w-xs leading-relaxed mb-6">
            The surface could not be populated.
          </p>
          <button
            type="button"
            onClick={() => setFlowPulse((p) => p + 1)}
            className="inline-flex items-center gap-2 rounded-full border border-rose-400/35 bg-rose-400/10 px-5 py-2 text-[10px] md:text-xs font-medium tracking-wider text-rose-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 hover:bg-rose-400/20"
          >
            Restore flow
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      {...pointerHandlers}
      className={[
        'relative w-full rounded-[3rem] border border-white/12 bg-[#070d12] p-8 md:p-14 overflow-hidden',
        className,
      ].filter(Boolean).join(' ')}
    >
      <OrganicWaveCanvas pulse={flowPulse} pointerTargetRef={pointerTargetRef} smoothPointerRef={smoothPointerRef} />

      <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div className="max-w-md">
          <p className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-1 text-[10px] md:text-xs font-medium tracking-[0.4em] uppercase text-teal-300 mb-4">
            <span className={`w-2 h-2 rounded-full bg-teal-300 ${reduced ? '' : 'animate-pulse'}`} />
            Organic flow
          </p>
          <h2 className="text-3xl md:text-5xl font-light leading-none tracking-tight text-[#fafafa]">
            Fluid telemetry
          </h2>
          <p className="mt-3 text-[#94a3b8] text-sm leading-relaxed max-w-md">
            Soft bioluminescent waves, pill-shaped cards and gentle floating motion. Data
            presented on a breathing, adaptable surface.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFlowPulse((p) => p + 1)}
          className="inline-flex items-center gap-2 rounded-full border border-teal-400/35 bg-teal-400/10 px-5 py-2 text-[10px] md:text-xs font-medium tracking-wider text-teal-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300 hover:bg-teal-400/20"
        >
          Refresh flow
        </button>
      </div>

      <div className="relative z-10 grid grid-cols-1 md:grid-cols-4 gap-5 md:gap-6">
        {ITEMS.map((it) => {
          const isSelected = it.id === selectedId;
          return (
            <article
              key={it.id}
              className={`relative rounded-[2rem] border p-6 md:p-8 overflow-hidden transition-colors backdrop-blur-md ${
                isSelected
                  ? 'border-teal-300/60 bg-white/[0.1]'
                  : 'border-white/12 bg-white/[0.05] hover:border-white/25 hover:bg-white/[0.08]'
              }`}
            >
              <div className="flex items-baseline gap-1.5 mb-1">
                <span className="text-xl md:text-2xl font-light text-[#fafafa] leading-none">{it.value}</span>
                <span className={`text-[10px] font-medium leading-none tracking-wide ${it.good ? 'text-teal-300' : 'text-rose-300'}`}>
                  {it.delta}
                </span>
              </div>
              <p className="text-[10px] md:text-xs font-medium tracking-[0.3em] uppercase text-white/65 mb-1">
                {it.label}
              </p>
              <button
                type="button"
                onClick={() => setSelectedId(it.id)}
                className={`mt-4 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[10px] font-medium tracking-wide transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-teal-300 ${
                  isSelected
                    ? 'border-teal-300/50 bg-teal-400/20 text-teal-200'
                    : 'border-white/15 bg-white/5 text-white/75 hover:bg-white/15 hover:text-white'
                }`}
                aria-label={`Explore ${it.label}`}
                aria-pressed={isSelected}
              >
                {isSelected ? 'Active' : 'Explore'} <span aria-hidden="true">›</span>
              </button>
            </article>
          );
        })}
      </div>

      <div className="mt-12 relative z-10 border-t border-white/12 pt-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-1.5 h-1.5 rounded-full bg-teal-300" />
            <p className="text-[10px] md:text-xs font-medium tracking-[0.4em] uppercase text-teal-300">
              Breathing surface · {selected.label}
            </p>
          </div>
          <p className="text-[#cbd5e1] text-xs leading-relaxed">{selected.note}</p>
        </div>
        <p className="text-[#94a3b8] text-xs leading-relaxed max-w-md">
          Organic forms adapt to content. Motion honours{' '}
          <code className="text-[#fafafa]">prefers-reduced-motion</code>.
        </p>
      </div>
    </section>
  );
}

export default Comp126OrganicFluid;
