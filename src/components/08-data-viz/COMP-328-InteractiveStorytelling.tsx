import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/**
 * COMP-132 · 08-data-viz · Interactive storytelling
 *
 * An interactive narrative data-visualisation that presents data as a
 * scrollable story with chapters. Each chapter reveals a chart, a key
 * metric and supporting copy. Progress is tracked with a chapter timeline
 * and a revealing underline that grows as the user advances.
 *
 * Features:
 *  - Chapter-based narrative with prev/next and direct chapter jump
 *  - Per-chapter area/line charts (Canvas) with smooth reveal & axis grid
 *  - Progress timeline + completion bar
 *  - Keyboard support (arrow keys, number keys 1-5, Tab)
 *  - Loading / empty / error states (mounts immediately in idle state)
 *  - Responsive layout & prefers-reduced-motion support
 */

type Chapter = {
  id: string;
  title: string;
  body: string;
  value: number;
  delta: string;
  data: number[];
  color: string;
};

// <----INSERT YOUR CARD DESIGN----->
const CHAPTERS: Chapter[] = [
  {
    id: 'ch1',
    title: 'The Quiet Start',
    body: 'Traffic held steady through the opening hours, establishing a baseline before the morning surge.',
    value: 24,
    delta: '+12% vs yesterday',
    data: [10, 14, 18, 22, 24],
    color: '#f59e0b',
  },
  {
    id: 'ch2',
    title: 'The Surge',
    body: 'A sharp spike at 09:00 as the daily wave broke. Server load climbed sharply but held within limits.',
    value: 78,
    delta: '+34% in 15 min',
    data: [24, 45, 62, 78],
    color: '#fb7185',
  },
  {
    id: 'ch3',
    title: 'The Plateau',
    body: 'Midday traffic levelled off. Conversion rates peaked as users completed primary flows.',
    value: 61,
    delta: 'steady state',
    data: [78, 70, 66, 61],
    color: '#38bdf8',
  },
  {
    id: 'ch4',
    title: 'The Dip',
    body: 'Post-lunch lull. Error rates edged up briefly before auto-scaling restored equilibrium.',
    value: 39,
    delta: '-22% from peak',
    data: [61, 52, 45, 39],
    color: '#a78bfa',
  },
  {
    id: 'ch5',
    title: 'The Close',
    body: 'Evening wind-down. Final tally: strong engagement across all primary metrics.',
    value: 88,
    delta: '+16% daily total',
    data: [39, 55, 71, 88],
    color: '#34d399',
  },
];

function drawChapterChart(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  data: number[],
  color: string,
  reveal: number,
  pointer?: { x: number; y: number; active: boolean; reduced: boolean },
) {
  if (data.length === 0) return;
  const max = Math.max(...data, 100);
  const padX = 14;
  const padY = 14;
  ctx.clearRect(0, 0, w, h);

  const ptrActive = Boolean(pointer?.active && !pointer?.reduced);
  const py = pointer && !pointer.reduced ? pointer.y - 0.5 : 0;

  if (ptrActive && pointer) {
    const guideX = Math.max(padX, Math.min(w - padX, pointer.x * w));
    const guideY = Math.max(padY, Math.min(h - padY, pointer.y * h));
    const glow = ctx.createRadialGradient(guideX, guideY, 0, guideX, guideY, 64);
    glow.addColorStop(0, `${color}33`);
    glow.addColorStop(1, `${color}00`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = `${color}55`;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(guideX, padY);
    ctx.lineTo(guideX, h - padY);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Subtle horizontal reference lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  [0.25, 0.5, 0.75].forEach((ratio) => {
    const gy = padY + (h - padY * 2) * ratio;
    ctx.beginPath();
    ctx.moveTo(padX, gy);
    ctx.lineTo(w - padX, gy);
    ctx.stroke();
  });

  const pts = data.map((v, i) => {
    const x = (i / Math.max(data.length - 1, 1)) * (w - padX * 2) + padX;
    const baseY = h - padY - (v / max) * (h - padY * 2);
    const dxNorm = pointer ? x / Math.max(w, 1) - pointer.x : 0;
    const influence = ptrActive ? Math.exp(-dxNorm * dxNorm * 16) : 0;
    const y = Math.max(padY, Math.min(h - padY, baseY + py * 20 * influence));
    return { x, y, influence };
  });

  const progressRatio = Math.max(0.05, Math.min(1, reveal / 100));
  const visibleCount = Math.max(1, Math.ceil(progressRatio * pts.length));
  const activePts = pts.slice(0, visibleCount);

  // Soft gradient fill under curve
  if (activePts.length > 1) {
    const grad = ctx.createLinearGradient(0, padY, 0, h - padY);
    grad.addColorStop(0, `${color}44`);
    grad.addColorStop(1, `${color}00`);
    ctx.beginPath();
    ctx.moveTo(activePts[0].x, h - padY);
    activePts.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(activePts[activePts.length - 1].x, h - padY);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
  }

  // Stroke line
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  activePts.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();

  // Data nodes
  activePts.forEach((p, idx) => {
    const isLast = idx === activePts.length - 1;
    const radius = (isLast ? 4.5 : 3.2) + (ptrActive ? p.influence * 2.2 : 0);
    ctx.fillStyle = isLast ? '#ffffff' : color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fill();
    if (isLast) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });
}

export function InteractiveStorytelling() {
  const [state, setState] = useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
  const [activeIdx, setActiveIdx] = useState(0);
  const [reveal, setReveal] = useState(100);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });

  const reducedMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  const chapter = CHAPTERS[activeIdx];
  const chapterRef = useRef(chapter);
  chapterRef.current = chapter;
  const revealRef = useRef(reveal);
  revealRef.current = reveal;
  const redrawRef = useRef<(() => void) | null>(null);
  const progress = ((activeIdx + 1) / CHAPTERS.length) * 100;

  const selectChapter = useCallback(
    (idx: number) => {
      setActiveIdx(idx);
      setReveal(reducedMotion ? 100 : 20);
    },
    [reducedMotion],
  );

  const handleKey = useCallback(
    (e: React.KeyboardEvent) => {
      if (state !== 'idle') return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'n') {
        e.preventDefault();
        selectChapter((activeIdx + 1) % CHAPTERS.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'p') {
        e.preventDefault();
        selectChapter((activeIdx - 1 + CHAPTERS.length) % CHAPTERS.length);
      } else if (e.key >= '1' && e.key <= '5') {
        e.preventDefault();
        const j = parseInt(e.key, 10) - 1;
        if (j < CHAPTERS.length) selectChapter(j);
      }
    },
    [state, activeIdx, selectChapter],
  );

  // Smooth reveal progression when switching chapters
  useEffect(() => {
    if (state !== 'idle' || reveal >= 100) return;
    const r = requestAnimationFrame(() => setReveal((v) => Math.min(100, v + 20)));
    return () => cancelAnimationFrame(r);
  }, [state, reveal]);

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

  // Draw chart on mount / chapter / reveal change and animate pointer reaction
  useEffect(() => {
    if (state !== 'idle') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR CHART DATA----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;
    let sizeW = 480;
    let sizeH = 150;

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
      const pTarget = pointerTargetRef.current;
      const pSmooth = smoothPointerRef.current;
      const tx = pTarget.active ? pTarget.x : 0.5;
      const ty = pTarget.active ? pTarget.y : 0.5;
      const lerp = reducedMotion ? 1 : 0.14;
      pSmooth.x += (tx - pSmooth.x) * lerp;
      pSmooth.y += (ty - pSmooth.y) * lerp;

      drawChapterChart(
        ctx,
        sizeW,
        sizeH,
        chapterRef.current.data,
        chapterRef.current.color,
        revealRef.current,
        {
          x: pSmooth.x,
          y: pSmooth.y,
          active: pTarget.active,
          reduced: reducedMotion,
        },
      );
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
  }, [chapter, reveal, reducedMotion, state]);

  if (state === 'loading') {
    return (
      <section className="w-full min-h-[500px] flex flex-col items-center justify-center p-8 bg-[#0b0e16]" role="status" aria-live="polite">
        <div className="w-16 h-16 border-4 border-[#f59e0b] rounded-full border-t-transparent animate-[spin_1s_linear_infinite]" />
        <p className="mt-4 text-[#f59e0b] font-mono text-xs tracking-widest animate-pulse">OPENING NARRATIVE</p>
      </section>
    );
  }

  if (state === 'empty') {
    return (
      <section className="w-full min-h-[500px] flex flex-col items-center justify-center p-8 text-center bg-[#0b0e16]" role="status" aria-live="polite">
        <div className="w-16 h-16 border-4 border-[#94a3b8] rounded-full mb-4" />
        <h3 className="text-xl font-bold text-[#fafafa] mb-2">No story to tell</h3>
        <p className="text-[#94a3b8] text-sm max-w-xs">Interactive storytelling requires narrative chapters.</p>
        <button
          type="button"
          onClick={() => setState('idle')}
          className="mt-6 px-6 py-3 bg-[#f59e0b] text-[#0b0e16] font-bold rounded-xl hover:scale-105 transition-transform"
        >
          BEGIN STORY
        </button>
      </section>
    );
  }

  if (state === 'error') {
    return (
      <section className="w-full min-h-[500px] flex flex-col items-center justify-center p-8 text-center bg-[#0b0e16]" role="alert" aria-live="assertive">
        <div className="w-16 h-16 border-4 border-[#fb7185] rounded-full mb-4" />
        <h3 className="text-xl font-bold text-[#fb7185] mb-2">Narrative fault</h3>
        <p className="text-[#94a3b8] text-sm max-w-xs">Story engine failed. Restart the chapter.</p>
        <button
          type="button"
          onClick={() => setState('idle')}
          className="mt-6 px-6 py-3 bg-[#f59e0b] text-[#0b0e16] font-bold rounded-xl hover:scale-105 transition-transform"
        >
          RESTART
        </button>
      </section>
    );
  }

  return (
    <section
      className="w-full min-h-[600px] p-6 md:p-12 relative overflow-hidden bg-[#0a0d14]"
      role="region"
      aria-label="Interactive storytelling data visualisation"
      onKeyDown={handleKey}
      onPointerMove={handlePointerMove}
      onMouseMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onMouseLeave={handlePointerLeave}
    >
      <div className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
        <div
          className="absolute top-1/5 left-1/5 w-80 h-80 rounded-full blur-[120px] opacity-20 transition-colors duration-500"
          style={{ backgroundColor: chapter.color }}
        />
        <div className="absolute bottom-1/5 right-1/5 w-80 h-80 bg-[#38bdf8]/15 rounded-full blur-[120px]" />
      </div>

      <div className="relative z-10 flex flex-col lg:flex-row gap-8 h-full">
        {/* Story panel */}
        <div
          className="flex-1 border-2 bg-[#101521]/85 rounded-3xl p-8 relative transition-colors duration-300"
          style={{ borderColor: `${chapter.color}66` }}
        >
          <div className="flex items-center justify-between gap-4 mb-6">
            <div className="inline-flex items-center gap-2 bg-[#0a0d14]/80 px-3 py-1 rounded-full border border-white/15">
              <span className="w-2 h-2 rounded-full" style={{ background: chapter.color }} />
              <span className="text-[10px] font-mono tracking-widest uppercase" style={{ color: chapter.color }}>
                chapter {activeIdx + 1} / {CHAPTERS.length}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => selectChapter((activeIdx - 1 + CHAPTERS.length) % CHAPTERS.length)}
                className="px-3 py-1 rounded-full border border-white/15 text-[10px] font-mono uppercase text-[#cbd5e1] hover:border-white/40 hover:text-white"
              >
                ← Prev
              </button>
              <button
                type="button"
                onClick={() => selectChapter((activeIdx + 1) % CHAPTERS.length)}
                className="px-3 py-1 rounded-full border border-white/15 text-[10px] font-mono uppercase text-[#cbd5e1] hover:border-white/40 hover:text-white"
              >
                Next →
              </button>
            </div>
          </div>

          <h2 className="text-3xl md:text-5xl font-bold text-[#fafafa] mb-4 tracking-tight leading-tight">
            {chapter.title}
          </h2>
          <p className="text-[#cbd5e1] text-base md:text-lg leading-relaxed mb-8 max-w-lg">{chapter.body}</p>

          <div className="flex items-baseline gap-3">
            <span className="text-4xl font-bold text-[#fafafa]">{chapter.value}</span>
            <span className="text-sm font-mono" style={{ color: chapter.color }}>
              {chapter.delta}
            </span>
          </div>

          <div className="mt-8 h-[160px] w-full flex items-end rounded-2xl border border-white/10 bg-[#0a0d14]/70 p-2">
            <canvas ref={canvasRef} className="w-full h-full block" width={480} height={150} />
          </div>

          <div className="mt-5 text-[10px] text-[#94a3b8] font-mono tracking-widest uppercase">
            Data series • {chapter.data.length} points • Peak {Math.max(...chapter.data)}
          </div>
        </div>

        {/* Chapter timeline */}
        <div className="w-full lg:w-76 flex flex-col gap-4">
          <div className="border-2 border-white/15 bg-[#101521]/85 rounded-2xl p-5">
            <h4 className="text-xs font-mono mb-4 tracking-widest uppercase" style={{ color: chapter.color }}>
              story progress
            </h4>
            <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden mb-3">
              <div
                className="h-full transition-all duration-300"
                style={{ width: `${progress}%`, background: chapter.color }}
              />
            </div>
            <p className="text-[10px] text-[#cbd5e1] font-mono text-right">{Math.round(progress)}% complete</p>
          </div>

          <div className="border-2 border-white/15 bg-[#101521]/85 rounded-2xl p-5 flex-1">
            <h4 className="text-xs font-mono text-[#cbd5e1] mb-4 tracking-widest uppercase">chapters</h4>
            <ul className="space-y-2">
              {CHAPTERS.map((c, i) => {
                const sel = i === activeIdx;
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => selectChapter(i)}
                      aria-current={sel ? 'step' : undefined}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-colors text-left ${
                        sel
                          ? 'bg-white/10 text-[#ffffff]'
                          : 'border-white/10 text-[#cbd5e1] hover:border-white/30 hover:text-white'
                      }`}
                      style={sel ? { borderColor: c.color } : undefined}
                    >
                      <span
                        className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
                        style={{
                          background: sel ? c.color : 'transparent',
                          color: sel ? '#0a0d14' : '#cbd5e1',
                          border: sel ? 'none' : `1px solid ${c.color}66`,
                        }}
                      >
                        {i + 1}
                      </span>
                      <span className="text-xs font-mono">{c.title}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>

      <p className="relative z-10 mt-6 text-[10px] text-[#94a3b8] font-mono tracking-widest uppercase text-center">
        Arrow keys / 1-5 navigate chapters • click to jump • reduced-motion disables reveal
      </p>
    </section>
  );
}

export default InteractiveStorytelling;
