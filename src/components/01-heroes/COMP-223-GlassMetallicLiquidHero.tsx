import { useState, useRef, useEffect, useCallback } from 'react';

interface Material {
  id: 'glass' | 'metal' | 'liquid';
  name: string;
  description: string;
  accent: string;
  cardClass: string;
  sheenStyle: string;
}

// <----INSERT YOUR FORM INPUTS----->
const MATERIALS: Material[] = [
  {
    id: 'glass',
    name: 'Frosted glass',
    description: 'Translucent, refraction-based surface treatment with soft rim diffusion.',
    accent: '#67e8f9',
    cardClass:
      'bg-white/10 backdrop-blur-2xl border border-cyan-200/30 rounded-3xl shadow-[0_0_55px_rgba(103,232,249,0.16)]',
    sheenStyle:
      'linear-gradient(135deg, rgba(103,232,249,0.22) 0%, rgba(255,255,255,0.06) 45%, rgba(255,255,255,0.02) 100%)',
  },
  {
    id: 'metal',
    name: 'Brushed metal',
    description: 'Anisotropic metallic surface with crisp directional specular highlights.',
    accent: '#e2e8f0',
    cardClass:
      'bg-gradient-to-br from-[#475569]/80 via-[#1e293b]/90 to-[#0f172a]/95 border border-slate-300/35 rounded-3xl shadow-[0_0_55px_rgba(226,232,240,0.12)]',
    sheenStyle:
      'linear-gradient(120deg, rgba(255,255,255,0.28) 0%, rgba(148,163,184,0.08) 38%, rgba(255,255,255,0.18) 65%, rgba(15,23,42,0.4) 100%)',
  },
  {
    id: 'liquid',
    name: 'Mercury liquid',
    description: 'Fluid, high-chrome liquid treatment with iridescent surface tension.',
    accent: '#fcd34d',
    cardClass:
      'bg-gradient-to-tr from-[#0f172a] via-[#1e293b] to-[#334155]/90 border border-amber-300/40 rounded-full shadow-[0_0_65px_rgba(252,211,77,0.16)]',
    sheenStyle:
      'radial-gradient(circle at 32% 28%, rgba(252,211,77,0.34) 0%, rgba(56,189,248,0.16) 42%, rgba(15,23,42,0.85) 85%)',
  },
];

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const h = () => setReduced(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return reduced;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export default function COMP020GlassMetallicLiquidHero({ className = '' }: { className?: string }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [pulseCount, setPulseCount] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();

  const material = MATERIALS[activeIndex];
  const materialRef = useRef(material);
  materialRef.current = material;

  const pointerRef = useRef({ x: 0.5, y: 0.5 });

  const prev = useCallback(() => setActiveIndex((i) => (i - 1 + MATERIALS.length) % MATERIALS.length), []);
  const next = useCallback(() => setActiveIndex((i) => (i + 1) % MATERIALS.length), []);

  // Ambient flowing specular ribbons on Canvas2D (single lifecycle, z-0, non-occluded)
  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let raf = 0;
    let t = 0;

    const resize = () => {
      if (disposed || !section || !canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = section.clientWidth || 800;
      const h = section.clientHeight || 700;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(section);

    const draw = () => {
      if (disposed) return;
      const w = section.clientWidth || 800;
      const h = section.clientHeight || 700;
      if (!reducedMotion) t += 0.016;

      ctx.clearRect(0, 0, w, h);

      const cur = materialRef.current;
      const px = pointerRef.current.x * w;
      const py = pointerRef.current.y * h;

      // Subtle atmospheric aura centered on pointer
      const aura = ctx.createRadialGradient(px, py, 20, px, py, Math.max(w, h) * 0.55);
      if (cur.id === 'glass') {
        aura.addColorStop(0, 'rgba(103, 232, 249, 0.16)');
        aura.addColorStop(1, 'rgba(8, 10, 15, 0)');
      } else if (cur.id === 'metal') {
        aura.addColorStop(0, 'rgba(226, 232, 240, 0.14)');
        aura.addColorStop(1, 'rgba(8, 10, 15, 0)');
      } else {
        aura.addColorStop(0, 'rgba(252, 211, 77, 0.16)');
        aura.addColorStop(1, 'rgba(8, 10, 15, 0)');
      }
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      // Flowing specular caustic waves across stage
      const waves = 6;
      for (let i = 0; i < waves; i++) {
        ctx.beginPath();
        const baseY = h * (0.2 + i * 0.12);
        for (let x = 0; x <= w; x += 24) {
          const wave =
            Math.sin(x * 0.005 + t * (0.8 + i * 0.12) + i) * 34 +
            Math.cos(x * 0.009 - t * 0.6 + i * 1.4) * 18;
          const y = baseY + wave;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle =
          cur.id === 'glass'
            ? `rgba(103, 232, 249, ${0.08 + i * 0.025})`
            : cur.id === 'metal'
            ? `rgba(226, 232, 240, ${0.07 + i * 0.022})`
            : `rgba(252, 211, 77, ${0.08 + i * 0.025})`;
        ctx.lineWidth = i % 2 === 0 ? 1.5 : 1;
        ctx.stroke();
      }

      if (!reducedMotion) {
        raf = requestAnimationFrame(draw);
      }
    };
    draw();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      ro?.disconnect();
    };
  }, [reducedMotion]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        prev();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        next();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setPulseCount((c) => c + 1);
      }
    },
    [prev, next]
  );

  return (
    <section
      ref={sectionRef}
      tabIndex={0}
      role="region"
      aria-label="Material treatments showcase"
      onKeyDown={handleKeyDown}
      onPointerMove={(e) => {
        const rect = sectionRef.current?.getBoundingClientRect();
        if (!rect || !rect.width || !rect.height) return;
        pointerRef.current = {
          x: (e.clientX - rect.left) / rect.width,
          y: (e.clientY - rect.top) / rect.height,
        };
      }}
      className={`relative min-h-[700px] w-full flex flex-col items-center justify-center overflow-hidden bg-[#080a0f] text-[#f8fafc] py-14 px-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#67e8f9] ${className}`}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full block pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col items-center gap-6 max-w-2xl text-center">
        <p className="text-xs font-mono tracking-[0.42em] uppercase text-[#94a3b8] font-medium">
          Material treatments &mdash; glass, metallic, liquid
        </p>
        <h1
          className="text-5xl md:text-7xl font-black tracking-tighter leading-none transition-colors duration-300"
          style={{ color: material.id === 'metal' ? '#e2e8f0' : '#f8fafc' }}
        >
          {material.name}
        </h1>
        <p className="text-sm md:text-base text-[#cbd5e1] max-w-xl leading-relaxed">
          {material.description}
        </p>

        {/* Material pill tabs */}
        <div className="flex flex-wrap items-center justify-center gap-2" role="tablist" aria-label="Material surface presets">
          {MATERIALS.map((m, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveIndex(idx)}
                className={`px-4 py-1.5 rounded-full text-xs font-mono uppercase tracking-wider border transition-all ${
                  active
                    ? 'bg-white text-[#080a0f] border-white font-bold'
                    : 'bg-white/5 text-[#cbd5e1] border-white/15 hover:border-white/40 hover:text-white'
                }`}
              >
                {m.id}
              </button>
            );
          })}
        </div>

        {/* Material surface showcase card */}
        <button
          type="button"
          onClick={() => setPulseCount((c) => c + 1)}
          aria-label={`Inspect ${material.name} surface`}
          className={`relative w-64 h-64 sm:w-80 sm:h-80 ${material.cardClass} transition-all ${
            reducedMotion ? 'duration-75' : 'duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]'
          } group overflow-hidden focus:outline-none focus:ring-2 focus:ring-white/60`}
        >
          <div
            className="absolute inset-0 rounded-[inherit] opacity-85 group-hover:opacity-100 transition-opacity duration-300"
            style={{ background: material.sheenStyle }}
            aria-hidden="true"
          />
          <div className="absolute inset-3 rounded-[inherit] border border-white/15 pointer-events-none" aria-hidden="true" />
          <div className="relative h-full flex flex-col items-center justify-center p-6 text-center">
            <span
              className="text-[11px] font-mono font-bold tracking-[0.45em] uppercase mb-2"
              style={{ color: material.accent }}
            >
              Surface {activeIndex + 1} of {MATERIALS.length}
            </span>
            <span className="text-lg font-bold text-[#f8fafc]">{material.name}</span>
            <span className="mt-2 text-[11px] font-mono text-[#cbd5e1]/80">
              {pulseCount > 0 ? `Specularity locked · #${pulseCount}` : 'Click or press Enter to pulse'}
            </span>
          </div>
        </button>

        {/* Prev / Next controls */}
        <div className="mt-2 flex items-center gap-3">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous material"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-white/20 bg-[#111521]/80 text-[#cbd5e1] hover:bg-white/15 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-[#67e8f9]"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next material"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-white/20 bg-[#111521]/80 text-[#cbd5e1] hover:bg-white/15 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-[#67e8f9]"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
        <p className="text-[11px] font-mono tracking-[0.3em] uppercase text-[#94a3b8]">
          Arrow keys to switch &middot; Enter/Space to inspect
        </p>
      </div>
    </section>
  );
}
