import React, { useEffect, useRef, useState, useCallback } from 'react';

/**
 * COMP-135 — GenerativeProductField
 * 09-ecommerce · Generative and procedural visuals
 *
 * A generative/procedural product field rendered on HTML5 canvas. Products
 * are procedurally placed "brand marks" that drift gently and pulse on hover.
 * Includes realtime procedural regeneration, loading/empty/error states,
 * keyboard support, responsive layout, and prefers-reduced-motion.
 *
 * Visual identity: deep indigo-obsidian surface, procedural geometry,
 * electric cyan & warm amber accents, procedural noise-driven layout, no image assets.
 */

interface ProcProduct {
  id: string;
  name: string;
  price: number;
  nx: number;
  ny: number;
  r: number;
  hue: number;
}

// <----INSERT YOUR CARD DESIGN----->
const PRODUCT_NAMES = [
  'Neutral Blazer', 'Ozone Sneaker', 'Glass Vessel', 'Silk Crop',
  'Carbon Loafer', 'Ink Tote', 'Oxide Ring', 'Flux Coat',
];

interface GenerativeProductFieldProps {
  className?: string;
}

function buildProducts(seed = 0): ProcProduct[] {
  const count = 12;
  const arr: ProcProduct[] = [];
  for (let i = 0; i < count; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const jx = Math.sin(i * 3.7 + seed * 1.9) * 0.045;
    const jy = Math.cos(i * 2.9 + seed * 2.3) * 0.055;
    arr.push({
      id: `p${i}`,
      name: PRODUCT_NAMES[(i + seed) % PRODUCT_NAMES.length],
      price: Math.round((120 + Math.sin(i * 4.1 + seed) * 65) * 100) / 100,
      nx: 0.14 + col * 0.24 + jx,
      ny: 0.22 + row * 0.28 + jy,
      r: 24 + (Math.sin(i * 2.3 + seed) + 1) * 7,
      hue: 192 + ((i * 23 + seed * 17) % 140),
    });
  }
  return arr;
}

// <----INSERT YOUR FORM INPUTS----->
export function GenerativeProductField({ className }: GenerativeProductFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<'loading' | 'empty' | 'error' | 'data'>('data');
  const [seed, setSeed] = useState(0);
  const [products, setProducts] = useState<ProcProduct[]>(() => buildProducts(0));
  const [hoverId, setHoverId] = useState<string | null>(null);
  const hoverIdRef = useRef<string | null>(null);
  hoverIdRef.current = hoverId;
  const productsRef = useRef<ProcProduct[]>(products);
  productsRef.current = products;

  const reduced =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frameRef = useRef<number>(0);

  // Animation loop — gentle drift + pulse
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || state !== 'data') return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let disposed = false;
    let time = 0;
    const loop = () => {
      if (disposed) return;
      time += 0.018;
      const rect = canvas.getBoundingClientRect();
      const w = rect.width || 640;
      const h = rect.height || 360;
      ctx.clearRect(0, 0, w, h);

      // Procedural background wave mesh
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 7; i++) {
        const offset = Math.sin(time * 0.5 + i * 0.8) * 28;
        const baseY = h * 0.16 + i * (h * 0.11);
        ctx.beginPath();
        ctx.moveTo(0, baseY + offset);
        ctx.quadraticCurveTo(w * 0.5, baseY - offset * 1.4, w, baseY + offset * 0.6);
        ctx.stroke();
      }

      const items = productsRef.current;
      // Subtle constellation connectors
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      for (let i = 0; i < items.length - 1; i++) {
        const a = items[i];
        const b = items[i + 1];
        ctx.beginPath();
        ctx.moveTo(a.nx * w, a.ny * h);
        ctx.lineTo(b.nx * w, b.ny * h);
        ctx.stroke();
      }

      items.forEach((p, idx) => {
        const driftX = reduced ? 0 : Math.sin(time + idx) * 6;
        const driftY = reduced ? 0 : Math.cos(time * 0.8 + idx) * 5;
        const cx = p.nx * w + driftX;
        const cy = p.ny * h + driftY;
        const pulse = reduced ? 1 : 1 + Math.sin(time * 2 + p.r) * 0.06;
        const hover = hoverIdRef.current === p.id;
        const rr = p.r * (hover ? 1.25 : pulse);

        // Outer halo
        ctx.fillStyle = `hsla(${p.hue}, 85%, 60%, ${hover ? 0.24 : 0.12})`;
        ctx.beginPath();
        ctx.arc(cx, cy, rr * 1.65, 0, Math.PI * 2);
        ctx.fill();

        // Main mark
        ctx.fillStyle = `hsla(${p.hue}, 82%, 58%, ${hover ? 0.96 : 0.84})`;
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = hover ? '#fde68a' : 'rgba(255,255,255,0.28)';
        ctx.lineWidth = hover ? 2 : 1;
        ctx.stroke();

        ctx.fillStyle = '#070a12';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 11px system-ui, -apple-system, sans-serif';
        ctx.fillText('$' + p.price.toFixed(0), cx, cy);
      });

      if (!reduced) frameRef.current = requestAnimationFrame(loop);
    };
    loop();

    window.addEventListener('resize', resize);
    return () => {
      disposed = true;
      cancelAnimationFrame(frameRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [state, reduced]);

  const reload = useCallback(() => {
    const nextSeed = seed + 1;
    setSeed(nextSeed);
    setProducts(buildProducts(nextSeed));
    setState('data');
  }, [seed]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reload(); }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (state !== 'data' || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const hit = products.find((p) => {
      const px = p.nx * rect.width;
      const py = p.ny * rect.height;
      return Math.hypot(mx - px, my - py) < p.r * 1.5;
    });
    setHoverId(hit ? hit.id : null);
  };

  const handleMouseLeave = () => setHoverId(null);

  return (
    <section
      role="region"
      aria-labelledby="gen-title"
      aria-describedby="gen-desc"
      className={`
        relative isolated overflow-hidden
        bg-[#070a12] border border-[#1e293b]/70 rounded-[2rem]
        px-6 md:px-10 py-8 md:py-10
        ${className ?? ''}
      `}
    >
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h2 id="gen-title" className="text-[clamp(1.5rem,4vw,2.75rem)] font-semibold text-[#f8fafc] tracking-tight leading-[0.95]">
            Procedural<span className="text-[#38bdf8]">Field</span>
          </h2>
          <p id="gen-desc" className="mt-3 text-[#94a3b8] text-sm md:text-base leading-relaxed tracking-[0.02em]">
            Generative canvas product field — marks drift and pulse procedurally.
            Hover to illuminate a SKU; regenerate to redraw.
          </p>
        </div>
        <button
          onClick={reload}
          onKeyDown={handleKeyDown}
          tabIndex={0}
          aria-label="Regenerate procedural field"
          className="flex items-center gap-2 rounded-full border border-[#38bdf8]/40 bg-[#38bdf8]/10 px-4 py-2 text-xs font-medium text-[#e0f2fe] hover:bg-[#38bdf8]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]"
        >
          <span className="text-[#38bdf8]">↻</span>
          Redraw
        </button>
      </div>

      <div
        className="w-full h-[320px] md:h-[360px] rounded-xl border border-white/10 bg-[#05070e] relative overflow-hidden"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />
        {/* Overlay hint */}
        <div className="absolute inset-0 flex items-end justify-between p-4 pointer-events-none">
          <span className="text-[11px] font-mono text-[#e2e8f0]/80 bg-[#070a12]/80 px-2.5 py-1 rounded border border-white/10">
            {hoverId ? `${products.find((p) => p.id === hoverId)?.name} · $${products.find((p) => p.id === hoverId)?.price.toFixed(2)}` : 'Hover a node to inspect SKU'}
          </span>
          <span className="text-[10px] uppercase tracking-widest text-[#94a3b8] backdrop-blur bg-[#070a12]/70 px-2 py-1 rounded">
            Canvas generative field
          </span>
        </div>
      </div>

      {/* Loading */}
      {state === 'loading' && (
        <div className="mt-6 flex flex-col items-center justify-center py-12" role="status" aria-live="polite">
          <div className="w-8 h-8 rounded-full border-2 border-[#38bdf8]/40 border-t-[#38bdf8] animate-[spin_1s_linear_infinite] mb-3" />
          <span className="text-xs tracking-widest uppercase text-[#94a3b8]">Generating procedural field…</span>
        </div>
      )}

      {/* Empty */}
      {state === 'empty' && (
        <div className="mt-6 flex flex-col items-center justify-center py-12 text-center" role="status" aria-live="polite">
          <div className="rounded-full border border-[#ffffff]/20 p-4 mb-6 text-[#ffffff]/30">○</div>
          <h3 className="text-lg font-medium text-[#f8fafc]">No products generated</h3>
          <p className="mt-2 text-[#94a3b8] text-sm">The procedural field returned empty.</p>
        </div>
      )}

      {/* Error */}
      {state === 'error' && (
        <div className="mt-6 flex flex-col items-center justify-center py-12 text-center" role="alert" aria-live="assertive">
          <div className="rounded-full border border-[#fb7185]/40 p-4 mb-6 text-[#fb7185]">!</div>
          <h3 className="text-lg font-medium text-[#f8fafc]">Procedural render failed</h3>
          <p className="mt-2 text-[#94a3b8] text-sm">Regenerate to redraw the field.</p>
          <button
            onClick={reload}
            onKeyDown={handleKeyDown}
            tabIndex={0}
            className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#fb7185]/40 px-4 py-2 text-xs font-medium text-[#fb7185] hover:bg-[#fb7185]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fb7185]"
          >
            Try again
          </button>
        </div>
      )}

      {/* Data hint + tooltip-like active label */}
      {state === 'data' && products.length > 0 && (
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
          {products.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-label={`${p.name}, $${p.price.toFixed(2)}`}
              onMouseEnter={() => setHoverId(p.id)}
              onClick={() => setHoverId(p.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setHoverId(p.id); }
                if (e.key === 'Escape') setHoverId(null);
              }}
              className={`flex flex-col items-center gap-1 px-3 py-3 rounded-xl border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]/60 ${
                hoverId === p.id
                  ? 'border-[#38bdf8]/60 bg-[#38bdf8]/10'
                  : 'border-white/10 bg-[#0d1322]/60 hover:border-white/25'
              }`}
            >
              <span className="text-[10px] uppercase tracking-[0.15em] text-[#94a3b8] leading-none">{p.name}</span>
              <span className={`text-xs font-mono font-semibold ${hoverId === p.id ? 'text-[#38bdf8]' : 'text-[#f8fafc]'} leading-none`}>
                ${p.price.toFixed(2)}
              </span>
            </button>
          ))}
        </div>
      )}

      <p className="mt-6 text-xs text-[#94a3b8] tracking-widest uppercase leading-none">
        Source: Procedural Commerce Engine &nbsp;·&nbsp; Canvas-rendered, no image assets
      </p>
    </section>
  );
}

GenerativeProductField.displayName = 'GenerativeProductField';
