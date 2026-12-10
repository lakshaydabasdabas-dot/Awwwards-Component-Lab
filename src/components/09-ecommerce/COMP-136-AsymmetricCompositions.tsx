import * as React from 'react';

interface COMP136Props {
  className?: string;
  height?: string;
}

interface ShardSpec {
  id: string;
  name: string;
  material: string;
  ox: number;
  oy: number;
  rot: number;
  scale: number;
  color: string;
  stroke: string;
  depth: number;
  poly: [number, number][];
}

// <----INSERT YOUR GALLERY ITEMS----->
const SHARDS: ShardSpec[] = [
  {
    id: '01',
    name: 'Monolith Facet',
    material: 'Oxidised Copper',
    ox: 0.64,
    oy: 0.34,
    rot: 0.14,
    scale: 0.24,
    color: '#c85a32',
    stroke: '#141413',
    depth: 1.0,
    poly: [
      [0, -1],
      [0.88, -0.22],
      [0.48, 0.92],
      [-0.72, 0.42],
      [-0.44, -0.82],
    ],
  },
  {
    id: '02',
    name: 'Travertine Wedge',
    material: 'Honed Mineral Stone',
    ox: 0.83,
    oy: 0.24,
    rot: -0.18,
    scale: 0.17,
    color: '#dcd7cd',
    stroke: '#c85a32',
    depth: 0.7,
    poly: [
      [-0.85, -0.58],
      [0.92, -0.36],
      [0.64, 0.74],
      [-0.78, 0.46],
    ],
  },
  {
    id: '03',
    name: 'Apex Fragment',
    material: 'Cast Bronze Ink',
    ox: 0.80,
    oy: 0.65,
    rot: 0.22,
    scale: 0.21,
    color: '#1e1d1b',
    stroke: '#c85a32',
    depth: 1.15,
    poly: [
      [-0.62, 0.78],
      [0.95, -0.18],
      [-0.25, -0.92],
    ],
  },
  {
    id: '04',
    name: 'Kite Plate',
    material: 'Brushed Terracotta',
    ox: 0.50,
    oy: 0.68,
    rot: -0.12,
    scale: 0.18,
    color: '#d97854',
    stroke: '#141413',
    depth: 0.85,
    poly: [
      [0, -0.92],
      [0.84, 0.08],
      [0.12, 0.88],
      [-0.76, -0.04],
    ],
  },
  {
    id: '05',
    name: 'Datum Sliver',
    material: 'Raw Limestone',
    ox: 0.25,
    oy: 0.72,
    rot: 0.16,
    scale: 0.15,
    color: '#e0dbd2',
    stroke: '#141413',
    depth: 0.6,
    poly: [
      [-0.72, -0.48],
      [0.9, -0.68],
      [0.58, 0.86],
      [-0.58, 0.68],
    ],
  },
  {
    id: '06',
    name: 'Offset Cantilever',
    material: 'Patina Copper',
    ox: 0.42,
    oy: 0.24,
    rot: -0.1,
    scale: 0.13,
    color: '#b44c27',
    stroke: '#eae8e3',
    depth: 0.9,
    poly: [
      [-0.54, -0.82],
      [0.82, -0.38],
      [0.9, 0.48],
      [0.08, 0.9],
      [-0.78, 0.18],
    ],
  },
];

/**
 * COMP-136 — Asymmetric Compositions
 * World: Mineral Stone (#EAE8E3 / #C85A32)
 * Technique: Single full-stage Canvas 2D asymmetric shard composition with
 * polygon facet masks, architectural datum lines, magnetic pointer tracking,
 * and interactive shard inspection.
 * Mounts at frame 0. Zero required props. Mobile 390px safe.
 */
// <----INSERT YOUR FORM INPUTS----->
export function COMP_136_AsymmetricCompositions({
  className = '',
  height = '90vh',
}: COMP136Props = {}): React.JSX.Element {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const pointer = React.useRef({ x: 0, y: 0 });
  const targetPointer = React.useRef({ x: 0, y: 0 });
  const [selectedShard, setSelectedShard] = React.useState<number>(0);
  const selectedRef = React.useRef<number>(0);
  const [driftPaused, setDriftPaused] = React.useState<boolean>(false);
  const pausedRef = React.useRef<boolean>(false);

  const [reducedMotion, setReducedMotion] = React.useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  React.useEffect(() => {
    selectedRef.current = selectedShard;
  }, [selectedShard]);

  React.useEffect(() => {
    pausedRef.current = driftPaused;
  }, [driftPaused]);

  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  React.useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    let rafId = 0;
    let width = 0;
    let heightPx = 0;

    const resize = () => {
      if (disposed || !container || !canvas) return;
      const rect = container.getBoundingClientRect();
      width = Math.max(1, rect.width);
      heightPx = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(heightPx * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${heightPx}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(container);
    window.addEventListener('resize', resize);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      targetPointer.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      targetPointer.current.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    };
    const onPointerLeave = () => {
      targetPointer.current.x = 0;
      targetPointer.current.y = 0;
    };
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);

    const start = performance.now();
    let elapsed = 0;

    const tick = () => {
      if (disposed) return;
      if (!pausedRef.current && !reducedMotion) {
        elapsed = (performance.now() - start) * 0.001;
      }

      pointer.current.x += (targetPointer.current.x - pointer.current.x) * 0.18;
      pointer.current.y += (targetPointer.current.y - pointer.current.y) * 0.18;

      ctx.clearRect(0, 0, width, heightPx);

      // Subtle architectural mineral grid
      ctx.strokeStyle = 'rgba(20, 20, 19, 0.06)';
      ctx.lineWidth = 1;
      const step = 64;
      for (let x = step; x < width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, heightPx);
        ctx.stroke();
      }
      for (let y = step; y < heightPx; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Compute shard screen centers for datum linkage
      const isNarrow = width < 640;
      const centers = SHARDS.map((s, i) => {
        const baseOx = isNarrow ? 0.25 + (i % 2) * 0.5 : s.ox;
        const baseOy = isNarrow ? 0.52 + Math.floor(i / 2) * 0.15 : s.oy;
        const driftX = reducedMotion ? 0 : Math.sin(elapsed * 0.7 + i * 1.4) * 10;
        const driftY = reducedMotion ? 0 : Math.cos(elapsed * 0.6 + i * 1.1) * 8;
        const px = pointer.current.x * 26 * s.depth;
        const py = pointer.current.y * 20 * s.depth;
        return {
          x: width * baseOx + driftX + px,
          y: heightPx * baseOy + driftY + py,
          r: Math.min(width, heightPx) * (isNarrow ? s.scale * 0.72 : s.scale),
        };
      });

      // Connecting architectural datum lines between shards
      ctx.strokeStyle = 'rgba(200, 90, 50, 0.26)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      centers.forEach((c, idx) => {
        if (idx === 0) ctx.moveTo(c.x, c.y);
        else ctx.lineTo(c.x, c.y);
      });
      ctx.stroke();
      ctx.setLineDash([]);

      const activeIdx = selectedRef.current;

      SHARDS.forEach((s, i) => {
        const c = centers[i];
        const isActive = i === activeIdx;
        const scaleMult = isActive ? 1.09 : 1.0;
        const angle =
          s.rot +
          (reducedMotion ? 0 : Math.sin(elapsed * 0.45 + i * 1.2) * 0.14) +
          pointer.current.x * 0.18 * s.depth;

        const tracePoly = () => {
          ctx.beginPath();
          ctx.moveTo(s.poly[0][0] * c.r * scaleMult, s.poly[0][1] * c.r * scaleMult);
          for (let p = 1; p < s.poly.length; p++) {
            ctx.lineTo(s.poly[p][0] * c.r * scaleMult, s.poly[p][1] * c.r * scaleMult);
          }
          ctx.closePath();
        };

        // Offset architectural shadow shard
        ctx.save();
        ctx.translate(c.x + (isActive ? 14 : 8), c.y + (isActive ? 14 : 8));
        ctx.rotate(angle);
        tracePoly();
        ctx.fillStyle = isActive ? 'rgba(200, 90, 50, 0.22)' : 'rgba(20, 20, 19, 0.08)';
        ctx.fill();
        ctx.restore();

        // Main polygon shard
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(angle);
        tracePoly();
        ctx.fillStyle = s.color;
        ctx.fill();

        ctx.strokeStyle = isActive ? '#c85a32' : s.stroke;
        ctx.lineWidth = isActive ? 2.5 : 1.25;
        ctx.stroke();

        // Internal geometric facet line
        const mid = Math.floor(s.poly.length / 2);
        ctx.beginPath();
        ctx.moveTo(s.poly[0][0] * c.r * scaleMult, s.poly[0][1] * c.r * scaleMult);
        ctx.lineTo(s.poly[mid][0] * c.r * scaleMult, s.poly[mid][1] * c.r * scaleMult);
        ctx.strokeStyle =
          s.color === '#1e1d1b' ? 'rgba(234, 232, 227, 0.35)' : 'rgba(20, 20, 19, 0.28)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Index stamp inside shard
        ctx.fillStyle =
          s.color === '#1e1d1b' || s.color === '#c85a32' || s.color === '#b44c27'
            ? '#eae8e3'
            : '#141413';
        ctx.font = '700 11px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(s.id, 0, 0);

        ctx.restore();
      });

      if (!reducedMotion) {
        rafId = requestAnimationFrame(tick);
      }
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion]);

  const active = SHARDS[selectedShard] ?? SHARDS[0];

  return (
    <section
      ref={containerRef}
      data-preview-ready="true"
      aria-label="Asymmetric polygon shard composition"
      role="region"
      className={`relative w-full min-h-[680px] flex flex-col overflow-hidden bg-[#eae8e3] text-[#141413] ${className}`}
      style={{ height }}
    >
      {/* Full-stage Canvas 2D composition (z-0, directly visible, zero occlusion) */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block z-0" />

      {/* Editorial foreground overlay */}
      <div className="relative z-10 flex-1 flex flex-col justify-between p-6 sm:p-10 pointer-events-none">
        <div className="max-w-md bg-[#eae8e3]/88 backdrop-blur-sm border border-[#141413]/12 rounded-2xl p-5 sm:p-6 shadow-sm">
          <span className="block text-xs tracking-[0.22em] uppercase text-[#b84922] font-bold mb-2">
            Asymmetric compositions
          </span>
          <h1
            className="m-0 text-[clamp(2.4rem,2rem+2.5vw,4.5rem)] leading-[0.96] font-serif font-black tracking-tighter text-[#141413] mb-4"
            style={{ fontVariationSettings: `'wght' 900` }}
          >
            Shard<span style={{ color: '#c85a32' }}>.</span>System
          </h1>
          <p className="m-0 text-sm sm:text-base leading-relaxed text-[#141413]/80">
            Offset polygon shard masks suspended on architectural datum lines. Move your
            pointer to pull each mineral facet across depth planes.
          </p>
        </div>

        {/* Bottom interactive shard inspector & controls */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="pointer-events-auto flex flex-col gap-3 bg-[#eae8e3]/92 backdrop-blur-md border border-[#141413]/15 rounded-2xl p-4 shadow-lg max-w-md">
            <div className="flex items-center justify-between gap-4 border-b border-[#141413]/10 pb-2">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#b84922] font-bold block">
                  Facet {active.id} · {active.material}
                </span>
                <span className="text-sm font-serif font-bold text-[#141413]">
                  {active.name}
                </span>
              </div>
              <span className="text-[11px] font-mono text-[#141413]/70">
                {active.poly.length} vertices
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Select shard facet">
              {SHARDS.map((s, idx) => {
                const isSel = idx === selectedShard;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedShard(idx)}
                    aria-pressed={isSel}
                    className={`px-2.5 py-1 text-xs font-mono font-bold rounded-md border transition-colors cursor-pointer ${
                      isSel
                        ? 'bg-[#c85a32] text-[#eae8e3] border-[#c85a32]'
                        : 'bg-white/75 text-[#141413] border-[#141413]/20 hover:border-[#c85a32]'
                    }`}
                  >
                    {s.id}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setDriftPaused((p) => !p)}
                aria-pressed={driftPaused}
                className="ml-auto px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider rounded-md border border-[#141413]/25 bg-[#141413] text-[#eae8e3] hover:bg-[#c85a32] hover:border-[#c85a32] transition-colors cursor-pointer"
              >
                {driftPaused ? 'Resume' : 'Pause'}
              </button>
            </div>
          </div>

          <div className="pointer-events-auto self-start sm:self-end inline-flex items-center gap-2 px-3.5 py-1.5 rounded-sm bg-[#c85a32] text-[#eae8e3] text-xs font-bold tracking-wide shadow-lg shadow-[#c85a32]/30 transform rotate-[-3deg]">
            Copper shards
          </div>
        </div>
      </div>
    </section>
  );
}

export default COMP_136_AsymmetricCompositions;
