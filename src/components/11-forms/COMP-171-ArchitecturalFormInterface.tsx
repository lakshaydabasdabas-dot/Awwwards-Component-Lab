import React, { useRef, useEffect, useCallback, useState } from 'react';

/**
 * COMP-171 — Architectural Form Interface
 * World: Mineral Stone — bg #eae8e3, ink #141413, accent #c85a32
 *
 * Brutalist architectural form: concrete drafting grid rendered in Canvas 2D
 * with Verlet spring physics, tectonic plate displacement on pointer hover,
 * copper/terracotta accents, and architectural typography. Synthesized artwork
 * only — no external images.
 */

interface COMP171Props {
  className?: string;
  onSubmit?: (data: Record<string, string>) => void;
}

const MIN_INK = '#141413';
const MIN_ACCENT = '#c85a32';

// <----INSERT YOUR FORM INPUTS----->
export function COMP_171_ArchitecturalFormInterface({ className, onSubmit }: COMP171Props = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  const [values, setValues] = useState<Record<string, string>>({ plot: '', elevation: '', material: '' });
  const [filed, setFiled] = useState(false);

  // --- Canvas 2D architectural blueprint with full-canvas Verlet spring grid ---
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    const cols = 24;
    const rows = 15;
    const points: { x: number; y: number; ox: number; oy: number; vx: number; vy: number }[] = [];

    const buildGrid = () => {
      points.length = 0;
      const spacingX = width / Math.max(1, cols - 1);
      const spacingY = height / Math.max(1, rows - 1);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const ox = c * spacingX;
          const oy = r * spacingY;
          points.push({ x: ox, y: oy, ox, oy, vx: 0, vy: 0 });
        }
      }
    };

    const resize = () => {
      if (disposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = section.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildGrid();
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(section);
    window.addEventListener('resize', resize);

    let mouseX = -1000;
    let mouseY = -1000;
    const onPointer = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
    };
    const onLeave = () => {
      mouseX = -1000;
      mouseY = -1000;
    };
    section.addEventListener('pointermove', onPointer);
    section.addEventListener('pointerleave', onLeave);

    const draw = () => {
      if (disposed) return;

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#eae8e3';
      ctx.fillRect(0, 0, width, height);

      if (!prefersReduced) {
        for (const p of points) {
          const dx = mouseX - p.x;
          const dy = mouseY - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 170 && dist > 0.01) {
            const force = (170 - dist) / 170;
            p.vx -= (dx / dist) * force * 1.45;
            p.vy -= (dy / dist) * force * 1.45;
          }
          p.vx += (p.ox - p.x) * 0.065;
          p.vy += (p.oy - p.y) * 0.065;
          p.vx *= 0.86;
          p.vy *= 0.86;
          p.x += p.vx;
          p.y += p.vy;
        }
      }

      // Draw full-viewport architectural blueprint wireframe
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = 'rgba(200, 90, 50, 0.28)';
      for (let r = 0; r < rows; r++) {
        ctx.beginPath();
        for (let c = 0; c < cols; c++) {
          const p = points[r * cols + c];
          if (c === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }
      for (let c = 0; c < cols; c++) {
        ctx.beginPath();
        for (let r = 0; r < rows; r++) {
          const p = points[r * cols + c];
          if (r === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }

      // Tectonic node intersections near pointer
      if (mouseX >= 0) {
        ctx.fillStyle = MIN_INK;
        for (const p of points) {
          const dist = Math.hypot(mouseX - p.x, mouseY - p.y);
          if (dist < 150) {
            const alpha = 1 - dist / 150;
            ctx.globalAlpha = alpha * 0.85;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 2 + alpha * 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      }

      if (!prefersReduced) {
        rafRef.current = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      disposed = true;
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      section.removeEventListener('pointermove', onPointer);
      section.removeEventListener('pointerleave', onLeave);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleChange = useCallback((field: string, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setFiled(false);
  }, []);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      setFiled(true);
      onSubmit?.(values);
    },
    [values, onSubmit]
  );

  return (
    <section
      ref={sectionRef}
      className={`
        relative w-full min-h-[680px] flex items-center justify-center px-4 sm:px-6 py-12
        bg-[#eae8e3] text-[#141413] overflow-hidden ${className ?? ''}
      `}
      aria-label="Architectural site analysis form"
    >
      {/* Canvas architectural blueprint field */}
      <div className="absolute inset-0 z-0">
        <canvas className="w-full h-full block" ref={canvasRef} aria-hidden="true" />
      </div>

      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-[560px] p-8 sm:p-12 bg-[#eae8e3]/94 backdrop-blur-sm border-2 border-[#141413] rounded-none shadow-[12px_12px_0_0_rgba(20,20,19,0.16)]"
      >
        <div className="mb-8">
          <div className="flex items-center justify-between gap-2 mb-4">
            <span className="inline-block px-3 py-1 bg-[#c85a32] text-[#eae8e3] text-[10px] font-black uppercase tracking-widest">
              Architectural Brief
            </span>
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#141413]/70">
              SCALE 1:250
            </span>
          </div>
          <h2
            className="text-[2.4rem] sm:text-[3rem] font-black tracking-tighter text-[#141413] leading-tight"
            style={{ fontVariationSettings: '"wght" 950' }}
          >
            Site <span className="text-[#c85a32]">Analysis</span> Form
          </h2>
          <p className="mt-3 text-sm text-[#141413]/75 tracking-wide max-w-[420px]">
            Record plot coordinates, elevation datum, and primary material specification.
          </p>
        </div>

        <div className="space-y-6">
          {[
            { key: 'plot', hint: 'Parcel identifier (e.g. PLOT-07A)' },
            { key: 'elevation', hint: 'Datum above sea level (m)' },
            { key: 'material', hint: 'Primary cladding material (e.g. Board-formed concrete)' },
          ].map(({ key, hint }) => (
            <div key={key} className="group relative border-b-2 border-[#141413]/25 focus-within:border-[#c85a32] pb-3 transition-colors">
              <label
                className="block text-[11px] font-bold uppercase tracking-widest text-[#9e3e1c] mb-2 transition-colors group-focus-within:text-[#c85a32]"
                htmlFor={`arch-${key}`}
              >
                {key.toUpperCase()}
              </label>
              <div className="relative flex items-center">
                <span className="w-1.5 h-5 bg-[#c85a32] mr-3 opacity-25 group-focus-within:opacity-100 transition-opacity shrink-0" />
                <input
                  id={`arch-${key}`}
                  type="text"
                  value={values[key]}
                  onChange={(e) => handleChange(key, e.target.value)}
                  className="w-full py-2 bg-transparent text-[#141413] font-mono text-sm outline-none border-none focus:ring-0 placeholder-[#141413]/45"
                  placeholder={`Enter ${key}…`}
                  autoComplete="off"
                />
              </div>
              <p className="mt-1.5 text-[10px] text-[#141413]/65 tracking-wider uppercase font-mono">
                {hint}
              </p>
            </div>
          ))}

          <button
            type="submit"
            className="w-full py-4 mt-2 bg-[#c85a32] text-[#eae8e3] font-black text-sm uppercase tracking-widest border-2 border-[#141413] shadow-[5px_5px_0_0_#141413] hover:bg-[#141413] hover:text-[#eae8e3] active:translate-x-[2px] active:translate-y-[2px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c85a32]"
          >
            {filed ? 'Brief Filed ✓' : 'File Brief'}
          </button>
        </div>

        {filed ? (
          <div className="mt-6 p-3.5 border-2 border-[#141413] bg-[#d8d4c9]/70 flex items-center justify-between gap-3 text-xs font-mono">
            <span>
              Logged {values.plot.trim() || 'PLOT-07A'} · {values.elevation.trim() || '142m'}
            </span>
            <button
              type="button"
              onClick={() => {
                setValues({ plot: '', elevation: '', material: '' });
                setFiled(false);
              }}
              className="font-bold text-[#9e3e1c] underline uppercase text-[10px]"
            >
              New Brief
            </button>
          </div>
        ) : (
          <p className="mt-8 text-[10px] text-[#141413]/65 tracking-widest text-center uppercase border-t border-[#141413]/20 pt-5 font-mono">
            Datum: WGS-84 • Precision drafting
          </p>
        )}
      </form>
    </section>
  );
}

export default COMP_171_ArchitecturalFormInterface;
