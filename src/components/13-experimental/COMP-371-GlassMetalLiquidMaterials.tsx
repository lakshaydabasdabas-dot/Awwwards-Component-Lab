import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

interface MaterialCard {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  ior: string;
  roughness: string;
  accentHex: string;
  surfaceClass: string;
  glowStyle: string;
}

// <----INSERT YOUR FORM INPUTS----->
const MATERIALS: MaterialCard[] = [
  {
    id: 'glass',
    code: 'MAT-01',
    title: 'Frosted Glass',
    subtitle: 'Refractive translucency & edge dispersion',
    ior: '1.52',
    roughness: '0.18',
    accentHex: '#38bdf8',
    surfaceClass: 'bg-sky-200/[0.08] backdrop-blur-xl border border-sky-200/25',
    glowStyle: '0 24px 60px rgba(56, 189, 248, 0.16)',
  },
  {
    id: 'metal',
    code: 'MAT-02',
    title: 'Brushed Metal',
    subtitle: 'Anisotropic hairline specular shear',
    ior: '2.40',
    roughness: '0.28',
    accentHex: '#f59e0b',
    surfaceClass: 'bg-gradient-to-br from-slate-200/15 via-slate-400/10 to-slate-800/40 border border-amber-200/30',
    glowStyle: '0 24px 60px rgba(245, 158, 11, 0.16)',
  },
  {
    id: 'liquid',
    code: 'MAT-03',
    title: 'Liquid Mercury',
    subtitle: 'High-tension mirror surface wave',
    ior: '1.85',
    roughness: '0.04',
    accentHex: '#a78bfa',
    surfaceClass: 'bg-gradient-to-tr from-[#0f172a] via-[#1e293b] to-[#312e81] border border-violet-300/35',
    glowStyle: '0 24px 60px rgba(167, 139, 250, 0.22)',
  },
];

interface Comp200Props {
  className?: string;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function Comp200GlassMetalLiquidMaterials({ className }: Comp200Props) {
  const [activeId, setActiveId] = useState('glass');
  const [variant, setVariant] = useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: 0.5, y: 0.5 });
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(containerRef, isScrollMode);
  const scrollRef = useRef(0);
  const isScrollRef = useRef(isScrollMode);
  scrollRef.current = scrollProgress;
  isScrollRef.current = isScrollMode;

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(MATERIALS.length - 1, Math.round(scrollProgress * (MATERIALS.length - 1)));
    setActiveId(MATERIALS[idx].id);
  }, [isScrollMode, scrollProgress]);

  const reducedMotionRef = useRef(
    typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  const activeIdx = Math.max(0, MATERIALS.findIndex((m) => m.id === activeId));
  const activeMaterial = useMemo(() => MATERIALS[activeIdx] || MATERIALS[0], [activeIdx]);

  useEffect(() => {
    if (variant === 'loading') {
      const t = setTimeout(() => setVariant('idle'), 900);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [variant]);

  // Canvas 2D caustic / specular light backdrop (z-0, ref-driven cursor)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 1;
    let h = 1;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, canvas.clientWidth);
      h = Math.max(1, canvas.clientHeight);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const nodes = Array.from({ length: 42 }, (_, i) => ({
      x: (i % 7) / 6,
      y: Math.floor(i / 7) / 5,
      phase: i * 0.65,
      r: 1.5 + (i % 3) * 0.8,
    }));

    let disposed = false;
    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      if (disposed) return;
      const t = reducedMotionRef.current ? 0 : (now - start) * 0.001;
      ctx.clearRect(0, 0, w, h);

      // Cursor / Scroll specular halo
      const sp = scrollRef.current;
      const mx = (isScrollRef.current ? 0.18 + sp * 0.64 : mouseRef.current.x) * w;
      const my = (isScrollRef.current ? 0.5 + Math.sin(sp * Math.PI * 2) * 0.18 : mouseRef.current.y) * h;
      const halo = ctx.createRadialGradient(mx, my, 0, mx, my, 360);
      halo.addColorStop(0, isScrollRef.current && sp > 0.6 ? 'rgba(167, 139, 250, 0.18)' : isScrollRef.current && sp > 0.28 ? 'rgba(245, 158, 11, 0.16)' : 'rgba(56, 189, 248, 0.16)');
      halo.addColorStop(0.5, 'rgba(167, 139, 250, 0.06)');
      halo.addColorStop(1, 'rgba(7, 11, 18, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      // Subtle caustic wave arcs
      ctx.lineWidth = 1;
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        const yBase = h * (0.25 + k * 0.18);
        for (let x = 0; x <= w; x += 24) {
          const y = yBase + Math.sin(x * 0.006 + t * 0.9 + k * 1.3 + sp * 5.0 * Number(isScrollRef.current)) * 26;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = k % 2 === 0 ? 'rgba(56, 189, 248, 0.10)' : 'rgba(245, 158, 11, 0.08)';
        ctx.stroke();
      }

      // Specular dust lattice
      for (const n of nodes) {
        const px = n.x * w + Math.sin(t + n.phase) * 14;
        const py = n.y * h + Math.cos(t * 0.8 + n.phase) * 10;
        const alpha = 0.2 + 0.25 * Math.sin(t * 1.4 + n.phase);
        ctx.fillStyle = `rgba(226, 232, 240, ${alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedMotionRef.current) {
        raf = requestAnimationFrame(draw);
      }
    };
    raf = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => {
      reducedMotionRef.current = mq.matches;
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const handleKey = useCallback(
    (e: KeyboardEvent | React.KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        const idx = MATERIALS.findIndex((m) => m.id === activeId);
        setActiveId(MATERIALS[(idx + 1) % MATERIALS.length].id);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        const idx = MATERIALS.findIndex((m) => m.id === activeId);
        setActiveId(MATERIALS[(idx - 1 + MATERIALS.length) % MATERIALS.length].id);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        setVariant('loading');
      } else if (e.key === 'Escape') {
        setVariant('idle');
      }
    },
    [activeId]
  );

  useEffect(() => {
    const onWinKey = (e: KeyboardEvent) => handleKey(e);
    window.addEventListener('keydown', onWinKey);
    return () => window.removeEventListener('keydown', onWinKey);
  }, [handleKey]);

  const focusPos = isScrollMode ? scrollProgress * (MATERIALS.length - 1) : activeIdx;

  return (
    <section
      ref={containerRef}
      onPointerMove={
        isScrollMode
          ? undefined
          : (e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              mouseRef.current = {
                x: (e.clientX - rect.left) / (rect.width || 1),
                y: (e.clientY - rect.top) / (rect.height || 1),
              };
            }
      }
      className={`
        relative w-full bg-[#070b12] text-[#f1f5f9] ${isScrollMode ? 'min-h-[250vh]' : 'min-h-[720px] overflow-hidden'} ${className || ''}
      `}
      aria-label="Glass, metallic and liquid material treatments"
      tabIndex={0}
    >
      <div className={`relative w-full flex flex-col items-center justify-between p-6 md:p-10 gap-6 ${isScrollMode ? 'sticky top-0 h-screen overflow-hidden' : 'min-h-[720px]'}`}>
      {/* Caustic / specular Canvas 2D backdrop */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0 pointer-events-none"
        aria-hidden="true"
      />

      {/* Empty state */}
      {variant === 'empty' && (
        <div className="relative z-10 flex flex-col items-center justify-center text-center my-auto">
          <div className="w-20 h-20 rounded-full border border-dashed border-white/15 flex items-center justify-center text-[#94a3b8] mb-6">
            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-[#f1f5f9] mb-2">No materials available</h3>
          <p className="text-[#94a3b8] max-w-sm">The material library is currently empty.</p>
        </div>
      )}

      {/* Error state */}
      {variant === 'error' && (
        <div className="relative z-10 flex flex-col items-center justify-center text-center my-auto">
          <div className="w-20 h-20 rounded-full bg-[#ef4444]/15 border border-[#ef4444]/40 flex items-center justify-center text-[#ef4444] mb-6">
            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-[#f1f5f9] mb-2">Material load failed</h3>
          <p className="text-[#94a3b8] max-w-sm">Unable to render surface treatments. Please try again.</p>
          <button
            type="button"
            onClick={() => setVariant('loading')}
            className="mt-6 px-6 py-2 rounded-full border border-[#38bdf8]/40 bg-[#38bdf8]/10 text-[#f1f5f9] hover:bg-[#38bdf8] hover:text-[#070b12] transition-colors focus:outline-none focus:ring-2 focus:ring-[#38bdf8]"
          >
            Reload materials
          </button>
        </div>
      )}

      {/* Main material showcase */}
      {variant !== 'empty' && variant !== 'error' && (
        <>
          {/* Clean non-overlapping header */}
          <div className="relative z-10 flex flex-col items-center text-center gap-2 pt-2">
            <div className="flex items-center gap-2 text-[11px] font-mono tracking-[0.25em] uppercase text-[#94a3b8]">
              <span
                className="w-2 h-2 rounded-full animate-pulse"
                style={{ backgroundColor: activeMaterial.accentHex }}
              />
              <span>Material Treatments Laboratory</span>
            </div>
            <h2 className="text-3xl md:text-5xl font-black tracking-tight text-[#f1f5f9]">
              Surface &amp; Light
            </h2>
            <p className="text-xs font-mono text-[#94a3b8]">
              {isScrollMode ? `SCROLL ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ` : ''}ACTIVE SPECIMEN: <span style={{ color: activeMaterial.accentHex }}>{activeMaterial.title.toUpperCase()}</span> · IOR {activeMaterial.ior} · ROUGHNESS {activeMaterial.roughness}
            </p>
          </div>

          {/* Dedicated height stage so cards never collide with header or footer */}
          <div
            role="tablist"
            aria-label="Material treatment cards"
            className={`relative z-10 w-full max-w-5xl h-[400px] md:h-[420px] flex items-center justify-center transition-opacity duration-500 ${
              variant === 'loading' ? 'opacity-45 pointer-events-none' : 'opacity-100'
            }`}
            style={{ perspective: '1100px' }}
          >
            {MATERIALS.map((mat, i) => {
              const isActive = mat.id === activeId;
              const rel = i - focusPos;
              const x = rel * 245;
              const scale = Math.max(0.78, 1 - Math.abs(rel) * 0.16);
              const rotateY = rel * -16;
              const zIndex = Math.round(20 - Math.abs(rel) * 8);
              const opacity = Math.max(0.55, 1 - Math.abs(rel) * 0.25);

              return (
                <div
                  key={mat.id}
                  className="absolute top-1/2 left-1/2"
                  style={{
                    transform: `translate(-50%, -50%) translateX(${x}px) rotateY(${rotateY}deg) scale(${scale})`,
                    opacity,
                    zIndex,
                    transition: reducedMotionRef.current
                      ? 'none'
                      : 'transform 0.65s cubic-bezier(0.22,1,0.36,1), opacity 0.45s',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setActiveId(mat.id)}
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`${mat.title} — ${mat.subtitle}`}
                    className={`group relative text-left w-[270px] h-[360px] md:w-[300px] md:h-[385px] rounded-3xl ${mat.surfaceClass} overflow-hidden transition-all duration-500 focus:outline-none focus:ring-2 focus:ring-[#38bdf8]`}
                    style={{
                      boxShadow: isActive ? mat.glowStyle : '0 14px 35px rgba(0,0,0,0.45)',
                    }}
                  >
                    {/* Top specular rim */}
                    <div
                      className="absolute top-0 left-0 w-full h-[2px]"
                      style={{
                        background: `linear-gradient(90deg, transparent, ${mat.accentHex}, transparent)`,
                      }}
                    />

                    {/* Material SVG optical specimen */}
                    <div className="p-6 flex flex-col justify-between h-full">
                      <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-[#cbd5e1]">
                        <span>{mat.code}</span>
                        <span style={{ color: mat.accentHex }}>IOR {mat.ior}</span>
                      </div>

                      <div className="my-auto flex items-center justify-center">
                        <svg viewBox="0 0 160 120" className="w-40 h-28" aria-hidden="true">
                          <defs>
                            <radialGradient id={`mat-grad-${mat.id}`} cx="35%" cy="30%" r="70%">
                              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
                              <stop offset="45%" stopColor={mat.accentHex} stopOpacity="0.65" />
                              <stop offset="100%" stopColor="#0f172a" stopOpacity="0.9" />
                            </radialGradient>
                          </defs>
                          {mat.id === 'glass' && (
                            <>
                              <rect x="24" y="14" width="112" height="92" rx="18" fill={`url(#mat-grad-${mat.id})`} fillOpacity="0.35" stroke="#e0f2fe" strokeOpacity="0.6" strokeWidth="1.5" />
                              <path d="M40 32 L118 88" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.5" />
                              <circle cx="80" cy="60" r="24" fill="none" stroke="#38bdf8" strokeOpacity="0.7" strokeWidth="1.5" />
                            </>
                          )}
                          {mat.id === 'metal' && (
                            <>
                              <polygon points="80,12 134,42 134,82 80,110 26,82 26,42" fill={`url(#mat-grad-${mat.id})`} stroke="#fde68a" strokeOpacity="0.55" strokeWidth="1.5" />
                              {[35, 50, 65, 80].map((y) => (
                                <line key={y} x1="38" y1={y} x2="122" y2={y} stroke="#ffffff" strokeOpacity="0.22" strokeWidth="1" />
                              ))}
                            </>
                          )}
                          {mat.id === 'liquid' && (
                            <>
                              <path
                                d="M80,14 C112,14 136,36 130,66 C124,96 96,108 66,102 C36,96 24,70 32,42 C40,18 56,14 80,14 Z"
                                fill={`url(#mat-grad-${mat.id})`}
                                stroke="#ddd6fe"
                                strokeOpacity="0.6"
                                strokeWidth="1.5"
                              />
                              <ellipse cx="64" cy="40" rx="16" ry="8" fill="#ffffff" fillOpacity="0.45" transform="rotate(-22 64 40)" />
                            </>
                          )}
                        </svg>
                      </div>

                      <div>
                        <div
                          className="h-[2px] rounded mb-3 transition-all duration-500"
                          style={{
                            width: isActive ? '100%' : '35%',
                            backgroundColor: mat.accentHex,
                          }}
                        />
                        <h3 className="text-xl md:text-2xl font-black text-[#f1f5f9] tracking-tight">
                          {mat.title}
                        </h3>
                        <p className="mt-1 text-[#cbd5e1] text-xs font-medium leading-snug">
                          {mat.subtitle}
                        </p>
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Navigation hints */}
          <div className="relative z-10 flex flex-wrap justify-center gap-6 text-[11px] font-mono text-[#94a3b8] tracking-widest uppercase pt-2 border-t border-white/10 w-full max-w-4xl">
            <span>{isScrollMode ? 'Scroll to sweep material specimens' : '← → Browse materials'}</span>
            <span>Enter · Refresh shader</span>
            <span>Esc · Reset</span>
          </div>
        </>
      )}
      </div>
    </section>
  );
}

Comp200GlassMetalLiquidMaterials.displayName = 'Comp200GlassMetalLiquidMaterials';
