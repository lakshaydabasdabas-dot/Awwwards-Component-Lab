import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/**
 * COMP-131 · 08-data-viz · Architectural interfaces
 *
 * An architectural blueprint-style data visualisation. Metrics are rendered
 * as a site plan with structural columns, load-bearing beams, floor plates
 * and a precise engineering grid. Column heights encode values; beam spans
 * show relationships. Styled like a technical drawing with blueprint paper,
 * white linework, dimension callouts and title-block metadata.
 *
 * Features:
 *  - Responsive blueprint canvas with engineering grid and structural elevation
 *  - All 6 distinct column bays rendered cleanly without clipping or overlap
 *  - Interactive dimension callouts on column selection
 *  - Loading / empty / error states with blueprint styling
 *  - Keyboard navigation (arrow keys, Tab, Enter)
 *  - prefers-reduced-motion support
 */

type MetricColumn = {
  id: string;
  label: string;
  value: number;
  x: number;
  y: number;
};

// <----INSERT YOUR FOOTER CONTENT----->
const COLUMNS: MetricColumn[] = [
  { id: 'c1', label: 'Foundation Load', value: 78, x: 1, y: 1 },
  { id: 'c2', label: 'Beam Span A', value: 54, x: 3, y: 1 },
  { id: 'c3', label: 'Floor Plate 1', value: 91, x: 5, y: 1 },
  { id: 'c4', label: 'Core Wall', value: 63, x: 7, y: 1 },
  { id: 'c5', label: 'Truss B', value: 41, x: 9, y: 1 },
  { id: 'c6', label: 'Roof Slab', value: 88, x: 11, y: 1 },
];

const GRID_COLS = 12;
const GRID_ROWS = 8;

export function ArchitecturalInterface() {
  const [state, setState] = useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
  const [selectedId, setSelectedId] = useState<string | null>('c1');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });
  const selectedIdRef = useRef<string | null>(selectedId);
  selectedIdRef.current = selectedId;
  const redrawRef = useRef<(() => void) | null>(null);
  const reducedMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  useEffect(() => {
    if (state !== 'loading') return;
    const t = setTimeout(() => setState('idle'), 350);
    return () => clearTimeout(t);
  }, [state]);

  const column = useMemo(() => COLUMNS.find((c) => c.id === selectedId) || COLUMNS[0], [selectedId]);

  const handleKey = useCallback(
    (e: React.KeyboardEvent) => {
      if (state !== 'idle') return;
      const ids = COLUMNS.map((c) => c.id);
      const cur = selectedId ? ids.indexOf(selectedId) : -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedId(ids[(cur + 1) % ids.length]);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedId(ids[(cur - 1 + ids.length) % ids.length]);
      }
    },
    [state, selectedId],
  );

  const handlePointerMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  }, []);

  const handlePointerLeave = useCallback(() => {
    pointerTargetRef.current.active = false;
  }, []);

  // Draw responsive structural blueprint cleanly inside viewport
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || state !== 'idle') return;
    // <----INSERT YOUR CHART DATA----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;
    let sizeW = 640;
    let sizeH = 420;

    const resize = () => {
      if (disposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      sizeW = Math.max(1, rect.width);
      sizeH = Math.max(1, rect.height);
      canvas.width = Math.floor(sizeW * dpr);
      canvas.height = Math.floor(sizeH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawScene = () => {
      if (disposed) return;
      const w = sizeW;
      const h = sizeH;
      const curSelectedId = selectedIdRef.current;
      const curColumn = COLUMNS.find((c) => c.id === curSelectedId) || COLUMNS[0];

      const pTarget = pointerTargetRef.current;
      const pSmooth = smoothPointerRef.current;
      const tx = pTarget.active ? pTarget.x : 0.5;
      const ty = pTarget.active ? pTarget.y : 0.5;
      const lerp = reducedMotion ? 1 : 0.12;
      pSmooth.x += (tx - pSmooth.x) * lerp;
      pSmooth.y += (ty - pSmooth.y) * lerp;
      const px = reducedMotion ? 0 : pSmooth.x - 0.5;
      const py = reducedMotion ? 0 : pSmooth.y - 0.5;

      // Blueprint paper bg
      ctx.fillStyle = '#0b1523';
      ctx.fillRect(0, 0, w, h);

      if (pTarget.active && !reducedMotion) {
        const gx = pSmooth.x * w;
        const gy = pSmooth.y * h;
        const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, 150);
        glow.addColorStop(0, 'rgba(165, 243, 252, 0.12)');
        glow.addColorStop(1, 'rgba(165, 243, 252, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);
      }

      const padX = 42;
      const padTop = 52;
      const padBottom = 46;
      const unit = Math.max(18, Math.min((w - padX * 2) / GRID_COLS, (h - padTop - padBottom) / GRID_ROWS));
      const gridW = unit * GRID_COLS;
      const gridH = unit * GRID_ROWS;
      const ox = (w - gridW) / 2 + px * 12;
      const oy = padTop + (h - padTop - padBottom - gridH) / 2 + py * 8;

      // Engineering grid
      ctx.strokeStyle = '#1e3a4a';
      ctx.lineWidth = 1;
      for (let i = 0; i <= GRID_COLS; i++) {
        const pxLine = ox + i * unit;
        ctx.beginPath();
        ctx.moveTo(pxLine, oy);
        ctx.lineTo(pxLine, oy + gridH);
        ctx.stroke();
      }
      for (let j = 0; j <= GRID_ROWS; j++) {
        const pyLine = oy + j * unit;
        ctx.beginPath();
        ctx.moveTo(ox, pyLine);
        ctx.lineTo(ox + gridW, pyLine);
        ctx.stroke();
      }

      // Outer border & clearly separated header title above border
      ctx.strokeStyle = '#a5f3fc';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(ox, oy, gridW, gridH);
      ctx.fillStyle = '#a5f3fc';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('SITE PLAN // STRUCTURAL DATA VISUALISATION', ox, oy - 12);

      // Horizontal datum line
      const baseY = oy + gridH - unit * 0.9;
      ctx.strokeStyle = 'rgba(165, 243, 252, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ox + unit * 0.4, baseY);
      ctx.lineTo(ox + gridW - unit * 0.4, baseY);
      ctx.stroke();

      // Load-bearing beam span connecting column tops
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      COLUMNS.forEach((c, idx) => {
        const cx = ox + c.x * unit;
        const barH = (c.value / 100) * (gridH - unit * 1.8);
        if (idx === 0) ctx.moveTo(cx, baseY - barH);
        else ctx.lineTo(cx, baseY - barH);
      });
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw all 6 columns cleanly without overlap
      const barW = Math.max(16, unit * 0.95);
      COLUMNS.forEach((c) => {
        const sel = curSelectedId === c.id;
        const cx = ox + c.x * unit;
        const barH = (c.value / 100) * (gridH - unit * 1.8);

        ctx.fillStyle = sel ? 'rgba(255, 255, 255, 0.92)' : 'rgba(34, 211, 238, 0.78)';
        ctx.fillRect(cx - barW / 2, baseY - barH, barW, barH);
        ctx.strokeStyle = sel ? '#ffffff' : '#67e8f9';
        ctx.lineWidth = sel ? 2 : 1;
        ctx.strokeRect(cx - barW / 2, baseY - barH, barW, barH);

        // Value readout above bar
        ctx.fillStyle = sel ? '#fbbf24' : '#e2e8f0';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${c.value}`, cx, baseY - barH - 7);

        // Bay label below datum
        ctx.fillStyle = sel ? '#ffffff' : '#cbd5e1';
        ctx.font = '10px monospace';
        const shortLabel = c.label.split(' ')[0];
        ctx.fillText(shortLabel, cx, baseY + 16);
      });

      // Selected column dashed framing callout
      if (curColumn) {
        const cx = ox + curColumn.x * unit;
        const barH = (curColumn.value / 100) * (gridH - unit * 1.8);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(cx - barW / 2 - 5, baseY - barH - 5, barW + 10, barH + 10);
        ctx.setLineDash([]);
      }

      if (pTarget.active && !reducedMotion) {
        const cx = Math.max(ox, Math.min(ox + gridW, pSmooth.x * w));
        const cy = Math.max(oy, Math.min(oy + gridH, pSmooth.y * h));
        ctx.strokeStyle = 'rgba(165, 243, 252, 0.25)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(cx, oy);
        ctx.lineTo(cx, oy + gridH);
        ctx.moveTo(ox, cy);
        ctx.lineTo(ox + gridW, cy);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.textAlign = 'start';
    };

    const tick = () => {
      if (disposed) return;
      drawScene();
      if (!reducedMotion) {
        rafId = requestAnimationFrame(tick);
      }
    };

    resize();
    redrawRef.current = drawScene;
    const handleResize = () => {
      resize();
      drawScene();
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    ro?.observe(canvas);
    window.addEventListener('resize', handleResize);
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', handleResize);
      redrawRef.current = null;
    };
  }, [state, reducedMotion]);

  useEffect(() => {
    if (reducedMotion && state === 'idle') {
      redrawRef.current?.();
    }
  }, [selectedId, reducedMotion, state]);

  if (state === 'loading') {
    return (
      <section className="w-full min-h-[500px] flex flex-col items-center justify-center p-8 bg-[#0b1523]" role="status" aria-live="polite">
        <div className="w-16 h-16 border-4 border-[#a5f3fc] rounded-full border-t-transparent animate-[spin_1s_linear_infinite]" />
        <p className="mt-4 text-[#a5f3fc] font-mono text-xs tracking-widest animate-pulse">RENDERING BLUEPRINT</p>
      </section>
    );
  }

  if (state === 'empty') {
    return (
      <section className="w-full min-h-[500px] flex flex-col items-center justify-center p-8 text-center bg-[#0b1523]" role="status" aria-live="polite">
        <div className="w-16 h-16 border-4 border-[#9ca3af] rounded-full mb-4" />
        <h3 className="text-xl font-bold text-[#fafafa] mb-2">No site data</h3>
        <p className="text-[#cbd5e1] text-sm max-w-xs">Architectural interface requires structural metrics.</p>
        <button
          type="button"
          onClick={() => setState('idle')}
          className="mt-6 px-6 py-3 bg-[#a5f3fc] text-[#0b1523] font-bold rounded-xl hover:scale-105 transition-transform"
        >
          LOAD PLAN
        </button>
      </section>
    );
  }

  if (state === 'error') {
    return (
      <section className="w-full min-h-[500px] flex flex-col items-center justify-center p-8 text-center bg-[#0b1523]" role="alert" aria-live="assertive">
        <div className="w-16 h-16 border-4 border-[#ff4d4d] rounded-full mb-4" />
        <h3 className="text-xl font-bold text-[#ff4d4d] mb-2">Drawing fault</h3>
        <p className="text-[#cbd5e1] text-sm max-w-xs">Blueprint renderer failed. Reload the sheet.</p>
        <button
          type="button"
          onClick={() => setState('idle')}
          className="mt-6 px-6 py-3 bg-[#a5f3fc] text-[#0b1523] font-bold rounded-xl hover:scale-105 transition-transform"
        >
          RELOAD
        </button>
      </section>
    );
  }

  return (
    <section
      className="w-full min-h-[600px] p-6 md:p-12 relative overflow-hidden bg-[#08101b]"
      role="region"
      aria-label="Architectural blueprint data visualisation"
      onKeyDown={handleKey}
      onPointerMove={handlePointerMove}
      onMouseMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onMouseLeave={handlePointerLeave}
    >
      <div className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-0 left-0 w-full h-full bg-[repeating-linear-gradient(0deg,#122130_0px,#122130_1px,#0b1523_1px,#0b1523_2px)] opacity-60" />
        <div className="absolute top-1/4 left-1/10 w-64 h-64 bg-[#a5f3fc]/15 rounded-full blur-[90px]" />
      </div>

      <div className="relative z-10 flex flex-col lg:flex-row gap-8 h-full">
        {/* Blueprint canvas */}
        <div className="flex-1 border-2 border-[#a5f3fc]/50 bg-[#0b1523]/75 rounded-2xl p-6 pt-10 pb-10 relative">
          <div className="absolute top-3 left-4 z-10 flex items-center gap-1.5 bg-[#0b1523]/90 px-2.5 py-0.5 rounded border border-[#a5f3fc]/25">
            <span className="w-1.5 h-1.5 rounded-full bg-[#a5f3fc]" />
            <span className="text-[10px] font-mono text-[#a5f3fc] tracking-widest uppercase">sheet a-101</span>
          </div>
          <div className="flex items-center justify-center h-[420px] w-full">
            <canvas ref={canvasRef} className="w-full max-w-full h-full block" width={640} height={420} />
          </div>
          <div className="absolute bottom-3 left-4 z-10 text-[10px] text-[#cbd5e1] font-mono">
            scale 1:100 • structural data layer
          </div>
        </div>

        {/* Detail / title block */}
        <div className="w-full lg:w-96 flex flex-col gap-4">
          <div className="border-2 border-[#a5f3fc]/40 bg-[#0b1523]/80 rounded-2xl p-6 relative">
            <div className="text-[10px] font-mono text-[#a5f3fc] tracking-widest uppercase mb-3">
              title block
            </div>
            <div>
              <h3 className="text-2xl font-bold text-[#ffffff] mb-2">{column.label}</h3>
              <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden mb-4">
                <div className="h-full transition-all duration-300" style={{ width: `${column.value}%`, background: '#a5f3fc' }} />
              </div>
              <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                <div>
                  <span className="block text-[#cbd5e1] mb-1">load value</span>
                  <span className="text-[#a5f3fc] font-bold">{column.value} kN</span>
                </div>
                <div>
                  <span className="block text-[#cbd5e1] mb-1">grid ref</span>
                  <span className="text-[#a5f3fc] font-bold">G-{column.x}{column.y}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="border-2 border-[#fbbf24]/45 bg-[#0b1523]/80 rounded-2xl p-6">
            <h4 className="text-xs font-mono text-[#fbbf24] mb-3 tracking-widest uppercase">column schedule</h4>
            <ul className="space-y-2">
              {COLUMNS.map((c) => {
                const sel = selectedId === c.id;
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(c.id)}
                      className={`w-full flex items-center justify-between p-2.5 rounded border transition-colors text-left ${
                        sel
                          ? 'bg-[#a5f3fc]/15 border-[#a5f3fc] text-[#ffffff]'
                          : 'border-white/15 text-[#cbd5e1] hover:border-[#a5f3fc]/60 hover:text-[#ffffff]'
                      }`}
                    >
                      <span className="text-xs font-mono">{c.label}</span>
                      <span className="text-xs font-mono text-right w-12" style={{ color: sel ? '#fbbf24' : '#a5f3fc' }}>
                        {c.value}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>

      <p className="relative z-10 mt-6 text-[10px] text-[#cbd5e1]/80 font-mono tracking-widest uppercase text-center">
        Arrow keys navigate columns • blueprint sheet • reduced-motion disables pulse
      </p>
    </section>
  );
}

export default ArchitecturalInterface;
