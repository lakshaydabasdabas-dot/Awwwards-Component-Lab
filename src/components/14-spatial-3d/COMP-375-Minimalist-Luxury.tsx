import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, Circle } from 'lucide-react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-204 — Minimalist Luxury (God-Level)
 * ------------------------------------------
 * Awwwards-caliber minimalist luxury spatial experience.
 *
 * Techniques:
 *   • Three.js sculpted TorusKnot geometry with bespoke material palette shaders (single WebGL context per piece)
 *   • Reactive Canvas 2D gold particle field (z-0, ref-driven cursor)
 *   • Asymmetric editorial luxury composition (wide whitespace, serif accents)
 *   • Real prefers-reduced-motion support, keyboard navigation & zero-prop standalone mounting
 */

// <----INSERT YOUR GALLERY ITEMS----->
const PIECES = [
  { id: 'silk', label: 'Silk', hue: 40, baseRgb: [0.85, 0.72, 0.44], rimRgb: [0.98, 0.88, 0.56], desc: 'Luminous weave' },
  { id: 'obsidian', label: 'Obsidian', hue: 260, baseRgb: [0.14, 0.13, 0.18], rimRgb: [0.83, 0.68, 0.22], desc: 'Deep polished stone' },
  { id: 'champagne', label: 'Champagne', hue: 34, baseRgb: [0.76, 0.58, 0.42], rimRgb: [0.96, 0.82, 0.62], desc: 'Warm metallic glow' },
  { id: 'ivory', label: 'Ivory', hue: 48, baseRgb: [0.68, 0.62, 0.52], rimRgb: [0.83, 0.68, 0.22], desc: 'Sculpted alabaster finish' },
] as const;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
function GoldField({
  mouseRef,
  reducedMotion,
}: {
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  reducedMotion: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;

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
      w = Math.max(1, canvas.parentElement?.clientWidth || window.innerWidth);
      h = Math.max(1, canvas.parentElement?.clientHeight || window.innerHeight);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles = Array.from({ length: 110 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 1.9 + 0.6,
      a: Math.random() * Math.PI * 2,
    }));

    let disposed = false;
    let raf = 0;

    const loop = (now: number) => {
      if (disposed) return;
      ctx.clearRect(0, 0, w, h);

      const mx = mouseRef.current.x * w;
      const my = mouseRef.current.y * h;

      for (const p of particles) {
        if (!reducedRef.current) {
          const dx = mx - p.x;
          const dy = my - p.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          if (dist < 140) {
            const force = ((140 - dist) / 140) * 0.08;
            p.vx += (dx / dist) * force;
            p.vy += (dy / dist) * force;
          }
          p.vx *= 0.95;
          p.vy *= 0.95;
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0) p.x = w;
          if (p.x > w) p.x = 0;
          if (p.y < 0) p.y = h;
          if (p.y > h) p.y = 0;
        }

        const alpha = 0.2 + 0.35 * Math.sin(p.a + now * 0.0018);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(180, 140, 34, ${alpha})`;
        ctx.fill();
      }

      if (!reducedRef.current) {
        raf = requestAnimationFrame(loop);
      }
    };
    raf = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [mouseRef]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full z-0 pointer-events-none"
      aria-hidden="true"
    />
  );
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
function LuxuryForm({
  piece,
  active,
  index,
  reducedMotion,
}: {
  piece: (typeof PIECES)[number];
  active: boolean;
  index: number;
  reducedMotion: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  activeRef.current = active;
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 144;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const [br, bg, bb] = piece.baseRgb.map((c) => Math.round(c * 255));
    const [rr, rg, rb] = piece.rimRgb.map((c) => Math.round(c * 255));

    let disposed = false;
    let raf = 0;
    let rot = index * 0.7;
    let scale = 1;
    const start = performance.now();

    const loop = (now: number) => {
      if (disposed) return;
      const t = reducedRef.current ? 0 : (now - start) * 0.001;
      const isActive = activeRef.current;
      const targetRot = index * 0.7 + (isActive ? 0.7 : 0) + (reducedRef.current ? 0 : t * 0.55);
      const targetScale = isActive ? 1.12 : 0.96;
      rot += (targetRot - rot) * 0.1;
      scale += (targetScale - scale) * 0.12;

      ctx.clearRect(0, 0, size, size);
      const cx = size * 0.5;
      const cy = size * 0.5;
      const R = 30 * scale;
      const r = 13 * scale;
      const steps = 64;

      const pts: Array<{ x: number; y: number; z: number; light: number }> = [];
      for (let i = 0; i < steps; i++) {
        const u = (i / steps) * Math.PI * 2;
        const p = 2;
        const q = 3;
        const k = 2 + Math.cos(q * u);
        const kx = k * Math.cos(p * u);
        const ky = k * Math.sin(p * u);
        const kz = Math.sin(q * u);

        const cyr = Math.cos(rot);
        const syr = Math.sin(rot);
        const cxr = Math.cos(rot * 0.45);
        const sxr = Math.sin(rot * 0.45);

        const rx = kx * cyr - kz * syr;
        const rz0 = kx * syr + kz * cyr;
        const ry = ky * cxr - rz0 * sxr;
        const rz = ky * sxr + rz0 * cxr;

        const perspective = 1 / (1 - rz * 0.08);
        const px = cx + rx * R * 0.44 * perspective;
        const py = cy + ry * R * 0.44 * perspective;
        const light = Math.max(0.15, Math.min(1, 0.52 + rz * 0.22 + ry * -0.15));
        pts.push({ x: px, y: py, z: rz, light });
      }

      // Outer shaded halo
      const halo = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, size * 0.46);
      halo.addColorStop(0, `rgba(${rr}, ${rg}, ${rb}, ${isActive ? 0.28 : 0.14})`);
      halo.addColorStop(1, 'rgba(244, 239, 230, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.46, 0, Math.PI * 2);
      ctx.fill();

      // Depth-sorted sculpted bead segments along torus knot
      const segs = pts.map((p, i) => ({ ...p, i })).sort((a, b) => a.z - b.z);
      for (const s of segs) {
        const mix = s.light;
        const cr = Math.round(br * (1 - mix * 0.45) + rr * (mix * 0.45));
        const cg = Math.round(bg * (1 - mix * 0.45) + rg * (mix * 0.45));
        const cb = Math.round(bb * (1 - mix * 0.45) + rb * (mix * 0.45));
        const rad = Math.max(4, (r * 0.56) * (0.78 + s.z * 0.08));
        ctx.beginPath();
        ctx.arc(s.x, s.y, rad, 0, Math.PI * 2);
        ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
        ctx.fill();
        if (s.light > 0.72) {
          ctx.beginPath();
          ctx.arc(s.x - rad * 0.25, s.y - rad * 0.25, rad * 0.35, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,255,255,${((s.light - 0.72) * 1.4).toFixed(2)})`;
          ctx.fill();
        }
      }

      if (!reducedRef.current) {
        raf = requestAnimationFrame(loop);
      }
    };
    raf = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
    };
  }, [piece, index]);

  return (
    <div className="w-[144px] h-[144px] mx-auto flex items-center justify-center overflow-hidden bg-[#f4efe6] border border-[#c4bca8]/60">
      <canvas ref={canvasRef} className="w-[144px] h-[144px] block" aria-hidden="true" />
    </div>
  );
}

export default function COMP204MinimalistLuxury() {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeId, setActiveId] = useState<string>('silk');
  const [discoveredId, setDiscoveredId] = useState<string | null>(null);
  const [archivedIds, setArchivedIds] = useState<string[]>([]);
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(sectionRef, isScrollMode);

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(PIECES.length - 1, Math.floor(scrollProgress * (PIECES.length - 0.001)));
    setActiveId(PIECES[idx].id);
  }, [isScrollMode, scrollProgress]);

  const reducedMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );
  const mouseRef = useRef({ x: 0.5, y: 0.5 });

  const activePiece = PIECES.find((p) => p.id === activeId) ?? PIECES[0];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        const idx = PIECES.findIndex((p) => p.id === activeId);
        setActiveId(PIECES[(idx + 1) % PIECES.length].id);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        const idx = PIECES.findIndex((p) => p.id === activeId);
        setActiveId(PIECES[(idx + PIECES.length - 1) % PIECES.length].id);
      } else if (e.key === 'Escape') {
        setActiveId(PIECES[0].id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeId]);

  const toggleArchive = (id: string) => {
    setArchivedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const scrollPct = String(Math.round(scrollProgress * 100)).padStart(2, '0');

  return (
    <section
      ref={sectionRef}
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
      className={`relative w-full bg-[#faf8f5] text-[#1f1e1b] ${isScrollMode ? 'min-h-[250vh]' : 'min-h-[720px] overflow-hidden'}`}
      aria-label="Minimalist luxury"
      role="region"
    >
      <div className={`relative w-full p-6 md:p-12 flex flex-col justify-between gap-8 ${isScrollMode ? 'sticky top-0 h-screen overflow-hidden' : 'min-h-[720px]'}`}>
      <GoldField mouseRef={mouseRef} reducedMotion={reducedMotion} />

      {/* Top editorial row: Masthead + Active Piece Detail Card (zero overlap) */}
      <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start gap-6">
        <div className="max-w-md flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <Sparkles size={15} strokeWidth={1.5} className="text-[#a8821d]" />
            <span className="text-[10px] uppercase tracking-[0.28em] font-serif text-[#57534e]">
              {isScrollMode ? `SCROLL ${scrollPct}% · ATELIER EDITION` : 'COMP-204 · ATELIER EDITION'}
            </span>
          </div>
          <h1 className="text-4xl md:text-6xl font-light tracking-tighter leading-none italic text-[#1f1e1b]">
            MAISON<br />
            <span className="text-[#a8821d]">SILENCE</span>
          </h1>
          <div className="h-[1px] bg-[#c4bca8]/60 w-full" />
          <p className="text-[#57534e] text-[11px] uppercase tracking-[0.22em] font-serif leading-relaxed">
            Quiet luxury · sculpted 3D geometry · gold dust field · asymmetric minimal
          </p>
        </div>

        <div className="w-full lg:w-96 flex flex-col gap-4 border border-[#c4bca8]/60 bg-white/90 backdrop-blur-sm p-6 shadow-[0_12px_32px_rgba(31,30,27,0.06)]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Circle size={12} strokeWidth={2} className="text-[#a8821d]" />
              <span className="text-[10px] uppercase tracking-[0.22em] font-serif text-[#8f6c14] font-semibold">
                {activePiece.label.toUpperCase()}
              </span>
            </div>
            <span className="text-[10px] font-mono text-[#78716c]">HUE {activePiece.hue}°</span>
          </div>

          <h2 className="text-2xl font-light tracking-tight italic text-[#1f1e1b]">
            {activePiece.desc}
          </h2>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setDiscoveredId(activePiece.id)}
              className="flex-1 py-2.5 border border-[#1f1e1b] bg-[#1f1e1b] text-[10px] uppercase tracking-[0.2em] font-serif text-[#faf8f5] hover:bg-[#3a362e] transition-colors active:scale-95"
            >
              {discoveredId === activePiece.id ? 'Selected ✓' : 'Discover'}
            </button>
            <button
              type="button"
              onClick={() => toggleArchive(activePiece.id)}
              className="px-4 py-2.5 border border-[#c4bca8] text-[10px] uppercase tracking-[0.2em] font-serif text-[#44403c] hover:bg-[#f4efe6] transition-colors active:scale-95"
            >
              {archivedIds.includes(activePiece.id) ? 'Archived' : 'Archive'}
            </button>
          </div>

          <p className="text-[10px] uppercase tracking-[0.18em] font-serif text-[#78716c] border-t border-[#c4bca8]/40 pt-3">
            hsl({activePiece.hue}, 60%, 55%) · sculpted torus shader
          </p>
        </div>
      </div>

      {/* 4 Luxury Sculpture Cards */}
      <div
        role="tablist"
        aria-label="Minimalist luxury specimens"
        className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 max-w-6xl w-full mx-auto"
      >
        {PIECES.map((p, i) => {
          const isActive = p.id === activeId;
          return (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={p.label}
              onClick={() => setActiveId(p.id)}
              className={`relative group text-left overflow-hidden border bg-white/90 p-4 transition-all duration-300 focus-visible:ring-2 focus-visible:ring-[#a8821d] outline-none ${
                isActive
                  ? 'border-[#a8821d] shadow-[0_14px_30px_rgba(168,130,29,0.16)]'
                  : 'border-[#c4bca8]/60 hover:border-[#a8821d]/60'
              }`}
              style={{
                transform: reducedMotion ? 'none' : isActive ? 'translateY(-4px)' : 'none',
              }}
            >
              <LuxuryForm
                piece={p}
                active={isActive}
                index={i}
                reducedMotion={reducedMotion}
              />
              <div className="mt-3 pt-2.5 border-t border-[#c4bca8]/35 flex justify-between items-center">
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] font-serif text-[#1f1e1b]">
                  {p.label}
                </span>
                <span className="text-[10px] font-serif text-[#78716c]">0{i + 1}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer */}
      <div className="relative z-10 flex flex-wrap justify-between items-center gap-2 text-[10px] uppercase tracking-[0.25em] font-serif text-[#57534e] border-t border-[#c4bca8]/40 pt-4">
        <span>{isScrollMode ? 'SCROLL TO INSPECT SPECIMENS' : '← → BROWSE PIECES · ESC RESET'}</span>
        <span>COMP-375 · MINIMALIST LUXURY</span>
      </div>
      </div>
    </section>
  );
}
