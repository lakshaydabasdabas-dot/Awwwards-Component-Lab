import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/**
 * COMP-127 · 08-data-viz · Maximalist visual systems
 *
 * A dense, maximalist data-visualisation dashboard that layers multiple
 * overlapping chart panels, sparklines, radial gauge readouts, and
 * decorative grid systems into a rich, high-contrast visual composition.
 *
 * Features:
 *  - Interactive bar, line, sparkline and radial gauge charts (Canvas)
 *  - Loading / empty / error states (mounts immediately in idle state)
 *  - Full keyboard & pointer navigation (arrow keys, Tab, Enter, Escape, click)
 *  - Responsive layout (desktop grid → mobile stack)
 *  - prefers-reduced-motion support (disables animations)
 */

type Panel = {
  id: string;
  title: string;
  type: 'bar' | 'line' | 'spark' | 'metric';
  data: number[];
  color: string;
  accent: string;
};

// <----INSERT YOUR CARD DESIGN----->
const PANEL_DATA: Panel[] = [
  {
    id: 'p1',
    title: 'Revenue Streams',
    type: 'bar',
    data: [42, 67, 31, 89, 54, 73, 38, 91],
    color: '#ff6b35',
    accent: '#00e5ff',
  },
  {
    id: 'p2',
    title: 'User Growth',
    type: 'line',
    data: [12, 28, 45, 33, 61, 52, 77, 88],
    color: '#ff2e93',
    accent: '#38bdf8',
  },
  {
    id: 'p3',
    title: 'Session Depth',
    type: 'spark',
    data: [5, 12, 8, 19, 14, 23, 11, 30],
    color: '#00e5ff',
    accent: '#ff2e93',
  },
  {
    id: 'p4',
    title: 'Conversion Funnel',
    type: 'bar',
    data: [100, 74, 58, 41, 29, 15],
    color: '#fb7185',
    accent: '#fbbf24',
  },
  {
    id: 'p5',
    title: 'Latency Profile',
    type: 'line',
    data: [200, 180, 240, 160, 300, 140, 220],
    color: '#fbbf24',
    accent: '#a78bfa',
  },
  {
    id: 'p6',
    title: 'Error Budget',
    type: 'metric',
    data: [99.7],
    color: '#2dd4bf',
    accent: '#ff6b35',
  },
];

// <----INSERT YOUR CHART DATA----->
const MAXIMALIST_COLORS = [
  '#ff6b35',
  '#ff2e93',
  '#00e5ff',
  '#fbbf24',
  '#2dd4bf',
  '#a78bfa',
];

interface PointerFrame {
  px: number;
  py: number;
  ox: number;
  oy: number;
  active: boolean;
  t: number;
}

function drawSeries(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  data: number[],
  color: string,
  radius: number,
  ptr?: PointerFrame,
) {
  if (data.length === 0) return;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max === min ? 1 : max - min;
  const pad = 6;
  ctx.clearRect(0, 0, w, h);

  const pts = data.map((v, i) => {
    const normX = i / Math.max(data.length - 1, 1);
    const x = normX * (w - pad * 2) + pad;
    const baseY = h - pad - ((v - min) / range) * (h - pad * 2);
    const wave = ptr?.active
      ? Math.sin(ptr.t * 2.4 + i * 0.7) * 2.2 + ptr.oy * 7 * Math.cos((normX - ptr.px) * 4)
      : 0;
    const y = Math.max(pad, Math.min(h - pad, baseY + wave));
    return { x, y };
  });

  const focusIdx = ptr?.active
    ? Math.min(data.length - 1, Math.max(0, Math.round(ptr.px * (data.length - 1))))
    : -1;

  if (focusIdx >= 0) {
    const fp = pts[focusIdx];
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(fp.x, pad);
    ctx.lineTo(fp.x, h - pad);
    ctx.stroke();
  }

  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  pts.forEach((pt, i) => {
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.stroke();

  pts.forEach((pt, i) => {
    const focused = i === focusIdx;
    ctx.fillStyle = focused ? '#fafafa' : color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, focused ? radius + 1.5 : radius, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawSpark(ctx: CanvasRenderingContext2D, w: number, h: number, data: number[], color: string, ptr?: PointerFrame) {
  drawSeries(ctx, w, h, data, color, 2.8, ptr);
}

function drawBar(ctx: CanvasRenderingContext2D, w: number, h: number, data: number[], color: string, accent: string, ptr?: PointerFrame) {
  if (data.length === 0) return;
  const max = Math.max(...data);
  const pad = 6;
  const gap = 8;
  const barW = (w - pad * 2 - gap * (data.length - 1)) / data.length;
  const focusIdx = ptr?.active
    ? Math.min(data.length - 1, Math.max(0, Math.round(ptr.px * (data.length - 1))))
    : -1;
  ctx.clearRect(0, 0, w, h);
  data.forEach((v, i) => {
    const x = pad + i * (barW + gap);
    const scale = ptr?.active
      ? 1 + (i === focusIdx ? 0.08 : ptr.oy * 0.06 * Math.cos(i - ptr.px * data.length))
      : 1;
    const barH = Math.min(h - pad * 2, Math.max(2, (v / max) * (h - pad * 2) * scale));
    const y = h - pad - barH;
    ctx.fillStyle = i === data.length - 1 || i === focusIdx ? accent : color;
    ctx.fillRect(x, y, barW, barH);
    ctx.fillStyle = i === focusIdx ? '#fafafa' : accent;
    ctx.fillRect(x, y - 2, barW, 2);
  });
}

function drawLine(ctx: CanvasRenderingContext2D, w: number, h: number, data: number[], color: string, ptr?: PointerFrame) {
  drawSeries(ctx, w, h, data, color, 3, ptr);
}

function drawMetricGauge(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  value: number,
  color: string,
  accent: string,
  ptr?: PointerFrame,
) {
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2;
  const cy = h * 0.55;
  const r = Math.min(w, h) * 0.36;
  const start = Math.PI * 0.8;
  const sweep = Math.PI * 1.4;
  const nudge = ptr?.active ? ptr.ox * 0.03 : 0;
  const ratio = Math.max(0, Math.min(1, value / 100 + nudge));

  if (ptr?.active) {
    const gx = cx + ptr.ox * 20;
    const gy = cy + ptr.oy * 14;
    const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, r * 1.35);
    glow.addColorStop(0, 'rgba(45, 212, 191, 0.22)');
    glow.addColorStop(1, 'rgba(45, 212, 191, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(gx, gy, r * 1.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // Track arc
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r, start, start + sweep);
  ctx.stroke();

  // Active arc
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, r, start, start + sweep * ratio);
  ctx.stroke();

  // Center readout
  ctx.fillStyle = '#fafafa';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${value.toFixed(1)}%`, cx, cy);
  ctx.fillStyle = accent;
  ctx.font = 'bold 9px monospace';
  ctx.fillText('SLO HEALTH', cx, cy + 18);
  ctx.textAlign = 'start';
}

export function MaximalistDashboard() {
  const [state, setState] = useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
  const [activeIdx, setActiveIdx] = useState<number | null>(0);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const panels = useMemo(() => PANEL_DATA, []);
  const rootRef = useRef<HTMLElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const canvasRefs = useRef<Map<string, HTMLCanvasElement>>(new Map());
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });

  const updatePointer = useCallback((clientX: number, clientY: number) => {
    const el = rootRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  }, []);

  const clearPointer = useCallback(() => {
    pointerTargetRef.current.active = false;
  }, []);

  const handleKey = useCallback(
    (e: React.KeyboardEvent) => {
      if (state !== 'idle') return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((p) => (p === null ? 0 : (p + 1) % panels.length));
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((p) => (p === null ? panels.length - 1 : (p - 1 + panels.length) % panels.length));
      } else if (e.key === 'Escape') {
        setActiveIdx(null);
      }
    },
    [state, panels.length],
  );

  useEffect(() => {
    if (state !== 'idle') return;
    let disposed = false;
    let rafId = 0;
    const sizeMap = new Map<string, { w: number; h: number }>();

    const resizeAll = () => {
      if (disposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      panels.forEach((panel) => {
        const canvas = canvasRefs.current.get(panel.id);
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const w = Math.max(1, rect.width || canvas.clientWidth || 320);
        const h = Math.max(1, rect.height || canvas.clientHeight || 120);
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        sizeMap.set(panel.id, { w, h });
      });
    };

    const drawFrame = (now: number) => {
      if (disposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pTarget = pointerTargetRef.current;
      const pSmooth = smoothPointerRef.current;
      const tx = !reducedMotion && pTarget.active ? pTarget.x : 0.5;
      const ty = !reducedMotion && pTarget.active ? pTarget.y : 0.5;
      pSmooth.x += (tx - pSmooth.x) * 0.1;
      pSmooth.y += (ty - pSmooth.y) * 0.1;
      const px = reducedMotion ? 0.5 : pSmooth.x;
      const py = reducedMotion ? 0.5 : pSmooth.y;
      const ox = px - 0.5;
      const oy = py - 0.5;

      if (!reducedMotion && glowRef.current) {
        glowRef.current.style.transform = `translate3d(${(ox * 90).toFixed(1)}px, ${(oy * 70).toFixed(1)}px, 0)`;
      }

      const ptr: PointerFrame = {
        px,
        py,
        ox,
        oy,
        active: !reducedMotion && pTarget.active,
        t: now * 0.001,
      };

      panels.forEach((panel) => {
        const canvas = canvasRefs.current.get(panel.id);
        if (!canvas) return;
        // <----INSERT YOUR CHART DATA----->
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const size = sizeMap.get(panel.id) ?? { w: 320, h: 120 };
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (panel.type === 'spark') drawSpark(ctx, size.w, size.h, panel.data, panel.color, ptr);
        else if (panel.type === 'bar') drawBar(ctx, size.w, size.h, panel.data, panel.color, panel.accent, ptr);
        else if (panel.type === 'line') drawLine(ctx, size.w, size.h, panel.data, panel.color, ptr);
        else if (panel.type === 'metric') drawMetricGauge(ctx, size.w, size.h, panel.data[0] ?? 0, panel.color, panel.accent, ptr);
      });

      if (!reducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    resizeAll();
    const onResize = () => {
      resizeAll();
      if (reducedMotion) drawFrame(performance.now());
    };
    window.addEventListener('resize', onResize);
    rafId = requestAnimationFrame(drawFrame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [state, panels, reducedMotion]);

  const renderPanel = (panel: Panel, i: number) => {
    const isActive = activeIdx === i;
    return (
      <section
        key={panel.id}
        onClick={() => setActiveIdx(i)}
        className={`
          relative p-6 rounded-3xl border-2 bg-[#120d1b]/75 cursor-pointer
          ${isActive ? 'border-[#ff6b35] shadow-[0_0_32px_rgba(255,107,53,0.28)]' : 'border-white/12 hover:border-white/30'}
          transition-all duration-300 ease-out ${reducedMotion ? 'transition-none' : ''}
        `}
        tabIndex={0}
        role="region"
        aria-label={panel.title}
        aria-current={isActive ? 'true' : 'false'}
        onKeyDown={(e) => {
          if (e.key === 'Tab') return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setActiveIdx(i);
          }
        }}
      >
        <div className="flex items-center gap-2 mb-3">
          <div className="w-2 h-2 rounded-full" style={{ background: panel.accent }} />
          <h3 className="text-xs font-mono font-bold tracking-wider uppercase" style={{ color: panel.color }}>
            {panel.title}
          </h3>
        </div>
        <div className="relative h-32 w-full flex items-end gap-1">
          <canvas
            ref={(el) => {
              if (el) canvasRefs.current.set(panel.id, el);
              else canvasRefs.current.delete(panel.id);
            }}
            className="w-full h-full block"
            width={320}
            height={120}
          />
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-[#fafafa]">{panel.data[panel.data.length - 1]}</span>
          <span className="text-sm text-[#cbd5e1]">/ {panel.data.reduce((a, b) => a + b, 0)}</span>
        </div>
        <div className="mt-2 h-1 w-full bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full"
            style={{
              width: `${Math.min(100, (panel.data[panel.data.length - 1] / Math.max(...panel.data)) * 100)}%`,
              background: panel.color,
              ...(reducedMotion ? {} : { transition: 'width 0.6s ease' }),
            }}
          />
        </div>
        {isActive && (
          <div className="mt-4 text-[10px] text-[#cbd5e1] font-mono border-t border-white/10 pt-2">
            Active panel • {panel.type} view • keyboard navigable
          </div>
        )}
      </section>
    );
  };

  if (state === 'loading') {
    return (
      <section className="w-full min-h-[400px] flex flex-col items-center justify-center bg-[#09060e]" role="status" aria-live="polite">
        <div className="flex gap-2 mb-6">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="w-24 h-1 bg-[#ff6b35]/30 rounded-full animate-pulse" style={{ animationDelay: `${i * 100}ms` }} />
          ))}
        </div>
        <p className="text-[#cbd5e1] text-xs tracking-widest uppercase">Loading maximalist visual system…</p>
      </section>
    );
  }

  if (state === 'empty') {
    return (
      <section className="w-full min-h-[400px] flex flex-col items-center justify-center text-center p-8 bg-[#09060e]" role="status" aria-live="polite">
        <div className="w-16 h-16 border-4 border-[#ff6b35] rounded-full mb-6" />
        <h3 className="text-xl font-bold text-[#fafafa] mb-2">No data to visualise</h3>
        <p className="text-[#cbd5e1] text-sm max-w-xs mx-auto">The maximalist system is idle. Connect a live data feed to populate panels.</p>
        <button
          type="button"
          onClick={() => setState('idle')}
          className="mt-6 px-6 py-3 bg-[#ff6b35] text-[#09060e] font-bold rounded-xl hover:scale-105 transition-transform"
        >
          Retry
        </button>
      </section>
    );
  }

  if (state === 'error') {
    return (
      <section className="w-full min-h-[400px] flex flex-col items-center justify-center text-center p-8 bg-[#09060e]" role="alert" aria-live="assertive">
        <div className="w-16 h-16 border-4 border-[#fb7185] rounded-full mb-6" />
        <h3 className="text-xl font-bold text-[#fb7185] mb-2">Visualisation error</h3>
        <p className="text-[#cbd5e1] text-sm max-w-xs mx-auto">Unable to render maximalist panels. Please refresh and try again.</p>
        <button
          type="button"
          onClick={() => setState('idle')}
          className="mt-6 px-6 py-3 bg-[#ff6b35] text-[#09060e] font-bold rounded-xl hover:scale-105 transition-transform"
        >
          Retry
        </button>
      </section>
    );
  }

  return (
    <section
      ref={rootRef}
      onPointerMove={(e) => updatePointer(e.clientX, e.clientY)}
      onMouseMove={(e) => updatePointer(e.clientX, e.clientY)}
      onPointerLeave={clearPointer}
      onMouseLeave={clearPointer}
      className="relative w-full min-h-[600px] p-6 md:p-12 overflow-hidden bg-[#09060e]"
      role="region"
      aria-label="Maximalist data-visualisation dashboard"
      onKeyDown={handleKey}
    >
      {/* Decorative grid background */}
      <div className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff10_1px,transparent_1px),linear-gradient(to_bottom,#ffffff10_1px,transparent_1px)] bg-[size:48px_48px] opacity-25" />
        <div ref={glowRef} className="absolute inset-0">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#ff6b35]/15 rounded-full blur-[120px]" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#ff2e93]/15 rounded-full blur-[120px]" />
        </div>
      </div>

      <div className="relative z-10 flex flex-col md:flex-row md:items-start justify-between gap-6 mb-8">
        <div>
          <p className="text-[10px] tracking-[0.3em] uppercase text-[#ff6b35] mb-2">COMP-127 · Maximalist Visual System</p>
          <h2 className="text-4xl md:text-6xl font-bold text-[#fafafa] tracking-tight leading-none">
            Overlapping{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#ff6b35] via-[#ff2e93] to-[#00e5ff]">
              Data Layers
            </span>
          </h2>
          <p className="mt-3 text-[#cbd5e1] text-sm max-w-md">
            A dense, maximalist visual system that stacks multiple chart layers,
            sparklines, radial gauges and metric readouts into a high-contrast composition.
          </p>
        </div>
        <div className="flex gap-2.5 flex-wrap">
          {panels.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setActiveIdx(i)}
              aria-label={`Focus ${p.title}`}
              className={`w-10 h-10 rounded-2xl border flex items-center justify-center transition-transform ${
                activeIdx === i ? 'border-white scale-110' : 'border-white/15 opacity-80 hover:opacity-100'
              }`}
              style={{ background: MAXIMALIST_COLORS[i % MAXIMALIST_COLORS.length] }}
            >
              <span className="text-[11px] font-bold text-[#09060e]">{i + 1}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {panels.map((panel, i) => renderPanel(panel, i))}
      </div>
    </section>
  );
}

export default MaximalistDashboard;
