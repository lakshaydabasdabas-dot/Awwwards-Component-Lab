import React, { useCallback, useEffect, useRef, useState } from 'react';

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const MODULES = [
  { title: 'Neural Layer 1', accent: '#00ffa3', summary: 'Phosphor-driven cybernetic scroll interface with volumetric wave displacement and sweep-line HUD telemetry.' },
  { title: 'Synaptic Bus 2', accent: '#00d4ff', summary: 'Harmonic frequency modulation couples scroll velocity directly to horizontal raster amplitude.' },
  { title: 'Signal Matrix 3', accent: '#b8ffe1', summary: 'Pointer proximity warps the 24x9 cybernetic grid along damped orthogonal field lines.' },
  { title: 'Vector Spine 4', accent: '#00ff8f', summary: 'Narrative checkpoints synchronize typography pacing with persistent scanline telemetry.' },
  { title: 'Core Bridge 5', accent: '#00c4cc', summary: 'Terminal calibration layer locks scroll momentum and closes the cybernetic narrative loop.' },
];

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP_089_CyberneticScroll({
  className = '',
}: { className?: string } = {}): React.ReactElement {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const scrollRef = useRef({ y: 0, target: 0 });
  const pointerRef = useRef({ x: -1000, y: -1000, active: false });
  const reducedRef = useRef(false);

  const [activeModule, setActiveModule] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mql.matches);
    reducedRef.current = mql.matches;
    const onChange = () => {
      setReducedMotion(mql.matches);
      reducedRef.current = mql.matches;
    };
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const jumpToModule = useCallback((idx: number) => {
    const el = containerRef.current;
    setActiveModule(idx);
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    const targetTop = (idx / Math.max(1, MODULES.length - 1)) * maxScroll;
    el.scrollTo({ top: targetTop, behavior: reducedRef.current ? 'auto' : 'smooth' });
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    const canvas = canvasRef.current;
    if (!canvas || !el) return undefined;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const gfx = canvas.getContext('2d');
    if (!gfx) return undefined;

    let disposed = false;
    let width = 1;
    let height = 1;
    let scrollHeight = 1;

    const ROWS = 9;
    const COLS = 24;
    const field: Array<{ x: number; y: number; baseY: number; phase: number }> = [];
    let spacingX = 1;

    const initField = () => {
      field.length = 0;
      spacingX = width / Math.max(1, COLS - 1);
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          field.push({
            x: c * spacingX,
            y: 0,
            baseY: (r / Math.max(1, ROWS - 1)) * height,
            phase: c * 0.5 + r * 0.7,
          });
        }
      }
    };

    const resize = () => {
      if (disposed) return;
      const rect = el.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      scrollHeight = Math.max(1, el.scrollHeight - height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      gfx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initField();
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      pointerRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        active: true,
      };
    };

    const onPointerLeave = () => {
      pointerRef.current.active = false;
    };

    const onScroll = () => {
      scrollRef.current.target = el.scrollTop;
      const maxS = Math.max(1, el.scrollHeight - el.clientHeight);
      const ratio = Math.min(1, Math.max(0, el.scrollTop / maxS));
      setActiveModule(Math.min(MODULES.length - 1, Math.round(ratio * (MODULES.length - 1))));
    };

    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerleave', onPointerLeave);
    el.addEventListener('scroll', onScroll, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(el);
    window.addEventListener('resize', resize);
    resize();

    let t = 0;

    const draw = () => {
      const sy = scrollRef.current.y;
      const mx = pointerRef.current.x;
      const my = pointerRef.current.y;
      const pActive = pointerRef.current.active;
      const reduced = reducedRef.current;

      gfx.fillStyle = '#030a07';
      gfx.fillRect(0, 0, width, height);

      gfx.strokeStyle = 'rgba(0, 255, 163, 0.06)';
      gfx.lineWidth = 1;
      gfx.beginPath();
      for (let c = 0; c < COLS; c++) {
        const cx2 = c * spacingX;
        gfx.moveTo(cx2, 0);
        gfx.lineTo(cx2, height);
      }
      for (let r = 0; r < ROWS; r++) {
        const cy2 = (r / Math.max(1, ROWS - 1)) * height;
        gfx.moveTo(0, cy2);
        gfx.lineTo(width, cy2);
      }
      gfx.stroke();

      const scrollPhase = (sy / Math.max(1, scrollHeight)) * 4.0;
      for (const p of field) {
        let wave = reduced ? Math.sin(p.phase) * 0.35 : Math.sin(t * 2.2 + p.phase + scrollPhase);
        wave += reduced ? 0 : Math.cos(t * 1.4 + p.phase * 1.3) * 0.4;
        if (pActive) {
          const dist = Math.hypot(mx - p.x, my - p.baseY);
          if (dist < 180) {
            wave += ((180 - dist) / 180) * 1.1;
          }
        }
        p.y = p.baseY + wave * 34 + (reduced ? 0 : Math.sin(t + p.x * 0.01) * 10);
      }

      if (!reduced) {
        const sweepY = (t * 60) % height;
        gfx.fillStyle = 'rgba(0, 255, 163, 0.18)';
        gfx.fillRect(0, sweepY, width, 2);
        gfx.fillStyle = 'rgba(0, 255, 163, 0.05)';
        gfx.fillRect(0, (sweepY + 40) % height, width, 1);
      }

      gfx.beginPath();
      for (let r = 0; r < ROWS; r++) {
        const start = r * COLS;
        const p0 = field[start];
        if (!p0) continue;
        gfx.moveTo(p0.x, p0.y);
        for (let c = 1; c < COLS; c++) {
          const p = field[start + c];
          gfx.lineTo(p.x, p.y);
        }
      }
      gfx.strokeStyle = 'rgba(0, 255, 163, 0.45)';
      gfx.lineWidth = 2;
      gfx.lineJoin = 'round';
      gfx.stroke();

      const progress = Math.min(1, sy / Math.max(1, scrollHeight));
      gfx.fillStyle = 'rgba(0, 255, 163, 0.9)';
      gfx.fillRect(0, height - 5, width * progress, 5);
      gfx.fillStyle = 'rgba(0, 255, 163, 0.25)';
      gfx.fillRect(width * progress, height - 5, width * (1 - progress), 5);

      gfx.fillStyle = 'rgba(3, 10, 7, 0.84)';
      gfx.strokeStyle = 'rgba(0, 255, 163, 0.28)';
      gfx.lineWidth = 1;
      gfx.fillRect(12, 10, 224, 62);
      gfx.strokeRect(12, 10, 224, 62);

      gfx.fillStyle = '#b8ffe1';
      gfx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      gfx.fillText('CYBERNETIC INTERFACE 089', 22, 28);
      gfx.fillText(`SCROLL Y: ${Math.floor(sy)} / ${Math.floor(scrollHeight)}`, 22, 46);
      gfx.fillText(
        `POINTER: ${pActive ? `${Math.round(mx)},${Math.round(my)}` : '--,--'}`,
        22,
        64,
      );
    };

    const animate = () => {
      if (disposed) return;
      rafRef.current = requestAnimationFrame(animate);
      if (!reducedRef.current) {
        t += 0.02;
      }
      scrollRef.current.y += (scrollRef.current.target - scrollRef.current.y) * 0.16;
      draw();
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerleave', onPointerLeave);
      el.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <section
      ref={containerRef}
      className={`comp-089-scroll relative h-[720px] w-full overflow-y-auto overflow-x-hidden bg-[#030a07] text-[#b8ffe1] ${className}`}
      role="region"
      aria-label="Cybernetic scroll interface"
      data-preview-ready="true"
      tabIndex={-1}
      style={{ scrollbarWidth: 'none' }}
    >
      <style>{`
        .comp-089-scroll::-webkit-scrollbar { width: 0; display: none; }
      `}</style>

      {/* Sticky full-viewport backdrop canvas so wave & HUD remain pinned while scrolling */}
      <div className="sticky top-0 left-0 w-full h-[720px] -mb-[720px] z-0">
        <canvas ref={canvasRef} className="w-full h-full block" aria-hidden="true" />
      </div>

      {/* Foreground scrollable narrative spine */}
      <div className="relative z-10 pointer-events-none w-full px-6 py-16 md:px-16 md:py-20 min-h-[2100px]">
        <div className="mb-14 flex flex-col md:flex-row md:items-end justify-between gap-6 max-w-4xl mx-auto pt-8">
          <div className="max-w-xl">
            <span className="inline-block mb-4 px-3 py-1 rounded border border-[#00ffa3]/30 bg-[#030a07]/85 text-xs font-mono font-bold text-[#00ffa3] tracking-widest uppercase">
              Cybernetic Interface
            </span>
            <h1
              className="text-[clamp(2.6rem,6.8vw,5.25rem)] font-black tracking-tighter text-[#b8ffe1] italic leading-[1.0]"
              style={{ fontVariationSettings: `'wght' 950`, letterSpacing: '-0.03em' }}
            >
              SCROLL <span className="text-[#00ffa3]">DRIVE</span>
            </h1>
            <p className="mt-4 text-[#b8ffe1]/75 text-[clamp(0.95rem,1.4vw,1.1rem)] tracking-[0.16em] leading-relaxed">
              Canvas 2D wave field &bull; horizontal sweep scanline &bull; narrative checkpoints
            </p>
          </div>

          <nav
            className="pointer-events-auto flex flex-wrap gap-1.5"
            aria-label="Jump to module"
          >
            {MODULES.map((m, i) => (
              <button
                key={m.title}
                type="button"
                aria-pressed={i === activeModule}
                onClick={() => jumpToModule(i)}
                className={`px-2.5 py-1 rounded font-mono text-[0.68rem] uppercase tracking-wider border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00ffa3] ${
                  i === activeModule
                    ? 'bg-[#00ffa3] text-[#030a07] border-[#00ffa3] font-bold'
                    : 'bg-[#030a07]/80 text-[#b8ffe1]/80 border-[#00ffa3]/30 hover:border-[#00ffa3]'
                }`}
              >
                M{i + 1}
              </button>
            ))}
          </nav>
        </div>

        <div className="space-y-24">
          {MODULES.map((mod, i) => (
            <ScrollNode
              key={mod.title}
              index={i}
              mod={mod}
              active={i === activeModule}
              reducedMotion={reducedMotion}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export default COMP_089_CyberneticScroll;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
function ScrollNode({
  index,
  mod,
  active,
  reducedMotion,
}: {
  index: number;
  mod: (typeof MODULES)[number];
  active: boolean;
  reducedMotion: boolean;
}) {
  return (
    <article
      className="relative max-w-[680px] mx-auto"
      style={{ '--node-color': mod.accent } as React.CSSProperties}
    >
      <div
        className={`relative rounded-[1.75rem] border-2 bg-[#030a07]/75 backdrop-blur-xs p-8 md:p-12 shadow-[0_24px_50px_rgba(0,0,0,0.45)] transition-colors ${
          active ? 'border-[var(--node-color)]' : 'border-[var(--node-color)]/30'
        }`}
        style={{ transition: reducedMotion ? 'none' : 'border-color 0.25s ease' }}
      >
        <span className="inline-block mb-3 px-2.5 py-0.5 rounded text-[0.7rem] font-mono font-bold text-[var(--node-color)] tracking-widest uppercase bg-[var(--node-color)]/10">
          MODULE {index + 1}
        </span>
        <h3
          className="text-[clamp(1.7rem,3vw,2.35rem)] font-black text-[#e2fff2] italic leading-tight mb-3"
          style={{ fontVariationSettings: `'wght' 900` }}
        >
          {mod.title}
        </h3>
        <p className="text-[#b8ffe1]/75 text-[clamp(0.92rem,1.4vw,1.05rem)] tracking-[0.12em] leading-relaxed max-w-lg">
          {mod.summary}
        </p>
        <div className="mt-5 h-1 w-28 bg-[var(--node-color)]/45 rounded-full" />
      </div>
    </article>
  );
}
