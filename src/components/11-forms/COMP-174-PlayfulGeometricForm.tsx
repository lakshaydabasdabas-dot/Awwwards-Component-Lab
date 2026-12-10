import React, { useRef, useEffect, useCallback, useState } from 'react';

/**
 * COMP-174 — Playful Geometric Form Interface
 * World: Bauhaus Cream / Cobalt — bg #fffdf7, ink #141414, accent #2563eb
 *
 * A playful geometric form built with Canvas 2D: kinetic Bauhaus primitives
 * (circles, triangles, squares), verlet spring choreography with pointer repulsion,
 * primary-color interactive selectors, and live geometric emblem preview.
 * Mounts interactive at frame 0 — zero external assets.
 */

interface COMP174Props {
  className?: string;
  onSubmit?: (data: Record<string, string>) => void;
}

const BAU_BG = '#fffdf7';
const BAU_INK = '#141414';
const BAU_ACCENT = '#2563eb';
const BAU_DIM = '#f4efe0';

// <----INSERT YOUR FORM INPUTS----->
const COLOR_OPTIONS = [
  { name: 'Cobalt', hex: '#2563eb' },
  { name: 'Vermilion', hex: '#ff3b00' },
  { name: 'Saffron', hex: '#eab308' },
  { name: 'Emerald', hex: '#059669' },
] as const;

// <----INSERT YOUR FORM INPUTS----->
const SHAPE_OPTIONS = ['Circle', 'Triangle', 'Square'] as const;

// <----INSERT YOUR FORM INPUTS----->
export function COMP_174_PlayfulGeometricForm({ className, onSubmit }: COMP174Props = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  const [values, setValues] = useState<Record<string, string>>({
    name: '',
    color: 'Cobalt',
    shape: 'Circle',
  });
  const [built, setBuilt] = useState(false);

  // --- Canvas 2D kinetic Bauhaus / verlet particle field ---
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

    type Ball = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      rx: number;
      ry: number;
      r: number;
      color: string;
      kind: 'circle' | 'square' | 'triangle';
      angle: number;
    };

    const balls: Ball[] = [];
    const colors = [BAU_ACCENT, '#ff3b00', '#ffd166', '#06d6a0', '#141414'];
    const kinds: Ball['kind'][] = ['circle', 'square', 'triangle'];

    const initBalls = () => {
      balls.length = 0;
      const count = 14;
      for (let i = 0; i < count; i++) {
        const rx = ((i + 0.5) / count) * width + (Math.sin(i * 2.1) * width) * 0.14;
        const ry = height * (0.15 + ((i * 37) % 70) / 100);
        balls.push({
          x: Math.max(40, Math.min(width - 40, rx)),
          y: Math.max(40, Math.min(height - 40, ry)),
          vx: 0,
          vy: 0,
          rx: Math.max(40, Math.min(width - 40, rx)),
          ry: Math.max(40, Math.min(height - 40, ry)),
          r: 30 + (i % 5) * 14,
          color: colors[i % colors.length],
          kind: kinds[i % kinds.length],
          angle: i * 0.5,
        });
      }
    };

    const resize = () => {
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
      initBalls();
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

    let time = 0;
    const draw = () => {
      if (disposed) return;
      if (!prefersReduced) time += 0.015;

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = BAU_BG;
      ctx.fillRect(0, 0, width, height);

      // Faint Bauhaus blueprint grid
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.07)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 64; x < width; x += 64) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
      }
      for (let y = 64; y < height; y += 64) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
      }
      ctx.stroke();

      balls.forEach((b, idx) => {
        if (!prefersReduced) {
          const dx = mouseX - b.x;
          const dy = mouseY - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 220 && dist > 0.01) {
            const force = (220 - dist) / 220;
            b.vx -= (dx / dist) * force * 1.8;
            b.vy -= (dy / dist) * force * 1.8;
          }
          const driftX = b.rx + Math.sin(time + idx) * 14;
          const driftY = b.ry + Math.cos(time * 0.85 + idx) * 14;
          b.vx += (driftX - b.x) * 0.05;
          b.vy += (driftY - b.y) * 0.05;
          b.vx *= 0.86;
          b.vy *= 0.86;
          b.x += b.vx;
          b.y += b.vy;
          b.angle += 0.005;
        }

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);
        ctx.fillStyle = b.color;
        ctx.globalAlpha = 0.72;

        if (b.kind === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, b.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (b.kind === 'square') {
          ctx.fillRect(-b.r * 0.78, -b.r * 0.78, b.r * 1.56, b.r * 1.56);
        } else {
          ctx.beginPath();
          ctx.moveTo(0, -b.r);
          ctx.lineTo(b.r * 0.88, b.r * 0.76);
          ctx.lineTo(-b.r * 0.88, b.r * 0.76);
          ctx.closePath();
          ctx.fill();
        }

        ctx.globalAlpha = 0.25;
        ctx.strokeStyle = BAU_INK;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-7, -7, 14, 14);
        ctx.restore();
      });

      // Geometric mesh between nearby primitives
      ctx.strokeStyle = BAU_ACCENT;
      ctx.lineWidth = 1.25;
      ctx.globalAlpha = 0.22;
      for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
          const a = balls[i];
          const b2 = balls[j];
          if (Math.hypot(a.x - b2.x, a.y - b2.y) < 220) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b2.x, b2.y);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;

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
    setBuilt(false);
  }, []);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      setBuilt(true);
      onSubmit?.(values);
    },
    [values, onSubmit]
  );

  const selectedColorHex =
    COLOR_OPTIONS.find((c) => c.name.toLowerCase() === values.color.trim().toLowerCase())?.hex ?? BAU_ACCENT;
  const normalizedShape = values.shape.trim().toLowerCase();

  return (
    <section
      ref={sectionRef}
      className={`
        relative w-full min-h-screen flex items-center justify-center px-4 sm:px-6 py-12
        bg-[#fffdf7] text-[#141414] selection:bg-[#2563eb] selection:text-[#fffdf7] overflow-hidden ${className ?? ''}
      `}
      style={{ backgroundColor: BAU_BG, color: BAU_INK }}
      aria-label="Playful geometric Bauhaus form"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0 pointer-events-auto"
        aria-hidden="true"
      />

      <div className="relative z-10 pointer-events-none w-full max-w-[540px]">
        <form
          onSubmit={handleSubmit}
          className="pointer-events-auto w-full p-8 sm:p-10 bg-[#fffdf7]/92 backdrop-blur-md border-[3px] border-[#141414] rounded-3xl shadow-[10px_10px_0_0_#2563eb]"
        >
          <div className="mb-8 flex items-start justify-between gap-4">
            <div>
              <div className="flex gap-2 mb-5">
                {[BAU_ACCENT, '#ff3b00', '#ffd166'].map((dotColor) => (
                  <div
                    key={dotColor}
                    className="w-3.5 h-3.5 rounded-full border border-[#141414]/25"
                    style={{ backgroundColor: dotColor }}
                  />
                ))}
              </div>
              <h2
                className="text-[2.25rem] sm:text-[2.75rem] font-black tracking-tighter text-[#141414] leading-[0.95]"
                style={{ fontVariationSettings: '"wght" 950' }}
              >
                Playful <span className="text-[#2563eb]">Geometry</span>
              </h2>
              <p className="mt-3 text-sm text-[#141414]/75 tracking-wide max-w-[36ch]">
                Choose your primary Bauhaus colour and kinetic primitive.
              </p>
            </div>

            {/* Live geometric emblem preview */}
            <div
              className="w-16 h-16 shrink-0 rounded-2xl border-2 border-[#141414] bg-[#f4efe0] flex items-center justify-center shadow-[4px_4px_0_0_#141414]"
              aria-hidden="true"
            >
              {normalizedShape.includes('tri') ? (
                <div
                  className="w-0 h-0 border-l-[14px] border-l-transparent border-r-[14px] border-r-transparent border-b-[24px]"
                  style={{ borderBottomColor: selectedColorHex }}
                />
              ) : normalizedShape.includes('sq') ? (
                <div className="w-7 h-7 border-2 border-[#141414]" style={{ backgroundColor: selectedColorHex }} />
              ) : (
                <div className="w-8 h-8 rounded-full border-2 border-[#141414]" style={{ backgroundColor: selectedColorHex }} />
              )}
            </div>
          </div>

          <div className="space-y-6">
            {/* Name input */}
            <div className="group relative">
              <label
                className="block text-[11px] font-bold uppercase tracking-widest text-[#1d4ed8] mb-2"
                htmlFor="geo-name"
              >
                Shape Name
              </label>
              <input
                id="geo-name"
                type="text"
                value={values.name}
                onChange={(e) => handleChange('name', e.target.value)}
                className="w-full px-4 py-3 bg-[#f4efe0] border-2 border-[#141414]/25 rounded-xl text-[#141414] font-semibold outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/30 transition-all placeholder-[#141414]/40"
                style={{ backgroundColor: BAU_DIM }}
                placeholder="e.g. Kandinsky-09"
                autoComplete="off"
              />
            </div>

            {/* Primary Color */}
            <div className="group relative">
              <label
                className="block text-[11px] font-bold uppercase tracking-widest text-[#1d4ed8] mb-2"
                htmlFor="geo-color"
              >
                Primary Colour
              </label>
              <div className="flex flex-wrap gap-2 mb-2.5" role="group" aria-label="Colour presets">
                {COLOR_OPTIONS.map((opt) => {
                  const active = values.color.toLowerCase() === opt.name.toLowerCase();
                  return (
                    <button
                      key={opt.name}
                      type="button"
                      onClick={() => handleChange('color', opt.name)}
                      aria-pressed={active}
                      className={[
                        'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]',
                        active
                          ? 'bg-[#141414] text-[#fffdf7] border-[#141414]'
                          : 'bg-[#f4efe0] text-[#141414] border-[#141414]/20 hover:border-[#2563eb]',
                      ].join(' ')}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-[#141414]/30"
                        style={{ backgroundColor: opt.hex }}
                      />
                      {opt.name}
                    </button>
                  );
                })}
              </div>
              <input
                id="geo-color"
                type="text"
                value={values.color}
                onChange={(e) => handleChange('color', e.target.value)}
                className="w-full px-4 py-3 bg-[#f4efe0] border-2 border-[#141414]/25 rounded-xl text-[#141414] font-semibold outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/30 transition-all placeholder-[#141414]/40"
                placeholder="Cobalt, Vermilion, Saffron…"
                autoComplete="off"
              />
            </div>

            {/* Primitive Shape */}
            <div className="group relative">
              <label
                className="block text-[11px] font-bold uppercase tracking-widest text-[#1d4ed8] mb-2"
                htmlFor="geo-shape"
              >
                Geometric Primitive
              </label>
              <div className="flex flex-wrap gap-2 mb-2.5" role="group" aria-label="Shape presets">
                {SHAPE_OPTIONS.map((opt) => {
                  const active = values.shape.toLowerCase() === opt.toLowerCase();
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleChange('shape', opt)}
                      aria-pressed={active}
                      className={[
                        'px-3 py-1 rounded-full text-xs font-bold border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]',
                        active
                          ? 'bg-[#2563eb] text-[#fffdf7] border-[#2563eb]'
                          : 'bg-[#f4efe0] text-[#141414] border-[#141414]/20 hover:border-[#2563eb]',
                      ].join(' ')}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              <input
                id="geo-shape"
                type="text"
                value={values.shape}
                onChange={(e) => handleChange('shape', e.target.value)}
                className="w-full px-4 py-3 bg-[#f4efe0] border-2 border-[#141414]/25 rounded-xl text-[#141414] font-semibold outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/30 transition-all placeholder-[#141414]/40"
                placeholder="Circle, Triangle, Square…"
                autoComplete="off"
              />
            </div>

            <button
              type="submit"
              className="w-full py-4 rounded-full bg-[#2563eb] text-[#fffdf7] font-black text-sm uppercase tracking-widest border-2 border-[#141414] shadow-[4px_4px_0_0_#141414] hover:bg-[#141414] hover:text-[#fffdf7] active:translate-x-[2px] active:translate-y-[2px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fffdf7]"
            >
              {built ? 'Shape Constructed ✓' : 'Build Shape'}
            </button>
          </div>

          {built ? (
            <div className="mt-6 p-3.5 rounded-xl border-2 border-[#141414] bg-[#f4efe0] flex items-center justify-between gap-3 text-xs font-semibold">
              <span>
                Built <strong>{values.name.trim() || 'Bauhaus-01'}</strong> · {values.color} {values.shape}
              </span>
              <button
                type="button"
                onClick={() => {
                  setValues({ name: '', color: 'Cobalt', shape: 'Circle' });
                  setBuilt(false);
                }}
                className="text-[#2563eb] font-bold uppercase text-[11px] underline shrink-0"
              >
                Reset
              </button>
            </div>
          ) : (
            <p className="mt-8 text-[10px] text-[#141414]/60 tracking-widest text-center uppercase border-t border-[#141414]/15 pt-5 font-mono">
              Bauhaus Primary • Kinetic Geometry
            </p>
          )}
        </form>
      </div>
    </section>
  );
}

export default COMP_174_PlayfulGeometricForm;
