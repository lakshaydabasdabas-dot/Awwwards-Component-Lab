import React, { useRef, useEffect, useCallback, useState } from 'react';

/**
 * COMP-173 — High-Fashion Editorial Form
 * World: Swiss Ivory / Vermilion — bg #f5f3ee, ink #111111, accent #ff3b00
 *
 * Minimalist haute-couture editorial form. Variable-width optical editorial typography
 * (clamp), asymmetrical Swiss grid, Canvas 2D couture pattern-drafting bezier field
 * with pointer-reactive vermilion registration marks, magnetic hairline inputs,
 * bespoke sizing presets, and atelier dossier confirmation.
 * Mounts interactive at frame 0 — zero external assets.
 */

interface COMP173Props {
  className?: string;
  onSubmit?: (data: Record<string, string>) => void;
}

const SWISS_BG = '#f5f3ee';
const SWISS_INK = '#111111';
const SWISS_ACCENT = '#ff3b00';
const SWISS_DIM = '#e9e4d8';
// <----INSERT YOUR FORM INPUTS----->
const SIZE_PRESETS = ['36 FR', '38 FR', '40 FR', 'BESPOKE'] as const;

// <----INSERT YOUR FORM INPUTS----->
export function COMP_173_HighFashionEditorialForm({ className, onSubmit }: COMP173Props = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  const [values, setValues] = useState<Record<string, string>>({
    atelier: '',
    collection: '',
    size: '38 FR',
  });
  const [activeField, setActiveField] = useState<string | null>(null);
  const [booked, setBooked] = useState(false);

  const activeFieldRef = useRef<string | null>(activeField);
  activeFieldRef.current = activeField;

  // --- Canvas 2D Haute-Couture Pattern-Drafting Field ---
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section || typeof window === 'undefined') return undefined;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let mouseX = -1000;
    let mouseY = -1000;
    let smoothX = 0.5;
    let smoothY = 0.5;

    const handleResize = () => {
      if (disposed) return;
      const rect = section.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    handleResize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    ro?.observe(section);
    window.addEventListener('resize', handleResize);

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

    let t = 0;
    const draw = () => {
      if (disposed) return;
      if (!prefersReduced) t += 0.01;

      const targetNx = mouseX >= 0 ? mouseX / Math.max(1, width) : 0.5 + Math.sin(t * 0.6) * 0.12;
      const targetNy = mouseY >= 0 ? mouseY / Math.max(1, height) : 0.5 + Math.cos(t * 0.5) * 0.1;
      smoothX += (targetNx - smoothX) * 0.16;
      smoothY += (targetNy - smoothY) * 0.16;

      ctx.clearRect(0, 0, width, height);

      // Asymmetric Swiss ivory & warm bone architectural facets
      ctx.fillStyle = SWISS_BG;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = SWISS_DIM;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(width * 0.62, 0);
      ctx.lineTo(width * 0.24, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Subtle hairline pattern-cutting grid
      const step = 72;
      ctx.strokeStyle = 'rgba(17, 17, 17, 0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = step; x < width; x += step) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
      }
      for (let y = step; y < height; y += step) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
      }
      ctx.stroke();

      // Flowing couture silk-drape bezier splines reacting to pointer
      const focusBoost = activeFieldRef.current ? 1.45 : 1;
      const curveCount = 7;
      for (let i = 0; i < curveCount; i++) {
        const ratio = i / (curveCount - 1);
        const startY = height * (0.14 + ratio * 0.72);
        const cp1x = width * (0.28 + smoothX * 0.16);
        const cp1y = startY + Math.sin(t + i * 0.7) * 48 * focusBoost + (smoothY - 0.5) * 90;
        const cp2x = width * (0.72 - smoothX * 0.14);
        const cp2y = startY - Math.cos(t * 0.8 + i * 0.6) * 52 * focusBoost - (smoothY - 0.5) * 70;

        ctx.beginPath();
        ctx.moveTo(0, startY);
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, width, height * (0.86 - ratio * 0.72));
        ctx.strokeStyle =
          i === 3 ? 'rgba(255, 59, 0, 0.38)' : `rgba(17, 17, 17, ${0.07 + ratio * 0.06})`;
        ctx.lineWidth = i === 3 ? 1.6 : 1;
        ctx.stroke();
      }

      // Pointer couture crosshairs / pattern registration mark
      if (mouseX >= 0) {
        ctx.strokeStyle = 'rgba(255, 59, 0, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(mouseX, mouseY, 18, 0, Math.PI * 2);
        ctx.moveTo(mouseX - 28, mouseY);
        ctx.lineTo(mouseX + 28, mouseY);
        ctx.moveTo(mouseX, mouseY - 28);
        ctx.lineTo(mouseX, mouseY + 28);
        ctx.stroke();
      }

      if (!prefersReduced) {
        rafRef.current = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      disposed = true;
      ro?.disconnect();
      window.removeEventListener('resize', handleResize);
      section.removeEventListener('pointermove', onPointer);
      section.removeEventListener('pointerleave', onLeave);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleChange = useCallback((field: string, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setBooked(false);
  }, []);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      setBooked(true);
      onSubmit?.(values);
    },
    [values, onSubmit]
  );

  return (
    <section
      ref={sectionRef}
      className={`
        relative w-full min-h-screen flex items-center justify-center px-4 sm:px-8 py-14
        bg-[#f5f3ee] text-[#111111] selection:bg-[#ff3b00] selection:text-[#f5f3ee] overflow-hidden ${className ?? ''}
      `}
      style={{ backgroundColor: SWISS_BG, color: SWISS_INK }}
      aria-label="High-fashion editorial atelier booking form"
    >
      {/* Interactive Canvas 2D pattern-drafting backdrop */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0 pointer-events-auto"
        aria-hidden="true"
      />

      {/* Editorial form vessel */}
      <div className="relative z-10 pointer-events-none w-full max-w-[740px]">
        <form
          onSubmit={handleSubmit}
          className="pointer-events-auto relative overflow-hidden bg-[#f5f3ee]/92 backdrop-blur-md border border-[#111111]/20 p-8 sm:p-12 md:p-14 shadow-[0_32px_70px_-24px_rgba(17,17,17,0.16)]"
        >
          {/* Vermilion diagonal editorial corner triangle */}
          <div
            className="absolute top-0 right-0 w-20 h-20 pointer-events-none"
            style={{
              backgroundColor: SWISS_ACCENT,
              clipPath: 'polygon(0 0, 100% 0, 100% 100%)',
            }}
            aria-hidden="true"
          />

          <div className="mb-10 pr-12">
            <div className="flex flex-wrap items-center gap-3 mb-5">
              <span className="inline-block px-3 py-1 bg-[#111111] text-[#f5f3ee] text-[10px] font-bold uppercase tracking-[0.26em]">
                Haute Couture • Privé
              </span>
              <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#b92b00] font-semibold">
                Autumn / Winter 26
              </span>
            </div>

            <h2
              className="font-black tracking-tighter text-[#111111] leading-[0.9] italic"
              style={{
                fontSize: 'clamp(2.5rem, 6.2vw, 4.75rem)',
                fontVariationSettings: '"wght" 950',
              }}
            >
              Maison<span className="text-[#ff3b00]">.</span>Atelier
            </h2>
            <p className="mt-5 text-sm sm:text-base text-[#111111]/75 tracking-wide max-w-[40ch] font-serif">
              Enter your private fitting credentials. Swiss typographic precision cut to the millimetre.
            </p>
          </div>

          <div className="space-y-8">
            {[
              { key: 'atelier', label: 'Atelier Salon', placeholder: 'e.g. Rue Saint-Honoré, Paris' },
              { key: 'collection', label: 'Collection Look', placeholder: 'e.g. Silhouette No. 04 — Raw Silk' },
            ].map(({ key, label, placeholder }) => {
              const hasVal = values[key].trim().length > 0;
              return (
                <div key={key} className="group relative flex flex-col md:flex-row md:items-end md:gap-8">
                  <label
                    className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#b92b00] mb-2 md:mb-2.5 md:w-44 md:text-right transition-colors group-focus-within:text-[#111111] shrink-0"
                    htmlFor={`fashion-${key}`}
                  >
                    {label}
                  </label>
                  <div
                    className="relative flex-1"
                    style={{
                      borderBottom: `1.5px solid ${hasVal ? SWISS_ACCENT : 'rgba(17,17,17,0.28)'}`,
                    }}
                  >
                    <input
                      id={`fashion-${key}`}
                      type="text"
                      value={values[key]}
                      onFocus={() => setActiveField(key)}
                      onBlur={() => setActiveField(null)}
                      onChange={(e) => handleChange(key, e.target.value)}
                      className="w-full py-2.5 bg-transparent text-[#111111] font-serif text-lg leading-relaxed outline-none border-none placeholder-[#111111]/40 focus:ring-0"
                      placeholder={placeholder}
                      autoComplete="off"
                    />
                    <div className="absolute bottom-[-1.5px] left-0 right-0 h-[2px] bg-[#ff3b00] origin-left scale-x-0 group-focus-within:scale-x-100 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]" />
                  </div>
                </div>
              );
            })}

            {/* Size preset pills + custom measurement input */}
            <div className="group relative flex flex-col md:flex-row md:items-end md:gap-8">
              <label
                className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#b92b00] mb-2 md:mb-2.5 md:w-44 md:text-right transition-colors group-focus-within:text-[#111111] shrink-0"
                htmlFor="fashion-size"
              >
                Tailoring Size
              </label>
              <div className="flex-1 space-y-3">
                <div className="flex flex-wrap gap-2" role="group" aria-label="Size presets">
                  {SIZE_PRESETS.map((preset) => {
                    const selected = values.size === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleChange('size', preset)}
                        aria-pressed={selected}
                        className={[
                          'px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00]',
                          selected
                            ? 'bg-[#111111] text-[#f5f3ee] border-[#111111]'
                            : 'bg-transparent text-[#111111] border-[#111111]/25 hover:border-[#ff3b00] hover:text-[#b92b00]',
                        ].join(' ')}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
                <div
                  className="relative"
                  style={{
                    borderBottom: `1.5px solid ${values.size ? SWISS_ACCENT : 'rgba(17,17,17,0.28)'}`,
                  }}
                >
                  <input
                    id="fashion-size"
                    type="text"
                    value={values.size}
                    onFocus={() => setActiveField('size')}
                    onBlur={() => setActiveField(null)}
                    onChange={(e) => handleChange('size', e.target.value)}
                    className="w-full py-2.5 bg-transparent text-[#111111] font-serif text-lg leading-relaxed outline-none border-none placeholder-[#111111]/40 focus:ring-0"
                    placeholder="Custom fit or French sizing…"
                    autoComplete="off"
                  />
                  <div className="absolute bottom-[-1.5px] left-0 right-0 h-[2px] bg-[#ff3b00] origin-left scale-x-0 group-focus-within:scale-x-100 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]" />
                </div>
              </div>
            </div>

            <div className="pt-2 md:pl-52 flex flex-wrap items-center gap-4">
              <button
                type="submit"
                className="inline-flex items-center gap-3 py-3.5 px-8 bg-[#111111] text-[#f5f3ee] font-black text-xs uppercase tracking-[0.22em] border border-[#111111] hover:bg-[#ff3b00] hover:border-[#ff3b00] hover:text-[#111111] active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f5f3ee]"
              >
                {booked ? 'Fitting Reserved ✓' : 'Confirm Booking'}
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>

          {booked ? (
            <div className="mt-8 p-4 border border-[#111111] bg-[#e9e4d8] flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-[#111111]">
              <span>
                Dossier filed: <strong>{values.atelier.trim() || 'Paris Salon'}</strong> ·{' '}
                {values.collection.trim() || 'Silhouette 04'} ({values.size.trim() || '38 FR'})
              </span>
              <button
                type="button"
                onClick={() => {
                  setValues({ atelier: '', collection: '', size: '38 FR' });
                  setBooked(false);
                }}
                className="uppercase font-bold text-[#b92b00] underline tracking-wider text-[11px]"
              >
                New Fitting
              </button>
            </div>
          ) : (
            <p className="mt-10 text-[10px] text-[#111111]/60 tracking-[0.22em] text-center uppercase border-t border-[#111111]/15 pt-6 font-mono">
              Swiss Atelier • Vermilion Standard • Made to Measure
            </p>
          )}
        </form>
      </div>
    </section>
  );
}

export default COMP_173_HighFashionEditorialForm;
