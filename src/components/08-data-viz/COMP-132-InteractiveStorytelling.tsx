/// <reference types="vite/client" />
import React, { useEffect, useRef, useState } from 'react';

/**
 * COMP-132 — Interactive Storytelling
 * Palette: Swiss Ivory (#F5F3EE) + Vermilion (#FF3B00) + charcoal ink
 * A narrative data-visualisation world: Canvas 2D fluid particle mesh, SVG feTurbulence
 * displacement waveform per chapter, editorial typography, and chapter stepper.
 * Mounts instantly at frame 0 — zero props required.
 */

export interface COMP132Props {
  className?: string;
  chapter?: number;
}

// <----INSERT YOUR CARD DESIGN----->
const CHAPTERS = [
  {
    title: 'The Signal',
    tag: 'ORIGIN · 01',
    body: 'A single pulse in the silence. The first data point arrives unannounced, breaking the void with a frequency that cannot be ignored.',
    metric: '1.0 Hz',
    turb: '0.012',
    scale: 8,
  },
  {
    title: 'The Pattern',
    tag: 'COHERENCE · 02',
    body: 'Repetition emerges. What began as noise resolves into structure — a grid of meaning forming beneath the surface of the stream.',
    metric: '7.4 σ',
    turb: '0.020',
    scale: 14,
  },
  {
    title: 'The Fracture',
    tag: 'ANOMALY · 03',
    body: 'The system cracks. Anomalies multiply and the clean lines distort. Truth is no longer a line but a field of competing vectors.',
    metric: '42 Δ',
    turb: '0.036',
    scale: 28,
  },
  {
    title: 'The Resolution',
    tag: 'EQUILIBRIUM · 04',
    body: 'Order returns, transformed. The data settles into a new equilibrium — richer, sharper, and more alive than before the break.',
    metric: '∞',
    turb: '0.015',
    scale: 10,
  },
];

// <----INSERT YOUR CHART DATA----->
export function COMP_132_InteractiveStorytelling({
  className = '',
  chapter = 0,
}: COMP132Props = {}): React.ReactElement {
  const hostRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeChapter, setActiveChapter] = useState(
    Math.max(0, Math.min(CHAPTERS.length - 1, chapter)),
  );
  const [ready, setReady] = useState(false);

  const simRef = useRef({ chapter: activeChapter, px: 0.5, py: 0.5, tx: 0.5, ty: 0.5 });
  useEffect(() => {
    simRef.current.chapter = activeChapter;
  }, [activeChapter]);

  // ── Canvas 2D fluid particle mesh (cached fills, zero per-frame gradient allocations) ──
  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;
    // <----INSERT YOUR CHART DATA----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = Math.max(1, host.clientWidth);
    let height = Math.max(1, host.clientHeight);
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, host.clientWidth);
      height = Math.max(1, host.clientHeight);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(host);
    window.addEventListener('resize', resize);

    const onPointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      simRef.current.tx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      simRef.current.ty = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    };
    host.addEventListener('pointermove', onPointerMove);

    const particleCount = 96;
    const particles: { x: number; y: number; vx: number; vy: number; r: number; phase: number }[] = [];
    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: ((i * 37) % 100) / 100,
        y: ((i * 53 + 17) % 100) / 100,
        vx: (Math.sin(i * 1.7) * 0.5) * 0.0007,
        vy: (Math.cos(i * 2.3) * 0.5) * 0.0007,
        r: 1.4 + (i % 4) * 0.65,
        phase: i * 0.45,
      });
    }

    let disposed = false;
    let rafId = 0;
    const start = performance.now();

    const draw = () => {
      if (disposed) return;
      const t = prefersReduced ? 0.5 : (performance.now() - start) / 1000;
      const s = simRef.current;
      s.px += (s.tx - s.px) * 0.07;
      s.py += (s.ty - s.py) * 0.07;
      const ptrX = s.px * width;
      const ptrY = s.py * height;
      const ch = s.chapter;

      ctx.clearRect(0, 0, width, height);

      // Update positions according to chapter narrative dynamics
      const speedMult = ch === 2 ? 1.8 : ch === 1 ? 0.9 : ch === 3 ? 0.65 : 1.0;
      for (let i = 0; i < particleCount; i++) {
        const p = particles[i];
        if (!prefersReduced) {
          const driftX = ch === 2 ? Math.sin(t * 2.2 + p.phase) * 0.0009 : Math.cos(t * 0.8 + p.phase) * 0.0004;
          const driftY = ch === 1 ? Math.sin(p.x * 6.0 + t) * 0.0003 : Math.sin(t * 0.9 + p.phase) * 0.0004;
          p.x += (p.vx * speedMult) + driftX;
          p.y += (p.vy * speedMult) + driftY;
          if (p.x < 0.02 || p.x > 0.98) p.vx *= -1;
          if (p.y < 0.02 || p.y > 0.98) p.vy *= -1;
          p.x = Math.max(0.01, Math.min(0.99, p.x));
          p.y = Math.max(0.01, Math.min(0.99, p.y));
        }
      }

      // Connecting filaments
      ctx.lineWidth = 0.85;
      const maxDist = ch === 1 ? 145 : 125;
      for (let i = 0; i < particleCount; i++) {
        const p = particles[i];
        const px = p.x * width;
        const py = p.y * height;

        for (let j = i + 1; j < particleCount; j++) {
          const q = particles[j];
          const qx = q.x * width;
          const qy = q.y * height;
          const dist = Math.hypot(qx - px, qy - py);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * (ch === 2 ? 0.28 : 0.19);
            ctx.strokeStyle = ch === 2
              ? `rgba(255, 59, 0, ${alpha.toFixed(3)})`
              : `rgba(17, 17, 17, ${(alpha * 0.7).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(qx, qy);
            ctx.stroke();
          }
        }
      }

      // Nodes + subtle outer pulse rings (zero gradient allocation per frame)
      for (let i = 0; i < particleCount; i++) {
        const p = particles[i];
        const px = p.x * width;
        const py = p.y * height;
        const distToPtr = Math.hypot(px - ptrX, py - ptrY);
        const nearPtr = distToPtr < 160 ? 1 - distToPtr / 160 : 0;

        ctx.fillStyle = i % 3 === 0 || nearPtr > 0.25 ? 'rgba(255, 59, 0, 0.55)' : 'rgba(17, 17, 17, 0.32)';
        ctx.beginPath();
        ctx.arc(px, py, p.r + nearPtr * 2.2, 0, Math.PI * 2);
        ctx.fill();

        if (i % 8 === 0 || nearPtr > 0.45) {
          ctx.strokeStyle = `rgba(255, 59, 0, ${(0.22 + nearPtr * 0.35).toFixed(2)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(px, py, p.r * 2.8 + Math.sin(t * 2 + p.phase) * 1.4, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };
    draw();
    setReady(true);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      host.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  const cur = CHAPTERS[activeChapter];

  return (
    <section
      ref={hostRef}
      className={`
        relative min-h-[680px] w-full overflow-hidden rounded-3xl bg-[#F5F3EE] text-[#111111]
        border border-[#FF3B00]/25 shadow-[0_25px_50px_-10px_rgba(255,59,0,0.10)] flex flex-col justify-between
        ${className}
      `}
      role="region"
      aria-label="Interactive storytelling narrative data field"
      data-preview-ready={ready ? 'true' : 'false'}
    >
      {/* Background fluid particle mesh */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0"
        aria-hidden="true"
      />

      <div className="relative z-10 p-6 md:p-10 max-w-6xl mx-auto w-full flex-1 flex flex-col justify-between pointer-events-none">
        {/* Top bar + Chapter navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 pointer-events-auto" role="group" aria-label="Story chapters">
            {CHAPTERS.map((c, i) => (
              <button
                key={c.title}
                type="button"
                onClick={() => setActiveChapter(i)}
                className={`rounded-full px-4 py-1.5 text-xs font-mono font-bold transition-all border-2 cursor-pointer ${
                  activeChapter === i
                    ? 'bg-[#FF3B00] text-[#F5F3EE] border-[#FF3B00] shadow-[0_0_0_4px_rgba(255,59,0,0.2)]'
                    : 'bg-[#F5F3EE]/70 text-[#111111]/75 border-[#111111]/20 hover:border-[#FF3B00]'
                }`}
                aria-pressed={activeChapter === i}
                aria-label={`Chapter ${i + 1}: ${c.title}`}
              >
                0{i + 1}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={() => setActiveChapter((prev) => (prev - 1 + CHAPTERS.length) % CHAPTERS.length)}
              className="px-3.5 py-1.5 rounded-full border border-[#111111]/25 bg-[#F5F3EE]/70 text-xs font-mono font-bold uppercase tracking-wider hover:border-[#FF3B00] hover:text-[#FF3B00] transition-colors cursor-pointer"
            >
              ← Prev
            </button>
            <button
              type="button"
              onClick={() => setActiveChapter((prev) => (prev + 1) % CHAPTERS.length)}
              className="px-3.5 py-1.5 rounded-full border border-[#111111] bg-[#111111] text-[#F5F3EE] text-xs font-mono font-bold uppercase tracking-wider hover:bg-[#FF3B00] hover:border-[#FF3B00] transition-colors cursor-pointer"
            >
              Next →
            </button>
          </div>
        </div>

        {/* Active chapter spread */}
        <div className="my-auto py-4">
          <div className="relative rounded-3xl p-7 md:p-10 border border-[#FF3B00]/30 bg-[#FFFFFF]/65 backdrop-blur-sm grid grid-cols-12 gap-8 items-center pointer-events-auto">
            <div className="col-span-12 lg:col-span-7 flex flex-col">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-full bg-[#FF3B00] flex items-center justify-center text-[#F5F3EE] font-black text-base shrink-0">
                  {activeChapter + 1}
                </div>
                <span className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#FF3B00]">
                  {cur.tag}
                </span>
              </div>

              <h2 className="text-[clamp(2.2rem,5vw,3.9rem)] font-black tracking-tighter italic leading-[0.95] text-[#111111] mb-4">
                {cur.title}
              </h2>

              <p className="text-[clamp(1rem,1.3vw,1.2rem)] leading-relaxed max-w-xl text-[#111111]/85 mb-8">
                {cur.body}
              </p>

              <div className="flex items-end justify-between gap-4 border-t border-[#111111]/15 pt-5">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#111111]/55">
                    SIGNAL METRIC
                  </span>
                  <span className="text-[clamp(1.75rem,3.5vw,2.6rem)] font-black font-mono text-[#FF3B00] leading-none">
                    {cur.metric}
                  </span>
                </div>
                <div className="text-right font-mono">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-[#111111]/55">CHAPTER</div>
                  <div className="text-sm font-bold text-[#111111]">
                    {activeChapter + 1} / {CHAPTERS.length}
                  </div>
                </div>
              </div>
            </div>

            {/* Live SVG feTurbulence Waveform Sculpture */}
            <div className="col-span-12 lg:col-span-5 rounded-2xl border border-[#111111]/15 bg-[#F5F3EE]/68 p-5">
              <div className="flex justify-between font-mono text-[10px] uppercase tracking-widest text-[#111111]/60 mb-3">
                <span>SVG TURBULENCE FIELD</span>
                <span>SCALE {cur.scale}PX</span>
              </div>
              <svg viewBox="0 0 360 180" className="w-full h-44 overflow-visible" aria-hidden="true">
                <defs>
                  <filter id="comp132-turbulence" x="-15%" y="-15%" width="130%" height="130%">
                    <feTurbulence
                      type="fractalNoise"
                      baseFrequency={cur.turb}
                      numOctaves={3}
                      seed={activeChapter + 3}
                      result="noise"
                    />
                    <feDisplacementMap
                      in="SourceGraphic"
                      in2="noise"
                      scale={cur.scale}
                      xChannelSelector="R"
                      yChannelSelector="G"
                    />
                  </filter>
                </defs>
                <g filter="url(#comp132-turbulence)">
                  {[0, 1, 2, 3, 4].map((row) => {
                    const y = 30 + row * 28;
                    const amp = activeChapter === 0 ? 18 : activeChapter === 1 ? 10 : activeChapter === 2 ? 26 : 14;
                    return (
                      <path
                        key={row}
                        d={`M 12 ${y} C 95 ${y - amp}, 175 ${y + amp}, 260 ${y - amp * 0.6} S 335 ${y + amp * 0.4}, 348 ${y}`}
                        fill="none"
                        stroke={row % 2 === 0 ? '#FF3B00' : '#111111'}
                        strokeWidth={row === 2 ? 3 : 1.75}
                        strokeOpacity={row === 2 ? 0.95 : 0.65}
                      />
                    );
                  })}
                </g>
              </svg>
            </div>
          </div>

          {/* Story progress bar */}
          <div className="mt-6 h-1.5 w-full bg-[#FF3B00]/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#FF3B00] rounded-full transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ width: `${((activeChapter + 1) / CHAPTERS.length) * 100}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap justify-between items-center text-[11px] font-mono tracking-widest text-[#111111]/60">
          <span>COMP-132 · INTERACTIVE STORYTELLING · CANVAS 2D + SVG TURBULENCE</span>
          <span>CHAPTER 0{activeChapter + 1}: {cur.title.toUpperCase()}</span>
        </div>
      </div>
    </section>
  );
}

export default COMP_132_InteractiveStorytelling;
