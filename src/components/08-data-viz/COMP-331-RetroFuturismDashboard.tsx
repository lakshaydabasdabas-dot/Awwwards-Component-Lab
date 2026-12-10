import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/**
 * COMP-128 · 08-data-viz · Retro-futurism
 *
 * A retro-futuristic data visualisation inspired by 1980s CRT terminals,
 * synthwave aesthetics, neon grids and vector displays. Features scanline
 * overlays, flickering text, glowing vector charts and a terminal-style
 * command interface for filtering data series.
 *
 * Features:
 *  - Vector-style line / scatter charts on a neon grid
 *  - CRT scanline + vignette overlay with optional flicker
 *  - Loading / empty / error states with terminal styling
 *  - Keyboard-driven command palette (arrow keys, Enter, Escape)
 *  - Responsive layout (desktop side-by-side → mobile stacked)
 *  - prefers-reduced-motion support (disables flicker / scanline animation)
 */

type Series = {
  id: string;
  label: string;
  color: string;
  points: { x: number; y: number }[];
};

// <----INSERT YOUR CHART DATA----->
const SERIES: Series[] = [
  { id: 'net', label: 'NET TRAFFIC', color: '#22d3ee', points: [] },
  { id: 'sys', label: 'SYS LOAD', color: '#f472b6', points: [] },
  { id: 'mem', label: 'MEM ALLOC', color: '#34d399', points: [] },
  { id: 'cpu', label: 'CPU CYCLES', color: '#fbbf24', points: [] },
];

function generatePoints(): Series[] {
  return SERIES.map((s, sIdx) => ({
    ...s,
    points: Array.from({ length: 40 }, (_, i) => ({
      x: i,
      y: Math.sin(i / 4.5 + sIdx * 1.1) * 34 + 54 + Math.cos(i * 0.7 + sIdx) * 14,
    })),
  }));
}

function drawVectorChart(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  series: Series[],
  activeId: string | null,
  pointer?: { x: number; y: number; active: number; time: number },
) {
  ctx.clearRect(0, 0, w, h);
  const pxNorm = pointer?.x ?? 0.5;
  const pyNorm = pointer?.y ?? 0.5;
  const pActive = pointer?.active ?? 0;
  const time = pointer?.time ?? 0;
  const ox = pxNorm - 0.5;
  const oy = pyNorm - 0.5;

  // Grid with gentle parallax
  ctx.strokeStyle = 'rgba(0, 255, 255, 0.15)';
  ctx.lineWidth = 1;
  const gxOff = ((ox * 16) % 60 + 60) % 60;
  const gyOff = ((oy * 12) % 40 + 40) % 40;
  for (let x = gxOff; x <= w; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = gyOff; y <= h; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Subtle CRT cursor glow + reticle
  if (pActive > 0.01) {
    const cx = pxNorm * w;
    const cy = pyNorm * h;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.28);
    grad.addColorStop(0, `rgba(34, 211, 238, ${(0.12 * pActive).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.strokeStyle = `rgba(34, 211, 238, ${(0.28 * pActive).toFixed(3)})`;
    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, h);
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.stroke();
    ctx.restore();
  }

  // Draw each series
  series.forEach((s) => {
    if (s.points.length < 2) return;
    const isActive = activeId === s.id;
    ctx.save();
    ctx.beginPath();
    ctx.strokeStyle = s.color;
    ctx.globalAlpha = isActive || !activeId ? 1 : 0.35;
    ctx.lineWidth = isActive ? 2.5 : 1.5;
    ctx.shadowBlur = isActive ? 10 : 0;
    ctx.shadowColor = s.color;
    ctx.lineCap = 'round';
    const px = (p: { x: number; y: number }) =>
      (p.x / (s.points.length - 1)) * (w - 40) + 20;
    const py = (p: { x: number; y: number }) => {
      const baseXNorm = p.x / (s.points.length - 1);
      const baseY = h - 24 - (p.y / 120) * (h - 48);
      const dist = Math.abs(baseXNorm - pxNorm);
      const influence = Math.exp(-dist * dist * 18) * pActive;
      const pull =
        oy * -22 * influence +
        Math.sin(p.x * 0.4 + time * 2.2) * (isActive ? 2.5 : 1.0) * influence;
      return baseY + pull;
    };
    ctx.moveTo(px(s.points[0]), py(s.points[0]));
    s.points.forEach((p) => ctx.lineTo(px(p), py(p)));
    ctx.stroke();

    // Points
    s.points.forEach((p, i) => {
      if (i % 4 !== 0) return;
      ctx.fillStyle = isActive ? '#ffffff' : s.color;
      ctx.beginPath();
      ctx.arc(px(p), py(p), isActive ? 3.5 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  });
}

export function RetroFuturismDashboard() {
  const [state, setState] = useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
  const [activeSeries, setActiveSeries] = useState<string | null>('net');
  const [command, setCommand] = useState('');
  const [cmdFocus, setCmdFocus] = useState(false);
  const [series, setSeries] = useState<Series[]>(() => generatePoints());
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });
  const seriesRef = useRef(series);
  seriesRef.current = series;
  const activeSeriesRef = useRef(activeSeries);
  activeSeriesRef.current = activeSeries;
  const redrawStaticRef = useRef<(() => void) | null>(null);
  const reducedMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  const handlePointerMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  }, []);

  const handlePointerLeave = useCallback(() => {
    pointerTargetRef.current.active = false;
  }, []);

  const reconnect = useCallback(() => {
    setSeries(generatePoints());
    setState('idle');
  }, []);

  const handleKey = useCallback(
    (e: React.KeyboardEvent) => {
      if (state !== 'idle') return;
      if (document.activeElement === inputRef.current) return;
      const ids = SERIES.map((s) => s.id);
      const cur = activeSeries ? ids.indexOf(activeSeries) : -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveSeries(ids[(cur + 1) % ids.length]);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveSeries(ids[(cur - 1 + ids.length) % ids.length]);
      } else if (e.key === ':') {
        e.preventDefault();
        setCmdFocus(true);
        inputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setCmdFocus(false);
        setCommand('');
      }
    },
    [state, activeSeries],
  );

  const handleCmdKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const c = command.trim().toLowerCase();
      if (c === 'show net' || c === 'net') setActiveSeries('net');
      else if (c === 'show sys' || c === 'sys') setActiveSeries('sys');
      else if (c === 'show mem' || c === 'mem') setActiveSeries('mem');
      else if (c === 'show cpu' || c === 'cpu') setActiveSeries('cpu');
      else if (c === 'regen' || c === 'refresh') setSeries(generatePoints());
      else if (c === 'clear') setCommand('');
      setCmdFocus(false);
      inputRef.current?.blur();
    } else if (e.key === 'Escape') {
      setCmdFocus(false);
      setCommand('');
      inputRef.current?.blur();
    }
  };

  // Render chart on canvas (persistent RAF loop; never recreates on state/pointer updates)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || state !== 'idle') return;
    // <----INSERT YOUR CHART DATA----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;
    let cw = 0;
    let ch = 0;
    let smoothActive = 0;
    const start = performance.now();

    const resize = () => {
      if (disposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      cw = rect.width;
      ch = rect.height;
      canvas.width = Math.max(1, Math.floor(cw * dpr));
      canvas.height = Math.max(1, Math.floor(ch * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const renderFrame = (now: number) => {
      if (disposed) return;
      if (cw === 0 || ch === 0) resize();
      if (cw > 0 && ch > 0) {
        const ptr = pointerTargetRef.current;
        const sm = smoothPointerRef.current;
        const tx = ptr.active && !reducedMotion ? ptr.x : 0.5;
        const ty = ptr.active && !reducedMotion ? ptr.y : 0.5;
        const lerp = reducedMotion ? 1 : 0.08;
        sm.x += (tx - sm.x) * lerp;
        sm.y += (ty - sm.y) * lerp;
        smoothActive += ((ptr.active && !reducedMotion ? 1 : 0) - smoothActive) * lerp;
        drawVectorChart(ctx, cw, ch, seriesRef.current, activeSeriesRef.current, {
          x: sm.x,
          y: sm.y,
          active: smoothActive,
          time: (now - start) / 1000,
        });
      }
      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    resize();
    renderFrame(performance.now());
    redrawStaticRef.current = () => renderFrame(performance.now());

    const onResize = () => {
      resize();
      if (reducedMotion) renderFrame(performance.now());
    };
    window.addEventListener('resize', onResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(canvas);

    return () => {
      disposed = true;
      redrawStaticRef.current = null;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, [state, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) redrawStaticRef.current?.();
  }, [series, activeSeries, reducedMotion]);

  if (state === 'loading') {
    return (
      <section className="w-full min-h-[500px] bg-[#06090e] flex flex-col items-center justify-center p-8" role="status" aria-live="polite">
        <div className="text-[#22d3ee] font-mono text-sm animate-pulse">_ INITIALIZING VECTOR DISPLAY</div>
        <div className="mt-4 w-64 h-1 bg-[#22d3ee]/20 relative overflow-hidden">
          <div className="h-full bg-[#22d3ee] w-[30%] animate-[sweep_2s_linear_infinite]" />
        </div>
      </section>
    );
  }

  if (state === 'empty') {
    return (
      <section className="w-full min-h-[500px] bg-[#06090e] flex flex-col items-center justify-center p-8 text-center" role="status" aria-live="polite">
        <div className="text-[#f472b6] font-mono text-lg mb-4">NO SIGNAL DETECTED</div>
        <p className="text-[#9ca3af] text-xs max-w-xs">Retro-futurist display requires an active data feed.</p>
        <button
          onClick={reconnect}
          className="mt-6 px-6 py-3 border border-[#22d3ee] text-[#22d3ee] font-mono rounded hover:bg-[#22d3ee] hover:text-[#06090e] transition-colors"
        >
          RECONNECT
        </button>
      </section>
    );
  }

  if (state === 'error') {
    return (
      <section className="w-full min-h-[500px] bg-[#06090e] flex flex-col items-center justify-center p-8 text-center" role="alert" aria-live="assertive">
        <div className="text-[#fb7185] font-mono text-lg mb-4">SYSTEM ERROR</div>
        <p className="text-[#9ca3af] text-xs max-w-xs">Vector display driver failed. Retry to reinitialise.</p>
        <button
          onClick={reconnect}
          className="mt-6 px-6 py-3 border border-[#22d3ee] text-[#22d3ee] font-mono rounded hover:bg-[#22d3ee] hover:text-[#06090e] transition-colors"
        >
          REBOOT
        </button>
      </section>
    );
  }

  const active = series.find((s) => s.id === activeSeries) || series[0];
  if (!active) return null;

  return (
    <section
      onPointerMove={handlePointerMove}
      onMouseMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onMouseLeave={handlePointerLeave}
      className="w-full min-h-[600px] bg-[#06090e] text-[#e2e8f0] p-6 md:p-12 relative overflow-hidden focus:outline-none"
      role="region"
      aria-label="Retro-futurism data visualisation terminal"
      tabIndex={0}
      onKeyDown={handleKey}
    >
      {/* CRT scanlines + vignette */}
      <div
        className="pointer-events-none inset-0 absolute z-10"
        style={{
          background: `
            linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%),
            linear-gradient(rgba(34, 211, 238, 0.03), rgba(34, 211, 238, 0.03) 1px, transparent 1px),
            radial-gradient(circle, rgba(34, 211, 238, 0.05) 0%, rgba(6, 9, 14, 0.85) 90%)
          `,
          backgroundSize: '100% 4px, 100% 2px, 100% 100%',
          ...(reducedMotion ? { animation: 'none' } : {}),
        }}
      />

      <div className="relative z-20 flex flex-col lg:flex-row gap-8 h-full">
        {/* Chart panel */}
        <div className="flex-1 flex flex-col relative border border-[#22d3ee]/40 bg-[#080d14]/80 rounded-2xl p-6 shadow-[0_0_30px_rgba(34,211,238,0.12)]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex gap-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="w-2 h-2 rounded-full" style={{ background: active.color, opacity: i === 0 ? 1 : 0.35 }} />
              ))}
            </div>
            <div className="text-[10px] font-mono text-[#22d3ee] tracking-widest uppercase">VECTOR MONITOR // {active.label}</div>
          </div>
          <div className="flex-1 min-h-[300px] md:min-h-[340px] relative">
            <canvas ref={canvasRef} className="w-full h-full block" />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-mono border-t border-white/10 pt-3">
            <span className="font-bold" style={{ color: active.color }}>{active.label}</span>
            <span className="text-[#94a3b8]">MAX {Math.max(...active.points.map((p) => p.y)).toFixed(1)}</span>
            <span className="text-[#94a3b8]">MIN {Math.min(...active.points.map((p) => p.y)).toFixed(1)}</span>
            <span className="text-[#94a3b8]">AVG {(active.points.reduce((a, b) => a + b.y, 0) / active.points.length).toFixed(1)}</span>
          </div>
        </div>

        {/* Terminal + series list */}
        <div className="w-full lg:w-72 flex flex-col gap-4">
          <div className="border border-[#22d3ee]/40 bg-[#080d14]/80 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-mono text-[#22d3ee] tracking-widest uppercase">data series</h3>
              <button
                onClick={reconnect}
                className="text-[10px] font-mono uppercase tracking-wider text-[#94a3b8] hover:text-[#22d3ee] transition-colors"
              >
                Sample ↻
              </button>
            </div>
            <ul className="space-y-2">
              {series.map((s) => {
                const sel = activeSeries === s.id;
                return (
                  <li
                    key={s.id}
                    onClick={() => setActiveSeries(s.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveSeries(s.id);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                      sel ? 'bg-[#22d3ee]/15 text-white font-bold border border-[#22d3ee]/50' : 'text-[#94a3b8] hover:text-white border border-transparent'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                    <span className="text-xs font-mono">{s.label}</span>
                    <span className="ml-auto text-[10px] text-[#94a3b8]">{s.points.length} pts</span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Command line */}
          <div className="border border-[#22d3ee]/40 bg-[#080d14]/80 rounded-2xl p-5">
            <h3 className="text-xs font-mono text-[#22d3ee] mb-3 tracking-widest uppercase">command line</h3>
            <div className="flex items-center gap-2 border border-white/10 rounded-lg px-2.5 py-1.5 bg-black/40">
              <span className="text-[#22d3ee] font-mono text-sm">{cmdFocus ? '>' : '$'}</span>
              <input
                ref={inputRef}
                type="text"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                onKeyDown={handleCmdKey}
                onFocus={() => setCmdFocus(true)}
                onBlur={() => setCmdFocus(false)}
                className="bg-transparent text-[#22d3ee] font-mono text-sm outline-none w-full placeholder-[#22d3ee]/40"
                placeholder="show sys"
                aria-label="Command input"
              />
            </div>
            <p className="mt-2 text-[10px] text-[#94a3b8] font-mono">
              Commands: show net / sys / mem / cpu, regen, clear
            </p>
          </div>
        </div>
      </div>

      {/* Hint */}
      <p className="relative z-20 mt-6 text-[10px] text-[#94a3b8] font-mono tracking-widest uppercase text-center">
        Arrow keys navigate series • ':' opens command line • Escape cancels
      </p>
    </section>
  );
}

export default RetroFuturismDashboard;
